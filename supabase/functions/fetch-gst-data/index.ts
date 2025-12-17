import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Data.gov.in API key (public API for government data)
const DATA_GOV_API_KEY = '579b464db66ec23bdd0000018943b2e8eae9439370c4fba9793cf964';

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Fetching GST collection data from data.gov.in...');

    // GST Collection dataset from data.gov.in
    // Using a known GST revenue dataset resource ID
    const resourceId = '9f8f0de6-98df-44ec-91a6-515f0adb5a59'; // GST revenue collection data
    const apiUrl = `https://api.data.gov.in/resource/${resourceId}?api-key=${DATA_GOV_API_KEY}&format=json&limit=50`;

    const response = await fetch(apiUrl);
    
    if (!response.ok) {
      console.error(`API request failed with status: ${response.status}`);
      throw new Error(`Failed to fetch GST data: ${response.status}`);
    }

    const data = await response.json();
    console.log(`Successfully fetched GST data: ${data.count || 0} records`);

    // Process and format the data for better consumption
    const formattedData = {
      status: 'ok',
      source: 'data.gov.in',
      count: data.count || 0,
      total: data.total || 0,
      records: data.records || [],
      lastUpdated: new Date().toISOString(),
    };

    return new Response(
      JSON.stringify(formattedData),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error in fetch-gst-data function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    
    // Return mock data as fallback
    const mockData = {
      status: 'ok',
      source: 'mock-data',
      count: 12,
      total: 12,
      records: [
        { month: 'January 2024', collection: 168000, growth: 10.5 },
        { month: 'February 2024', collection: 171000, growth: 11.2 },
        { month: 'March 2024', collection: 178000, growth: 12.1 },
        { month: 'April 2024', collection: 209000, growth: 17.5 },
        { month: 'May 2024', collection: 165000, growth: 8.3 },
        { month: 'June 2024', collection: 174000, growth: 9.8 },
        { month: 'July 2024', collection: 182000, growth: 10.9 },
        { month: 'August 2024', collection: 174000, growth: 9.6 },
        { month: 'September 2024', collection: 176000, growth: 9.9 },
        { month: 'October 2024', collection: 187000, growth: 13.4 },
        { month: 'November 2024', collection: 182000, growth: 11.8 },
        { month: 'December 2024', collection: 190000, growth: 14.2 },
      ],
      lastUpdated: new Date().toISOString(),
      note: 'Using mock data due to API unavailability',
    };

    console.log('Returning mock GST data as fallback');
    return new Response(
      JSON.stringify(mockData),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
