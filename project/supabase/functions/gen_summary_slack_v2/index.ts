import { createClient } from 'npm:@supabase/supabase-js@2.39.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

// Helper function to generate filename
const generateReportFilename = (): string => {
  const now = new Date();
  const timestamp = now.toISOString().replace(/[:.]/g, '-').split('.')[0];
  return `reports/news-summary-${timestamp}.html`;
};

// Helper function to get company initials for icon
const getCompanyInitials = (companyName: string): string => {
  return companyName
    .split(' ')
    .map(word => word.charAt(0).toUpperCase())
    .slice(0, 2) // Take only first 2 initials
    .join('');
};

// Helper function to get icon background color (darker version of company color)
const getIconColor = (companyName: string): string => {
  const iconColors = [
    'emerald-600', 'blue-600', 'purple-600', 'pink-600', 'indigo-600', 'orange-600',
    'teal-600', 'red-600', 'yellow-600', 'cyan-600', 'lime-600', 'rose-600'
  ];
  
  // Generate a hash from the company name
  let hash = 0;
  for (let i = 0; i < companyName.length; i++) {
    const char = companyName.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  const colorIndex = Math.abs(hash) % iconColors.length;
  return iconColors[colorIndex];
};

const uploadFileToSlack = async (htmlContent: string, newsCount: number, filename: string): Promise<void> => {
  const slackToken = Deno.env.get('SLACK_BOT_TOKEN');
  const slackChannel = Deno.env.get('SLACK_CHANNEL_ID');
  
  if (!slackToken) {
    throw new Error('SLACK_BOT_TOKEN environment variable not configured. Please add your Slack bot token (starts with xoxb-) as a Supabase Edge Function secret.');
  }
  
  if (!slackChannel) {
    throw new Error('SLACK_CHANNEL_ID environment variable not configured. Please add your Slack channel ID as a Supabase Edge Function secret.');
  }

  // Validate token format
  if (!slackToken.startsWith('xoxb-')) {
    throw new Error('Invalid SLACK_BOT_TOKEN format. Token should start with "xoxb-". Please check your Slack bot token.');
  }

  const reportDate = new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  // Create form data for file upload
  const formData = new FormData();
  formData.append('token', slackToken);
  formData.append('channels', slackChannel);
  formData.append('filename', filename.split('/').pop() || 'news-summary.html');
  formData.append('filetype', 'html');
  formData.append('title', `📰 News Summary Report - ${reportDate}`);
  formData.append('initial_comment', `📰 *News Summary Report*\n\n*Generated on:* ${reportDate}\n*Total news items:* ${newsCount}\n\nDownload the attached HTML file to view the complete report.`);
  
  // Create a blob from the HTML content
  const htmlBlob = new Blob([htmlContent], { type: 'text/html' });
  formData.append('file', htmlBlob, filename.split('/').pop() || 'news-summary.html');

  try {
    const response = await fetch('https://slack.com/api/files.upload', {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Slack API response:', response.status, errorText);
      throw new Error(`Slack API error (${response.status}): ${errorText}. Please verify your SLACK_BOT_TOKEN has 'files:write' and 'chat:write' permissions.`);
    }

    const result = await response.json();
    console.log('Slack API result:', result);
    
    if (!result.ok) {
      let errorMessage = `Slack API error: ${result.error}`;
      if (result.error === 'invalid_auth') {
        errorMessage += '. Please verify your SLACK_BOT_TOKEN is correct and has the required permissions (files:write, chat:write).';
      } else if (result.error === 'channel_not_found') {
        errorMessage += '. Please verify your SLACK_CHANNEL_ID is correct and the bot has access to the channel.';
      } else if (result.error === 'missing_scope') {
        errorMessage += '. Your Slack bot is missing required permissions. Please add "files:write" and "chat:write" scopes to your Slack app and reinstall it to your workspace.';
      }
      throw new Error(errorMessage);
    }

    console.log('File uploaded to Slack successfully');
  } catch (error) {
    console.error('Failed to upload file to Slack:', error);
    throw error;
  }
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Calculate date range for recent news (from first day of previous month to current date)
    const currentDate = new Date();
    const startOfPreviousMonth = new Date();
    startOfPreviousMonth.setMonth(startOfPreviousMonth.getMonth() - 1);
    startOfPreviousMonth.setDate(1); // Set to first day of previous month
    startOfPreviousMonth.setHours(0, 0, 0, 0); // Set to beginning of day
    
    const formatDateRange = (startDate: Date, endDate: Date): string => {
      const options: Intl.DateTimeFormatOptions = { 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric' 
      };
      return `${startDate.toLocaleDateString('en-US', options)} to ${endDate.toLocaleDateString('en-US', options)}`;
    };

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables');
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Function to get consistent color for each company
    const getCompanyColor = (companyName: string): string => {
      const colors = [
        'emerald', 'blue', 'purple', 'pink', 'indigo', 'orange',
        'teal', 'red', 'yellow', 'cyan', 'lime', 'rose'
      ];
      
      // Generate a hash from the company name
      let hash = 0;
      for (let i = 0; i < companyName.length; i++) {
        const char = companyName.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
      }
      
      // Use the hash to select a color consistently
      const colorIndex = Math.abs(hash) % colors.length;
      return colors[colorIndex];
    };

    // Fetch all news from the database
    const { data: news, error: newsError } = await supabase
      .from('news')
      .select('*')
      .eq('deleted', false)
      .gte('date', '2025-01-01T00:00:00.000Z')
      .order('date', { ascending: false });

    if (newsError) {
      throw new Error(`Failed to fetch news: ${newsError.message}`);
    }

    if (!news || news.length === 0) {
      throw new Error('No news found to generate report');
    }

    // Debug: Log total news count and company breakdown
    console.log(`Total news items fetched: ${news.length}`);
    
    // Group news by company
    const newsByCompany = news.reduce((acc, item) => {
      const company = item.company_name || 'Unknown';
      if (!acc[company]) {
        acc[company] = [];
      }
      acc[company].push(item);
      return acc;
    }, {} as Record<string, any[]>);

    // Debug: Log company counts
    Object.entries(newsByCompany).forEach(([company, articles]) => {
      console.log(`${company}: ${articles.length} articles`);
    });

    // Filter recent news (from first day of previous month to current date)
    const recentNews = news
      .filter(item => {
        const itemDate = new Date(item.date);
        return itemDate >= startOfPreviousMonth && itemDate <= currentDate;
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    // Sort companies by number of articles (descending)
    const sortedCompanies = Object.entries(newsByCompany)
      .sort(([, articlesA], [, articlesB]) => articlesB.length - articlesA.length);

    // Generate HTML content for the report
    const reportDate = currentDate.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    let htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>News Summary Report</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
        }
        :root {
            --emerald-600: #059669;
            --blue-600: #2563eb;
            --purple-600: #9333ea;
            --pink-600: #db2777;
            --indigo-600: #4f46e5;
            --orange-600: #ea580c;
            --teal-600: #0d9488;
            --red-600: #dc2626;
            --yellow-600: #ca8a04;
            --cyan-600: #0891b2;
            --lime-600: #65a30d;
            --rose-600: #e11d48;
        }
        .header {
            text-align: center;
            border-bottom: 2px solid #10b981;
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .header h1 {
            color: #10b981;
            margin: 0;
        }
        .header p {
            color: #666;
            margin: 10px 0 0 0;
        }
        .company-section {
            margin-bottom: 40px;
            page-break-inside: avoid;
        }
        .company-title {
            background-color: #f0fdf4;
            color: #065f46;
            padding: 10px 15px;
            border-left: 4px solid #10b981;
            margin-bottom: 20px;
            font-size: 18px;
            font-weight: bold;
        }
        .news-item {
            margin-bottom: 25px;
            padding: 15px;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            background-color: #fafafa;
        }
        .news-title {
            font-weight: bold;
            color: #1f2937;
            margin-bottom: 8px;
            font-size: 16px;
        }
        .news-meta {
            color: #6b7280;
            font-size: 12px;
            margin-bottom: 10px;
        }
        .news-description {
            color: #4b5563;
            font-size: 14px;
            line-height: 1.5;
        }
        .news-url {
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px solid #e5e7eb;
        }
        .news-link {
            color: #10b981;
            text-decoration: none;
            font-size: 13px;
            font-weight: 500;
        }
        .news-link:hover {
            text-decoration: underline;
        }
        .recent-news-section {
            background-color: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 30px;
        }
        .recent-news-title {
            font-size: 20px;
            font-weight: bold;
            color: #1f2937;
            margin-bottom: 5px;
        }
        .recent-news-subtitle {
            color: #6b7280;
            font-size: 14px;
            margin-bottom: 20px;
        }
        .clickable-title {
            color: #10b981;
            text-decoration: none;
        }
        .clickable-title:hover {
            text-decoration: underline;
        }
        .summary-stats {
            background-color: #f9fafb;
            padding: 20px;
            border-radius: 8px;
            margin-bottom: 30px;
        }
        .recent-news-item {
            margin-bottom: 20px;
            padding: 15px;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            background-color: white;
        }
        .company-tag {
            display: inline-flex;
            align-items: center;
            font-size: 12px;
            font-weight: 500;
            padding: 4px 8px;
            border-radius: 12px;
            margin-bottom: 8px;
        }
        .company-icon {
            width: 16px;
            height: 16px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 8px;
            font-weight: bold;
            margin-right: 6px;
        }
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 15px;
        }
        .stat-item {
            text-align: center;
        }
        .stat-number {
            font-size: 24px;
            font-weight: bold;
            color: #10b981;
        }
        .stat-label {
            color: #6b7280;
            font-size: 14px;
        }
        .table-of-contents {
            background-color: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 30px;
        }
        .toc-title {
            font-size: 18px;
            font-weight: bold;
            color: #1f2937;
            margin-bottom: 15px;
            border-bottom: 2px solid #10b981;
            padding-bottom: 8px;
        }
        .toc-list {
            list-style: none;
            padding: 0;
            margin: 0;
        }
        .toc-item {
            margin-bottom: 8px;
        }
        .toc-link {
            color: #10b981;
            text-decoration: none;
            font-weight: 500;
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 8px 12px;
            border-radius: 4px;
            transition: background-color 0.2s;
        }
        .toc-link:hover {
            background-color: #f0fdf4;
            text-decoration: underline;
        }
        .toc-count {
            background-color: #10b981;
            color: white;
            font-size: 12px;
            padding: 2px 8px;
            border-radius: 12px;
            font-weight: normal;
        }
        
        /* Company-specific colors */
        .company-emerald { border-left-color: #10b981; }
        .company-emerald .company-title { background-color: #ecfdf5; color: #065f46; }
        .company-emerald .toc-count { background-color: #10b981; }
        
        .company-blue { border-left-color: #3b82f6; }
        .company-blue .company-title { background-color: #eff6ff; color: #1e40af; }
        .company-blue .toc-count { background-color: #3b82f6; }
        
        .company-purple { border-left-color: #8b5cf6; }
        .company-purple .company-title { background-color: #f5f3ff; color: #5b21b6; }
        .company-purple .toc-count { background-color: #8b5cf6; }
        
        .company-pink { border-left-color: #ec4899; }
        .company-pink .company-title { background-color: #fdf2f8; color: #be185d; }
        .company-pink .toc-count { background-color: #ec4899; }
        
        .company-indigo { border-left-color: #6366f1; }
        .company-indigo .company-title { background-color: #eef2ff; color: #3730a3; }
        .company-indigo .toc-count { background-color: #6366f1; }
        
        .company-orange { border-left-color: #f97316; }
        .company-orange .company-title { background-color: #fff7ed; color: #c2410c; }
        .company-orange .toc-count { background-color: #f97316; }
        
        .company-teal { border-left-color: #14b8a6; }
        .company-teal .company-title { background-color: #f0fdfa; color: #0f766e; }
        .company-teal .toc-count { background-color: #14b8a6; }
        
        .company-red { border-left-color: #ef4444; }
        .company-red .company-title { background-color: #fef2f2; color: #b91c1c; }
        .company-red .toc-count { background-color: #ef4444; }
        
        .company-yellow { border-left-color: #eab308; }
        .company-yellow .company-title { background-color: #fefce8; color: #a16207; }
        .company-yellow .toc-count { background-color: #eab308; }
        
        .company-cyan { border-left-color: #06b6d4; }
        .company-cyan .company-title { background-color: #ecfeff; color: #0e7490; }
        .company-cyan .toc-count { background-color: #06b6d4; }
        
        .company-lime { border-left-color: #84cc16; }
        .company-lime .company-title { background-color: #f7fee7; color: #4d7c0f; }
        .company-lime .toc-count { background-color: #84cc16; }
        
        .company-rose { border-left-color: #f43f5e; }
        .company-rose .company-title { background-color: #fff1f2; color: #be123c; }
        .company-rose .toc-count { background-color: #f43f5e; }
    </style>
</head>
<body>
    <div class="header">
        <h1>News Summary Report</h1>
        <p>Generated on ${reportDate}</p>
    </div>

    <div class="summary-stats">
        <div class="stats-grid">
            <div class="stat-item">
                <div class="stat-number">${news.length}</div>
                <div class="stat-label">Total News Items (since 2025)</div>
            </div>
            <div class="stat-item">
                <div class="stat-number">${sortedCompanies.length}</div>
                <div class="stat-label">Companies Covered</div>
            </div>
        </div>
    </div>

    <div class="recent-news-section">
        <div class="recent-news-title">Recent News</div>
        <div class="recent-news-subtitle">From ${formatDateRange(startOfPreviousMonth, currentDate)}</div>`;

    if (recentNews.length === 0) {
      htmlContent += `
        <div style="text-align: center; color: #6b7280; padding: 20px;">
            No news found from ${formatDateRange(startOfPreviousMonth, currentDate)}.
        </div>`;
    } else {
      recentNews.slice(0, 10).forEach((item) => { // Show max 10 recent items
        const newsDate = new Date(item.date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
        
        const companyColor = getCompanyColor(item.company_name);
        const iconColor = getIconColor(item.company_name);
        const initials = getCompanyInitials(item.company_name);

        htmlContent += `
        <div class="recent-news-item">
            <div class="company-tag company-${companyColor}">
                <div class="company-icon" style="background-color: var(--${iconColor});">
                    ${initials}
                </div>
                ${item.company_name}
            </div>
            <div class="news-title">
                <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="clickable-title">
                    ${item.title}
                </a>
            </div>
            <div class="news-meta">
                ${item.source} • ${newsDate}
            </div>
            <div class="news-description">
                ${item.description || 'No description available'}
            </div>
        </div>`;
      });
    }

    htmlContent += `
    </div>

    <div class="table-of-contents">
        <div class="toc-title">Table of Contents</div>
        <ul class="toc-list">`;

    // Add table of contents entries (sorted by article count descending)
    for (const [company, companyNews] of sortedCompanies) {
      const companyId = company.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
      const companyColor = getCompanyColor(company);
      htmlContent += `
            <li class="toc-item">
                <a href="#company-${companyId}" class="toc-link company-${companyColor}">
                    <span>${company}</span>
                    <span class="toc-count company-${companyColor}">${companyNews.length}</span>
                </a>
            </li>`;
    }

    htmlContent += `
        </ul>
    </div>
`;

    // Add news by company (using the same sorted order)
    for (const [company, companyNews] of sortedCompanies) {
      const companyId = company.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
      const companyColor = getCompanyColor(company);
      htmlContent += `
    <div class="company-section company-${companyColor}" id="company-${companyId}">
        <div class="company-title">${company} (${companyNews.length} articles)</div>
`;

      companyNews.forEach((item) => {
        const newsDate = new Date(item.date).toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });

        htmlContent += `
        <div class="news-item">
            <div class="news-title">
                <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="clickable-title">
                    ${item.title}
                </a>
            </div>
            <div class="news-meta">
                ${item.source} • ${newsDate}
            </div>
            <div class="news-description">
                ${item.description || 'No description available'}
            </div>
            <div class="news-url">
                <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="news-link">
                    📖 Read full article
                </a>
            </div>
        </div>
`;
      });

      htmlContent += `    </div>`;
    }

    htmlContent += `
</body>
</html>`;

    // Save HTML report to Supabase Storage
    const filename = generateReportFilename();
    
    // Ensure the bucket exists and is public
    const { data: buckets, error: listError } = await supabase.storage.listBuckets();
    
    if (listError) {
      console.error('Error listing buckets:', listError);
    }
    
    const competitorsBucket = buckets?.find(bucket => bucket.name === 'competitors');
    
    if (!competitorsBucket) {
      // Create the bucket if it doesn't exist
      const { error: createError } = await supabase.storage.createBucket('competitors', {
        public: true,
        allowedMimeTypes: ['text/html', 'application/pdf', 'image/*', 'text/*'],
        fileSizeLimit: 52428800 // 50MB
      });
      
      if (createError) {
        console.error('Error creating bucket:', createError);
        throw new Error(`Failed to create storage bucket: ${createError.message}`);
      }
    } else if (!competitorsBucket.public) {
      // Make the bucket public if it isn't already
      const { error: updateError } = await supabase.storage.updateBucket('competitors', {
        public: true
      });
      
      if (updateError) {
        console.error('Error making bucket public:', updateError);
        throw new Error(`Failed to make bucket public: ${updateError.message}`);
      }
    }
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('competitors')
      .upload(filename, new Blob([htmlContent], { type: 'text/html' }), {
        contentType: 'text/html',
        cacheControl: '0, no-cache, no-store, must-revalidate',
        upsert: true
      });

    if (uploadError) {
      console.error('Upload error details:', uploadError);
      throw new Error(`Failed to upload report to storage: ${uploadError.message}`);
    }

    // Get public URL for the uploaded report
    const { data: publicUrlData } = supabase.storage
      .from('competitors')
      .getPublicUrl(filename);

    if (!publicUrlData?.publicUrl) {
      throw new Error('Failed to get public URL for the report');
    }

    const reportUrl = publicUrlData.publicUrl;
    
    console.log('Report uploaded successfully:', {
      filename,
      reportUrl,
      uploadData
    });

    // Upload file directly to Slack as attachment
    await uploadFileToSlack(htmlContent, news.length, filename);

    // Return success response
    return new Response(JSON.stringify({
      success: true, 
      message: 'Report generated and uploaded to Slack successfully',
      reportUrl: reportUrl,
      filename: filename,
      stats: {
        totalNews: news.length,
        companiesCovered: sortedCompanies.length,
        recentNews: recentNews.length,
        dateRange: formatDateRange(startOfPreviousMonth, currentDate)
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error in gen_summary_slack_v2 function:', error);
    
    return new Response(JSON.stringify({
      error: 'Internal server error',
      details: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});