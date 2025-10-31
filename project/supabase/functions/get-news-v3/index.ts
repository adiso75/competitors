import { createClient } from 'npm:@supabase/supabase-js@2.39.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// Helper function to extract base domain from website URL
function getBaseDomain(website: string): string {
  try {
    // Remove protocol if present
    const cleanUrl = website.replace(/^https?:\/\//, '').replace(/^www\./, '');
    // Get the domain part before the first dot
    const domain = cleanUrl.split('.')[0];
    return domain.toLowerCase();
  } catch (error) {
    return '';
  }
}

// Helper function to check if article is relevant to the company
function isRelevantArticle(article: any, companyName: string, baseDomain: string): boolean {
  const title = (article.title || '').toLowerCase();
  const description = (article.description || '').toLowerCase();
  const content = title + ' ' + description;
  
  const companyNameLower = companyName.toLowerCase();
  const baseDomainLower = baseDomain.toLowerCase();
  
  // Check if the article content mentions the company name or base domain
  return content.includes(companyNameLower) || content.includes(baseDomainLower);
}

interface NewsItem {
  date: string;
  title: string;
  description: string;
  url: string;
  source: string;
  news_date_str?: string;
}

// Helper function to convert relative date string to actual date
function parseDateString(dateStr: string): Date {
  const now = new Date();
  const matches = dateStr.toLowerCase().match(/(\d+)?\s*(day|week|month|year|hour|minute|second)s?\s+ago/);
  
  if (!matches) return now;

  const amount = matches[1] ? parseInt(matches[1]) : 1;
  const unit = matches[2];

  switch (unit) {
    case 'year':
      now.setFullYear(now.getFullYear() - amount);
      break;
    case 'month':
      now.setMonth(now.getMonth() - amount);
      break;
    case 'week':
      now.setDate(now.getDate() - (amount * 7));
      break;
    case 'day':
      now.setDate(now.getDate() - amount);
      break;
    case 'hour':
      now.setHours(now.getHours() - amount);
      break;
    case 'minute':
      now.setMinutes(now.getMinutes() - amount);
      break;
    case 'second':
      now.setSeconds(now.getSeconds() - amount);
      break;
  }

  return now;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { website, companyName } = await req.json();

    if (!website) {
      return new Response(
        JSON.stringify({ error: 'Website URL is required' }),
        { 
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Get company name from parameter or extract from website domain
    const finalCompanyName = companyName || website.split('.')[0];
    const baseDomain = getBaseDomain(website);

    // Calculate date range (last 6 months)
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 6);

    // Format dates for the API
    const from = startDate.toISOString().split('T')[0];
    const to = endDate.toISOString().split('T')[0];

    // NewsAPI request
    const newsApiKey = Deno.env.get('NEWS_API_KEY');
    const newsApiUrl = `https://newsapi.org/v2/everything?q=${encodeURIComponent(finalCompanyName)}&from=${from}&to=${to}&sortBy=publishedAt&language=en&apiKey=${newsApiKey}`;

    const response = await fetch(newsApiUrl);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(`NewsAPI error: ${data.message || 'Unknown error'}`);
    }

    // Format and filter the news items
    const newsItems: NewsItem[] = data.articles
      .filter((article: any) => article.title && article.description && article.url)
      .filter((article: any) => isRelevantArticle(article, finalCompanyName, baseDomain))
      .map((article: any) => {
        // Generate a relative date string
        const articleDate = new Date(article.publishedAt);
        const daysDiff = Math.floor((endDate.getTime() - articleDate.getTime()) / (1000 * 60 * 60 * 24));
        
        let news_date_str;
        if (daysDiff === 0) {
          news_date_str = 'Today';
        } else if (daysDiff === 1) {
          news_date_str = 'Yesterday';
        } else if (daysDiff < 7) {
          news_date_str = `${daysDiff} days ago`;
        } else if (daysDiff < 30) {
          const weeks = Math.floor(daysDiff / 7);
          news_date_str = `${weeks} week${weeks > 1 ? 's' : ''} ago`;
        } else {
          const months = Math.floor(daysDiff / 30);
          news_date_str = `${months} month${months > 1 ? 's' : ''} ago`;
        }

        return {
          date: articleDate.toISOString(),
          title: article.title,
          description: article.description,
          url: article.url,
          source: article.source.name,
          news_date_str
        };
      })
      .slice(0, 10); // Limit to 10 most recent articles

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Store news items in the database
    for (const item of newsItems) {
      try {
        // Check if a news item with the same company_name and title already exists
        const { data: existingNews, error: selectError } = await supabase
          .from('news')
          .select('id')
          .eq('company_name', finalCompanyName)
          .eq('title', item.title)
          .eq('deleted', false)
          .single();

        if (selectError && selectError.code !== 'PGRST116') {
          // PGRST116 is "not found" error, which is expected when no duplicate exists
          console.error('Error checking for existing news:', selectError);
          continue;
        }

        if (existingNews) {
          // Update existing news item with latest information
          const { error: updateError } = await supabase
            .from('news')
            .update({
              description: item.description,
              url: item.url,
              date: item.date,
              source: item.source,
              news_date_str: item.news_date_str
            })
            .eq('id', existingNews.id);

          if (updateError) {
            console.error('Error updating existing news:', updateError);
          }
        } else {
          // Insert new news item
          const { error: insertError } = await supabase
            .from('news')
            .insert({
              company_name: finalCompanyName,
              title: item.title,
              description: item.description,
              url: item.url,
              date: item.date,
              source: item.source,
              news_date_str: item.news_date_str,
              deleted: false
            });

          if (insertError) {
            console.error('Error inserting new news:', insertError);
          }
        }
      } catch (error) {
        console.error('Error processing news item:', error);
        continue;
      }
    }

    return new Response(
      JSON.stringify(newsItems),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});