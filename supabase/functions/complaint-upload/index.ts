import { createClient } from "https://esm.sh/@supabase/supabase-js@2.26.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// UUID validation regex
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const authHeader = req.headers.get('Authorization')!;
    const anonClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    const url = new URL(req.url);

    // Endpoint: Create signed upload URL
    if (req.method === 'POST' && url.pathname.endsWith('/create-upload')) {
      console.log('Creating signed upload URL');
      
      const { complaint_id, filename } = await req.json();
      
      // Validate UUID format
      if (!complaint_id || !UUID_REGEX.test(complaint_id)) {
        return new Response(
          JSON.stringify({ error: 'Invalid complaint ID format' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!filename || typeof filename !== 'string') {
        return new Response(
          JSON.stringify({ error: 'Invalid filename' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Verify user has permission to upload to this complaint
      const { data: complaint, error: complaintError } = await anonClient
        .from('complaints')
        .select('citizen_id, assigned_authority_id')
        .eq('id', complaint_id)
        .maybeSingle();

      if (complaintError || !complaint) {
        console.error('Error fetching complaint:', complaintError);
        return new Response(
          JSON.stringify({ error: 'Complaint not found' }),
          { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: { user }, error: userError } = await anonClient.auth.getUser();
      if (userError || !user) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if user is the complaint owner, assigned authority, or admin
      const { data: userRole } = await anonClient
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('is_approved', true)
        .maybeSingle();

      const isOwner = complaint.citizen_id === user.id;
      const isAssigned = complaint.assigned_authority_id === user.id;
      const isAdmin = userRole?.role === 'admin';

      if (!isOwner && !isAssigned && !isAdmin) {
        console.error('User lacks permission to upload to complaint:', user.id, complaint_id);
        return new Response(
          JSON.stringify({ error: 'You do not have permission to upload files to this complaint' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`User ${user.id} authorized to upload to complaint ${complaint_id}`);

      // Validate filename (prevent path traversal)
      if (filename.includes('..') || filename.includes('/') || filename.includes('\\')) {
        return new Response(
          JSON.stringify({ error: 'Invalid filename format' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validate filename length
      if (filename.length > 255) {
        return new Response(
          JSON.stringify({ error: 'Filename too long (max 255 characters)' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const fileKey = `${complaint_id}/${Date.now()}_${filename}`;
      const bucket = 'complaint-documents';

      const { data, error } = await anonClient.storage
        .from(bucket)
        .createSignedUploadUrl(fileKey);

      if (error) {
        console.error('Error creating signed URL:', error);
        throw error;
      }

      console.log('Signed upload URL created successfully');
      return new Response(
        JSON.stringify({ 
          upload_url: data.signedUrl, 
          file_key: fileKey,
          token: data.token 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Endpoint: Finalize upload and update complaint
    if (req.method === 'POST' && url.pathname.endsWith('/finalize')) {
      console.log('Finalizing upload');
      
      const { complaint_id, file_key, file_name, document_type, description, status, note } = await req.json();

      // Validate required fields
      if (!complaint_id || !file_key) {
        return new Response(
          JSON.stringify({ error: 'Missing required fields' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validate document type against allowed values
      const allowedDocTypes = ['proof_of_work', 'completion_report', 'evidence', 'other'];
      if (document_type && !allowedDocTypes.includes(document_type)) {
        return new Response(
          JSON.stringify({ error: 'Invalid document type' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validate description length
      if (description && description.length > 1000) {
        return new Response(
          JSON.stringify({ error: 'Description too long (max 1000 characters)' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validate note length
      if (note && note.length > 500) {
        return new Response(
          JSON.stringify({ error: 'Note too long (max 500 characters)' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validate status if provided
      const allowedStatuses = ['pending', 'in_progress', 'work_started', 'completed', 'rejected'];
      if (status && !allowedStatuses.includes(status)) {
        return new Response(
          JSON.stringify({ error: 'Invalid status value' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Verify user is authenticated
      const { data: { user }, error: userError } = await anonClient.auth.getUser();
      if (userError || !user) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      console.log(`User ${user.id} finalizing upload for complaint ${complaint_id}`);

      // Store file_key instead of public URL
      // Signed URLs will be generated on-demand when users request files
      console.log('File stored with key:', file_key);

      // Insert complaint document record with file_key
      const { data: docData, error: docError } = await anonClient
        .from('complaint_documents')
        .insert({
          complaint_id,
          document_url: file_key, // Store file_key instead of public URL
          document_type: document_type || 'proof_of_work',
          file_name: file_name || file_key.split('/').pop(),
          description: description || null,
          uploaded_by: user.id,
        })
        .select()
        .single();

      if (docError) {
        console.error('Error inserting document:', docError);
        throw docError;
      }

      console.log('Document record created:', docData.id);

      // Insert complaint update if note provided
      if (note) {
        const { error: updateError } = await anonClient
          .from('complaint_updates')
          .insert({
            complaint_id,
            status: status || null,
            update_text: note,
            updated_by: user.id,
          });

        if (updateError) {
          console.error('Error inserting update:', updateError);
          throw updateError;
        }

        console.log('Complaint update created');
      }

      // Update complaint status if provided
      if (status) {
        const { error: statusError } = await anonClient
          .from('complaints')
          .update({ status })
          .eq('id', complaint_id);

        if (statusError) {
          console.error('Error updating complaint status:', statusError);
          throw statusError;
        }

        console.log('Complaint status updated to:', status);
      }

      return new Response(
        JSON.stringify({ 
          success: true, 
          document_id: docData.id,
          file_key: file_key  // Return file_key instead of public URL
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Endpoint not found' }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (err) {
    // Log detailed error server-side only
    console.error('Error in complaint-upload function:', err);
    
    // Return generic user-friendly message
    let userMessage = 'An error occurred while processing your request';
    
    // Map specific PostgreSQL error codes to user-friendly messages
    if (err instanceof Error) {
      const errorCode = (err as any).code;
      if (errorCode === '23505') {
        userMessage = 'A document with this information already exists';
      } else if (errorCode === '23503') {
        userMessage = 'Invalid complaint reference';
      } else if (errorCode === '42501') {
        userMessage = 'You do not have permission to perform this action';
      }
    }
    
    return new Response(
      JSON.stringify({ error: userMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
