import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const generateReportFilename = (): string => {
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.]/g, '-').split('.')[0];
  return `reports/news-summary-${timestamp}.html`;
};

const generateHTML = (newsItems: any[]): string => {
  const now = new Date();
  const formattedDate = now.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const newsHTML = newsItems.map(item => `
    <div class="news-item">
      <h3><a href="${item.url}" target="_blank">${item.title}</a></h3>
      <p class="company">${item.company_name}</p>
      ${item.description ? `<p class="description">${item.description}</p>` : ''}
      <p class="date">${item.date ? new Date(item.date).toLocaleDateString() : 'No date'}</p>
      ${item.source ? `<p class="source">Source: ${item.source}</p>` : ''}
    </div>
  `).join('');

  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>News Summary - ${formattedDate}</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            border-radius: 10px;
            text-align: center;
            margin-bottom: 30px;
        }
        .header h1 {
            margin: 0;
            font-size: 2.5em;
        }
        .header p {
            margin: 10px 0 0 0;
            opacity: 0.9;
        }
        .news-item {
            background: white;
            margin-bottom: 20px;
            padding: 25px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            border-left: 4px solid #667eea;
        }
        .news-item h3 {
            margin-top: 0;
            color: #2c3e50;
        }
        .news-item h3 a {
            color: #2c3e50;
            text-decoration: none;
        }
        .news-item h3 a:hover {
            color: #667eea;
            text-decoration: underline;
        }
        .company {
            font-weight: bold;
            color: #667eea;
            margin: 10px 0;
        }
        .description {
            color: #555;
            margin: 15px 0;
        }
        .date, .source {
            font-size: 0.9em;
            color: #777;
            margin: 5px 0;
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding: 20px;
            color: #777;
            border-top: 1px solid #ddd;
        }
        .no-news {
            text-align: center;
            color: #777;
            font-style: italic;
            padding: 40px;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>📰 News Summary</h1>
        <p>Generated on ${formattedDate}</p>
    </div>
    
    ${newsItems.length > 0 ? newsHTML : '<div class="no-news">No news items found for today.</div>'}
    
    <div class="footer">
        <p>Generated automatically by your news monitoring system</p>
    </div>
</body>
</html>
  `;
};

const sendSlackNotification = async (reportUrl: string, newsCount: number): Promise<void> => {
  const webhookUrl = Deno.env.get('SLACK_WEBHOOK_URL');
  
  if (!webhookUrl) {
    console.log('No Slack webhook URL configured, skipping notification');
    return;
  }

  const message = {
    text: `📰 Daily News Summary Ready!`,
    blocks: [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `*📰 Daily News Summary*\n\n*${newsCount}* news items found today.\n\n<${reportUrl}|📖 View Full Report>`
        }
      }
    ]
  };

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(message),
    });

    if (!response.ok) {
      throw new Error(`Slack API error: ${response.status}`);
    }

    console.log('Slack notification sent successfully');
  } catch (error) {
    console.error('Failed to send Slack notification:', error);
    throw error;
  }
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get today's news
    const today = new Date().toISOString().split('T')[0];
    
    const { data: newsItems, error: newsError } = await supabase
      .from('news')
      .select('*')
      .gte('created_at', `${today}T00:00:00.000Z`)
      .lt('created_at', `${today}T23:59:59.999Z`)
      .eq('deleted', false)
      .order('created_at', { ascending: false });

    if (newsError) {
      throw new Error(`Failed to fetch news: ${newsError.message}`);
    }

    const newsCount = newsItems?.length || 0;
    console.log(`Found ${newsCount} news items for ${today}`);

    // Generate HTML report
    const htmlContent = generateHTML(newsItems || []);
    const filename = generateReportFilename();

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('competitors')
      .upload(filename, new Blob([htmlContent], { type: 'text/html' }), {
        contentType: 'text/html',
        cacheControl: '3600',
        upsert: true
      });

    if (uploadError) {
      throw new Error(`Failed to upload report: ${uploadError.message}`);
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from('competitors')
      .getPublicUrl(filename);

    const reportUrl = urlData.publicUrl;
    console.log(`Report uploaded successfully: ${reportUrl}`);

    // Send Slack notification
    await sendSlackNotification(reportUrl, newsCount);

    return new Response(
      JSON.stringify({
        success: true,
        message: `News summary generated successfully with ${newsCount} items`,
        reportUrl,
        filename,
        newsCount
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );

  } catch (error) {
    console.error('Error generating news summary:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});