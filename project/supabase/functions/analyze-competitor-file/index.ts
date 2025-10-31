import { createClient } from 'npm:@supabase/supabase-js@2.39.7';
import OpenAI from 'npm:openai@4.28.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

interface AnalysisResult {
  company_name: string;
  event_title: string;
  date: string;
  location: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { fileName } = await req.json();

    if (!fileName) {
      return new Response(JSON.stringify({
        error: 'File name is required'
      }), {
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

    // Download the file from Supabase Storage
    const { data: fileData, error: downloadError } = await supabase.storage
      .from('competitors')
      .download(fileName);

    if (downloadError) {
      throw new Error(`Failed to download file: ${downloadError.message}`);
    }

    if (!fileData) {
      throw new Error('File not found');
    }

    // Convert file to text
    let fileContent: string;
    try {
      fileContent = await fileData.text();
    } catch (error) {
      throw new Error('Failed to read file content. File might be binary or corrupted.');
    }

    // Initialize OpenAI
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    const openai = new OpenAI({
      apiKey: openaiApiKey
    });

    // Analyze the file content with OpenAI
    const prompt = `
Please analyze the following document content and extract event information. 
Return ONLY a JSON object with the following structure:
{
  "company_name": "string - the company name mentioned in the document",
  "event_title": "string - the title or name of the event",
  "date": "string - the event date in YYYY-MM-DD format if possible, or the original format if not",
  "location": "string - the event location (city, venue, etc.)"
}

If any information is not found or unclear, use "N/A" for that field.

Document content:
${fileContent.substring(0, 4000)} // Limit content to avoid token limits
`;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that extracts structured event information from documents. Always respond with valid JSON only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.1,
        max_tokens: 500
      });

      const response = completion.choices[0].message.content;
      
      if (!response) {
        throw new Error('Empty response from OpenAI');
      }

      try {
        const analysisResult: AnalysisResult = JSON.parse(response);
        
        // Validate the response structure
        const result = {
          company_name: analysisResult.company_name || 'N/A',
          event_title: analysisResult.event_title || 'N/A',
          date: analysisResult.date || 'N/A',
          location: analysisResult.location || 'N/A'
        };

        return new Response(JSON.stringify(result), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

      } catch (parseError) {
        console.error('Error parsing OpenAI response:', parseError);
        throw new Error('Failed to parse AI response');
      }

    } catch (openaiError) {
      console.error('OpenAI API error:', openaiError);
      throw new Error('Failed to analyze file content with AI');
    }

  } catch (error) {
    console.error('Error in analyze-competitor-file function:', error);
    
    return new Response(JSON.stringify({
      error: 'Internal server error',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});