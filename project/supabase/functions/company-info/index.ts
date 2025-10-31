import { createClient } from 'npm:@supabase/supabase-js@2.39.7';
import OpenAI from 'npm:openai@4.28.4';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

const fallbackCompanyInfo = {
  description: 'N/A',
  founded: 'N/A',
  employees: 'N/A',
  headquarters: 'N/A',
  industry: 'N/A',
  products: [],
  fundingRounds: [],
  totalFunding: 0
};

// Helper function to extract company name from website URL
const extractCompanyName = (website: string): string => {
  // Remove protocol if present
  const cleanUrl = website.replace(/^(https?:\/\/)?(www\.)?/, '');
  // Get the domain without TLD
  const companyName = cleanUrl.split('.')[0];
  // Capitalize first letter
  return companyName.charAt(0).toUpperCase() + companyName.slice(1);
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      headers: corsHeaders
    });
  }

  try {
    const { website } = await req.json();

    if (!website) {
      return new Response(JSON.stringify({
        error: 'Website URL is required'
      }), {
        status: 400,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openaiApiKey) {
      console.error('OpenAI API key is not set');
      return new Response(JSON.stringify({
        error: 'Service configuration error',
        ...fallbackCompanyInfo
      }), {
        status: 200,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    const openai = new OpenAI({
      apiKey: openaiApiKey
    });

    const prompt = `Please provide information about the company with website ${website}. 
    Return only the following information in a concise format:
    - Company description (2-3 sentences)
    - Founded date (year)
    - Number of employees (range)
    - Headquarters location (city, country)
    - Industry
    - Products (list of main products with name and brief description, up to 3 products)
    - Funding information:
      * List of funding rounds (type, amount in USD, date)
      * Total funding amount in USD

    If you're not certain about any information, respond with "N/A" for that field.
    Format the response as JSON with the following structure:
    {
      "description": string,
      "founded": string,
      "employees": string,
      "headquarters": string,
      "industry": string,
      "products": [{ "name": string, "description": string }],
      "fundingRounds": [{ "type": string, "amount": number, "date": string }],
      "totalFunding": number
    }`;

    try {
      const completion = await openai.chat.completions.create({
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that provides structured company information in JSON format.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 800
      });

      const response = completion.choices[0].message.content;
      
      if (!response) {
        console.error('Empty response from OpenAI');
        return new Response(JSON.stringify(fallbackCompanyInfo), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }

      try {
        const parsedResponse = JSON.parse(response);
        
        // Validate and sanitize the response
        const companyInfo = {
          description: parsedResponse.description || 'N/A',
          founded: parsedResponse.founded || 'N/A',
          employees: parsedResponse.employees || 'N/A',
          headquarters: parsedResponse.headquarters || 'N/A',
          industry: parsedResponse.industry || 'N/A',
          products: Array.isArray(parsedResponse.products) 
            ? parsedResponse.products.map((product: any) => ({
                name: product.name || 'N/A',
                description: product.description || 'N/A'
              }))
            : [],
          fundingRounds: Array.isArray(parsedResponse.fundingRounds)
            ? parsedResponse.fundingRounds.map((round: any, index: number) => ({
                id: `auto-${Date.now()}-${index}`,
                type: round.type || 'N/A',
                amount: typeof round.amount === 'number' ? round.amount : 0,
                date: round.date || new Date().toISOString().split('T')[0],
                is_manual: false
              }))
            : [],
          totalFunding: typeof parsedResponse.totalFunding === 'number' 
            ? parsedResponse.totalFunding 
            : 0
        };

        // Extract proper company name
        const companyName = extractCompanyName(website);

        // Store the data in Supabase
        const { data: existingCompany } = await supabase
          .from('competitors')
          .select('id, manual_funding_rounds')
          .eq('website', website)
          .single();

        if (existingCompany) {
          // Only update if there are no manual funding rounds
          const shouldUpdateFunding = !existingCompany.manual_funding_rounds?.length;

          // Update existing company
          const { error: updateError } = await supabase
            .from('competitors')
            .update({
              name: companyName,
              description: companyInfo.description,
              founded: companyInfo.founded,
              employees: companyInfo.employees,
              headquarters: companyInfo.headquarters,
              industry: companyInfo.industry,
              products: companyInfo.products,
              ...(shouldUpdateFunding ? {
                funding_rounds: companyInfo.fundingRounds,
                total_funding: companyInfo.totalFunding
              } : {}),
              last_updated: new Date().toISOString()
            })
            .eq('id', existingCompany.id);

          if (updateError) {
            console.error('Error updating company:', updateError);
          }
        } else {
          // Insert new company
          const { error: insertError } = await supabase
            .from('competitors')
            .insert({
              name: companyName,
              website,
              description: companyInfo.description,
              founded: companyInfo.founded,
              employees: companyInfo.employees,
              headquarters: companyInfo.headquarters,
              industry: companyInfo.industry,
              products: companyInfo.products,
              funding_rounds: companyInfo.fundingRounds,
              total_funding: companyInfo.totalFunding,
              last_updated: new Date().toISOString()
            });

          if (insertError) {
            console.error('Error inserting company:', insertError);
          }
        }

        return new Response(JSON.stringify(companyInfo), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      } catch (parseError) {
        console.error('Error parsing OpenAI response:', parseError);
        return new Response(JSON.stringify(fallbackCompanyInfo), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }
    } catch (openaiError) {
      console.error('OpenAI API error:', openaiError);
      return new Response(JSON.stringify(fallbackCompanyInfo), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }
  } catch (error) {
    console.error('General error:', error);
    return new Response(JSON.stringify(fallbackCompanyInfo), {
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
});