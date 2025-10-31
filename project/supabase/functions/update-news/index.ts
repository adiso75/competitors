import { createClient } from 'npm:@supabase/supabase-js@2.39.7';

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error('Missing Supabase environment variables');
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Get all competitors
    const { data: competitors, error: competitorsError } = await supabase
      .from('competitors')
      .select('id, name, website');

    if (competitorsError) {
      throw new Error(`Failed to fetch competitors: ${competitorsError.message}`);
    }

    // Process each competitor
    for (const competitor of competitors) {
      try {
        // Call the get-news-v3 function for each competitor
        const response = await fetch(
          `${supabaseUrl}/functions/v1/get-news-v3`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${supabaseServiceKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              companyName: competitor.name,
              website: competitor.website
            }),
          }
        );

        if (!response.ok) {
          console.error(`Failed to fetch news for ${competitor.name}: ${response.statusText}`);
          continue;
        }

        const newsItems = await response.json();
        
        // News items are now stored directly by get-news-v3 function
        console.log(`Processed ${newsItems.length} news items for ${competitor.name}`);
      } catch (error) {
        console.error(`Error processing competitor ${competitor.name}: ${error.message}`);
      }
    }

    return new Response(JSON.stringify({ success: true }), {
      headers: { 
        'Content-Type': 'application/json',
        ...corsHeaders
      }
    });
  } catch (error) {
    console.error('Error in update-news function:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      {
        status: 500,
        headers: { 
          'Content-Type': 'application/json',
          ...corsHeaders
        }
      }
    );
  }
});