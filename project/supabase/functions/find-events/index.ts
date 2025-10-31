import { createClient } from 'npm:@supabase/supabase-js@2.39.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { companyName, companyUrl } = await req.json();

    if (!companyName || !companyUrl) {
      return new Response(JSON.stringify({ error: 'Company name and URL are required' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // First, verify the company exists in the competitors table
    const { data: competitor, error: competitorError } = await supabase
      .from('competitors')
      .select('name')
      .eq('name', companyName)
      .single();

    if (competitorError) {
      throw new Error(`Failed to verify competitor: ${competitorError.message}`);
    }

    if (!competitor) {
      throw new Error('Competitor not found');
    }

    // Query the events table using the verified company name
    const { data: events, error: eventsError } = await supabase
      .from('events')
      .select('*')
      .eq('company_name', competitor.name);

    if (eventsError) {
      throw new Error(`Failed to fetch events: ${eventsError.message}`);
    }

    // Format events to match the expected structure
    const formattedEvents = events.map(event => ({
      id: event.id,
      name: event.name,
      description: event.description,
      startDate: event.start_date,
      endDate: event.end_date,
      location: event.location,
      type: event.type,
      url: event.url
    }));

    // Update the competitor with the events
    const { error: updateError } = await supabase
      .from('competitors')
      .update({ events: formattedEvents })
      .eq('name', competitor.name);

    if (updateError) {
      throw new Error(`Failed to update competitor events: ${updateError.message}`);
    }

    return new Response(JSON.stringify(formattedEvents), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error:', error);
    return new Response(JSON.stringify({
      error: 'Internal server error',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});