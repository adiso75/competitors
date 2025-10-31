import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ExternalLink, Loader2, Trash2 } from 'lucide-react';
import { useNews } from '../../context/NewsContext';
import { useCompetitors } from '../../context/CompetitorContext';
import { formatDate } from '../../utils/helpers';
import { supabase } from '../../lib/supabase';

interface CompetitorNewsProps {
  competitorId: string;
}

const CompetitorNews: React.FC<CompetitorNewsProps> = ({ competitorId }) => {
  const { getNewsForCompetitor, refreshNews } = useNews();
  const { competitors } = useCompetitors();
  const [expandedNews, setExpandedNews] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  
  const news = getNewsForCompetitor(competitorId);
  const competitor = competitors.find(c => c.id === competitorId);

  const toggleExpand = (id: string) => {
    setExpandedNews(expandedNews === id ? null : id);
  };

  const handleDeleteNews = async (newsId: string) => {
    try {
      setIsDeletingId(newsId);
      
      // Mark the news item as deleted instead of removing it
      const { error: updateError } = await supabase
        .from('news')
        .update({ deleted: true })
        .eq('id', newsId);

      if (updateError) {
        throw updateError;
      }

      await refreshNews();
    } catch (err) {
      console.error('Error deleting news:', err);
      setError('Failed to delete news item');
    } finally {
      setIsDeletingId(null);
    }
  };

  const handleUpdateNews = async () => {
    if (!competitor) return;
    
    setIsUpdating(true);
    setError(null);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-news-v3`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ 
            companyUrl: competitor.website,
            companyName: competitor.name
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch news');
      }

      await refreshNews();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update news');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-medium text-gray-900">Latest News</h2>
        <button
          onClick={handleUpdateNews}
          className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 inline-flex items-center"
          disabled={isUpdating}
        >
          {isUpdating ? (
            <>
              <Loader2 size={16} className="mr-2 animate-spin" />
              Updating...
            </>
          ) : (
            'Update News'
          )}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-600 mb-6">
          {error}
        </div>
      )}

      {news.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <p className="text-lg text-gray-600 mb-4">No news found.</p>
          <button
            onClick={handleUpdateNews}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 inline-flex items-center"
            disabled={isUpdating}
          >
            {isUpdating ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Updating...
              </>
            ) : (
              'Update News'
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {news.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md"
            >
              <div className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between mb-3">
                  <div className="flex items-center mb-2 md:mb-0">
                    <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
                      {item.source}
                    </span>
                    <span className="ml-3 text-sm text-gray-500">
                      {formatDate(item.date)}
                    </span>
                  </div>
                  <button
                    onClick={() => handleDeleteNews(item.id)}
                    disabled={isDeletingId === item.id}
                    className="text-gray-400 hover:text-red-600 transition-colors"
                  >
                    {isDeletingId === item.id ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Trash2 size={16} />
                    )}
                  </button>
                </div>

                <h3 className="text-xl font-semibold text-gray-900 mb-3">{item.title}</h3>

                <div className="mb-4">
                  {expandedNews === item.id ? (
                    <div className="text-gray-700 prose prose-sm max-w-none">
                      <ReactMarkdown>{item.description || item.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <div className="text-gray-700 prose prose-sm max-w-none">
                      <ReactMarkdown>
                        {(item.description || item.content || '').length > 150 
                          ? (item.description || item.content || '').slice(0, 150) + '...'
                          : (item.description || item.content || '')
                        }
                      </ReactMarkdown>
                    </div>
                  )}
                  {(item.description || item.content || '').length > 150 && (
                    <button
                      onClick={() => toggleExpand(item.id)}
                      className="mt-2 text-sm font-medium text-emerald-600 hover:text-emerald-700"
                    >
                      {expandedNews === item.id ? 'Show less' : 'Read more'}
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-end mt-4 pt-4 border-t border-gray-100">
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
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CompetitorNews