import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.83.0";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Fetching budget data from database...');

    // Fetch government schemes
    const { data: schemes, error: schemesError } = await supabase
      .from('government_schemes')
      .select('*')
      .eq('fiscal_year', '2024-25')
      .order('allocation_current', { ascending: false });

    if (schemesError) {
      console.error('Error fetching schemes:', schemesError);
      throw schemesError;
    }

    // Fetch budgets for ministry allocation data
    const { data: budgets, error: budgetsError } = await supabase
      .from('budgets')
      .select('*')
      .eq('fiscal_year', '2024-25')
      .order('amount', { ascending: false });

    if (budgetsError) {
      console.error('Error fetching budgets:', budgetsError);
      throw budgetsError;
    }

    // Calculate aggregated statistics
    const totalAllocation = schemes?.reduce((sum, scheme) => sum + Number(scheme.allocation_current), 0) || 0;
    const categoryBreakdown = schemes?.reduce((acc: any, scheme) => {
      const category = scheme.category || 'other';
      acc[category] = (acc[category] || 0) + Number(scheme.allocation_current);
      return acc;
    }, {});

    console.log(`Returning ${schemes?.length || 0} schemes and ${budgets?.length || 0} budgets`);

    return new Response(
      JSON.stringify({
        schemes,
        budgets,
        statistics: {
          totalAllocation,
          categoryBreakdown,
          totalSchemes: schemes?.length || 0,
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in fetch-budget-data function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
