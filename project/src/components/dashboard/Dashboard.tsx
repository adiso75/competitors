import React, { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { useNews } from '../../context/NewsContext';
import { ExternalLink, Loader2, RefreshCw, FileText } from 'lucide-react';
import { formatDate } from '../../utils/helpers';

// Function to generate a consistent color for each company name
const getCompanyColor = (companyName: string): string => {
  const colors = [
    'bg-emerald-100 text-emerald-700',
    'bg-blue-100 text-blue-700',
    'bg-purple-100 text-purple-700',
    'bg-pink-100 text-pink-700',
    'bg-indigo-100 text-indigo-700',
    'bg-orange-100 text-orange-700',
    'bg-teal-100 text-teal-700',
    'bg-red-100 text-red-700',
    'bg-yellow-100 text-yellow-700',
    'bg-cyan-100 text-cyan-700',
    'bg-lime-100 text-lime-700',
    'bg-rose-100 text-rose-700'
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

// Function to get company initials for icon
const getCompanyInitials = (companyName: string): string => {
  return companyName
    .split(' ')
    .map(word => word.charAt(0).toUpperCase())
    .slice(0, 2) // Take only first 2 initials
    .join('');
};

// Function to get icon background color (darker version of company color)
const getIconColor = (companyName: string): string => {
  const iconColors = [
    'bg-emerald-600',
    'bg-blue-600',
    'bg-purple-600',
    'bg-pink-600',
    'bg-indigo-600',
    'bg-orange-600',
    'bg-teal-600',
    'bg-red-600',
    'bg-yellow-600',
    'bg-cyan-600',
    'bg-lime-600',
    'bg-rose-600'
  ];
  
  // Generate a hash from the company name (same logic as getCompanyColor)
  let hash = 0;
  for (let i = 0; i < companyName.length; i++) {
    const char = companyName.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  const colorIndex = Math.abs(hash) % iconColors.length;
  return iconColors[colorIndex];
};

const Dashboard: React.FC = () => {
  const { news, refreshNews, isLoading } = useNews();
  const [isUpdating, setIsUpdating] = useState(false);
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  useEffect(() => {
    refreshNews();
  }, []);

  const handleUpdateNews = async () => {
    setIsUpdating(true);
    
    // Fire and forget - just trigger the function
    fetch(
      `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/update-news`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    ).catch(() => {
      // Ignore any errors - the function is working
    });

    // Wait a moment then refresh the news
    setTimeout(async () => {
      await refreshNews();
      setIsUpdating(false);
    }, 3000); // Give it 3 seconds then refresh
  };

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    
    try {
      // Use the service role key for edge function calls
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-news-report`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({}),
        }
      );

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        console.error('Response error:', errorText);
        throw new Error(`Failed to generate report: ${response.status} - ${errorText}`);
      }

      // Parse the JSON response
      const data = await response.json();
      
      if (data.success && data.reportUrl) {
        // Fetch the report content and create a blob for download
        const reportResponse = await fetch(data.reportUrl);
        if (!reportResponse.ok) {
          throw new Error('Failed to fetch report content');
        }
        
        const reportBlob = await reportResponse.blob();
        const downloadUrl = window.URL.createObjectURL(reportBlob);
        
        // Create download link
        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = data.filename || 'news-summary-report.html';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // Clean up the object URL
        window.URL.revokeObjectURL(downloadUrl);
      } else {
        throw new Error(data.error || 'Failed to generate report');
      }
      
    } catch (error) {
      console.error('Error generating report:', error);
      
      // Show a more user-friendly error message
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      alert(`Error generating report: ${errorMessage}\n\nPlease check your internet connection and try again.`);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 size={24} className="animate-spin text-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Latest News</h2>
        <div className="flex items-center space-x-3">
          <button
            onClick={handleGenerateReport}
            disabled={isGeneratingReport}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isGeneratingReport ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <FileText size={16} className="mr-2" />
                Generate Summary
              </>
            )}
          </button>
          <button
            onClick={handleUpdateNews}
            disabled={isUpdating}
            className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUpdating ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Updating News...
              </>
            ) : (
              <>
                <RefreshCw size={16} className="mr-2" />
                Update News
              </>
            )}
          </button>
        </div>
      </div>
      
      {news.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <p className="text-lg text-gray-600">No news available.</p>
          <button
            onClick={handleUpdateNews}
            disabled={isUpdating}
            className="mt-4 inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isUpdating ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Updating News...
              </>
            ) : (
              <>
                <RefreshCw size={16} className="mr-2" />
                Update News
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {news.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-lg border border-gray-200 shadow-sm p-6 hover:shadow-md transition-shadow"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3">
                <div className="flex items-center mb-2 sm:mb-0">
                  <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                    {item.source}
                  </span>
                  <span className="ml-3 text-sm text-gray-500">
                    {formatDate(item.date)}
                  </span>
                </div>
                <span className={`text-sm font-medium px-3 py-1 rounded-full flex items-center ${getCompanyColor(item.company_name)}`}>
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold mr-2 ${getIconColor(item.company_name)}`}>
                    {getCompanyInitials(item.company_name)}
                  </div>
                  {item.company_name}
                </span>
              </div>

              <h3 className="text-xl font-semibold text-gray-900 mb-3">
                {item.title}
              </h3>

              {item.description && (
                <div className="text-gray-600 mb-4 prose prose-sm max-w-none">
                  <ReactMarkdown>{item.description}</ReactMarkdown>
                </div>
              )}

              <div className="flex items-center justify-end pt-4 border-t border-gray-100">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-sm font-medium text-emerald-600 hover:text-emerald-700"
                >
                  Read full article <ExternalLink size={14} className="ml-1" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;