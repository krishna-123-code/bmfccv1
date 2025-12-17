import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Government scheme data from multiple sources
const GOVERNMENT_SCHEMES = [
  {
    scheme_name: "PM Kisan Samman Nidhi",
    ministry: "Ministry of Agriculture",
    description: "Direct income support of ₹6,000 per year to small and marginal farmer families with cultivable land holding up to 2 hectares.",
    allocation_current: 60000,
    allocation_previous: 58000,
    beneficiaries: "Small and marginal farmers",
    category: "Agriculture",
    fiscal_year: "2024-25",
    official_url: "https://pmkisan.gov.in/"
  },
  {
    scheme_name: "Ayushman Bharat - PMJAY",
    ministry: "Ministry of Health",
    description: "Health insurance coverage of ₹5 lakh per family per year for secondary and tertiary care hospitalization to over 10 crore poor and vulnerable families.",
    allocation_current: 7500,
    allocation_previous: 6400,
    beneficiaries: "Below poverty line families",
    category: "Healthcare",
    fiscal_year: "2024-25",
    official_url: "https://pmjay.gov.in/"
  },
  {
    scheme_name: "PM Awas Yojana - Gramin",
    ministry: "Ministry of Rural Development",
    description: "Provides financial assistance for construction of pucca houses with basic amenities to all houseless households and those living in kutcha and dilapidated houses.",
    allocation_current: 54500,
    allocation_previous: 48000,
    beneficiaries: "Rural homeless families",
    category: "Housing",
    fiscal_year: "2024-25",
    official_url: "https://pmayg.nic.in/"
  },
  {
    scheme_name: "PM Awas Yojana - Urban",
    ministry: "Ministry of Housing",
    description: "Addresses urban housing shortage among EWS/LIG and MIG categories including slum dwellers by providing central assistance to implementing agencies.",
    allocation_current: 25000,
    allocation_previous: 18000,
    beneficiaries: "Urban poor and middle class",
    category: "Housing",
    fiscal_year: "2024-25",
    official_url: "https://pmaymis.gov.in/"
  },
  {
    scheme_name: "Mahatma Gandhi NREGA",
    ministry: "Ministry of Rural Development",
    description: "Guarantees 100 days of wage employment in a financial year to every rural household whose adult members volunteer to do unskilled manual work.",
    allocation_current: 86000,
    allocation_previous: 73000,
    beneficiaries: "Rural workers",
    category: "Employment",
    fiscal_year: "2024-25",
    official_url: "https://nrega.nic.in/"
  },
  {
    scheme_name: "PM Ujjwala Yojana",
    ministry: "Ministry of Petroleum",
    description: "Provides LPG connections to women from Below Poverty Line households to safeguard their health and reduce drudgery of cooking with traditional fuels.",
    allocation_current: 2200,
    allocation_previous: 1650,
    beneficiaries: "BPL women",
    category: "Energy",
    fiscal_year: "2024-25",
    official_url: "https://www.pmuy.gov.in/"
  },
  {
    scheme_name: "Pradhan Mantri Mudra Yojana",
    ministry: "Ministry of Finance",
    description: "Provides loans up to ₹10 lakh to non-corporate, non-farm small/micro enterprises for income generating activities.",
    allocation_current: 350000,
    allocation_previous: 310000,
    beneficiaries: "Small entrepreneurs",
    category: "Finance",
    fiscal_year: "2024-25",
    official_url: "https://www.mudra.org.in/"
  },
  {
    scheme_name: "PM Jan Dhan Yojana",
    ministry: "Ministry of Finance",
    description: "Financial inclusion program providing universal access to banking facilities with at least one basic banking account for every household.",
    allocation_current: 1500,
    allocation_previous: 1200,
    beneficiaries: "Unbanked population",
    category: "Finance",
    fiscal_year: "2024-25",
    official_url: "https://pmjdy.gov.in/"
  },
  {
    scheme_name: "Sukanya Samriddhi Yojana",
    ministry: "Ministry of Finance",
    description: "Small savings scheme for girl child offering attractive interest rates and tax benefits to build a fund for education and marriage expenses.",
    allocation_current: 0,
    allocation_previous: 0,
    beneficiaries: "Girl children (0-10 years)",
    category: "Women & Child",
    fiscal_year: "2024-25",
    official_url: "https://www.nsiindia.gov.in/"
  },
  {
    scheme_name: "Atal Pension Yojana",
    ministry: "Ministry of Finance",
    description: "Guaranteed minimum pension scheme for workers in unorganised sector providing monthly pension of ₹1,000 to ₹5,000 post retirement.",
    allocation_current: 800,
    allocation_previous: 650,
    beneficiaries: "Unorganised sector workers",
    category: "Social Security",
    fiscal_year: "2024-25",
    official_url: "https://www.npscra.nsdl.co.in/scheme-details.php"
  },
  {
    scheme_name: "PM Fasal Bima Yojana",
    ministry: "Ministry of Agriculture",
    description: "Crop insurance scheme providing financial support to farmers suffering crop loss/damage due to unforeseen events at affordable premium rates.",
    allocation_current: 15500,
    allocation_previous: 13500,
    beneficiaries: "Farmers",
    category: "Agriculture",
    fiscal_year: "2024-25",
    official_url: "https://pmfby.gov.in/"
  },
  {
    scheme_name: "Stand Up India",
    ministry: "Ministry of Finance",
    description: "Facilitates bank loans between ₹10 lakh and ₹1 crore to at least one SC/ST borrower and one woman borrower per bank branch for setting up greenfield enterprises.",
    allocation_current: 5000,
    allocation_previous: 4500,
    beneficiaries: "SC/ST and Women entrepreneurs",
    category: "Entrepreneurship",
    fiscal_year: "2024-25",
    official_url: "https://www.standupmitra.in/"
  },
  {
    scheme_name: "PM Kaushal Vikas Yojana",
    ministry: "Ministry of Skill Development",
    description: "Skill development initiative providing industry-relevant skill training to youth for better employment and livelihood opportunities.",
    allocation_current: 3000,
    allocation_previous: 2500,
    beneficiaries: "Youth (15-45 years)",
    category: "Education",
    fiscal_year: "2024-25",
    official_url: "https://www.pmkvyofficial.org/"
  },
  {
    scheme_name: "National Scholarship Portal",
    ministry: "Ministry of Education",
    description: "Unified platform for various government scholarships for students from pre-matric to post-doctoral level based on merit and means criteria.",
    allocation_current: 7000,
    allocation_previous: 6000,
    beneficiaries: "Students",
    category: "Education",
    fiscal_year: "2024-25",
    official_url: "https://scholarships.gov.in/"
  },
  {
    scheme_name: "PM Garib Kalyan Anna Yojana",
    ministry: "Ministry of Consumer Affairs",
    description: "Provides free food grains (5 kg per person per month) to approximately 80 crore beneficiaries covered under NFSA.",
    allocation_current: 200000,
    allocation_previous: 175000,
    beneficiaries: "NFSA beneficiaries",
    category: "Food Security",
    fiscal_year: "2024-25",
    official_url: "https://nfsa.gov.in/"
  }
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log("Fetching government schemes...");

    // Check if we need to update the database
    const { data: existingSchemes, error: fetchError } = await supabase
      .from('government_schemes')
      .select('id')
      .limit(1);

    if (fetchError) {
      console.error("Error checking existing schemes:", fetchError);
    }

    // If no schemes exist, populate the database
    if (!existingSchemes || existingSchemes.length === 0) {
      console.log("Populating government schemes database...");
      
      const { error: insertError } = await supabase
        .from('government_schemes')
        .insert(GOVERNMENT_SCHEMES);

      if (insertError) {
        console.error("Error inserting schemes:", insertError);
        throw insertError;
      }
      
      console.log("Successfully populated government schemes");
    }

    // Fetch all schemes from database
    const { data: schemes, error: schemesError } = await supabase
      .from('government_schemes')
      .select('*')
      .order('allocation_current', { ascending: false });

    if (schemesError) {
      throw schemesError;
    }

    console.log(`Returning ${schemes?.length || 0} government schemes`);

    return new Response(
      JSON.stringify({
        success: true,
        data: schemes,
        count: schemes?.length || 0,
        lastUpdated: new Date().toISOString()
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error("Error in fetch-government-schemes:", error);
    const errorMessage = error instanceof Error ? error.message : "Failed to fetch government schemes";
    return new Response(
      JSON.stringify({
        success: false,
        error: errorMessage
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
