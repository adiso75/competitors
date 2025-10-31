import React, { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { NewsItem } from '../../types';
import { useCompetitors } from '../../context/CompetitorContext';
import { formatDate, timeAgo, truncateString } from '../../utils/helpers';

interface NewsCardProps {
  newsItem: NewsItem;
}

const NewsCard: React.FC<NewsCardProps> = ({ newsItem }) => {
  const { competitors } = useCompetitors();
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(false);
  
  // Find the related competitor (if any)
  const relatedCompetitor = newsItem.competitorId
    ? competitors.find((c) => c.id === newsItem.competitorId)
    : null;

  const handleCompetitorClick = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(`/competitor/${id}`);
  };

  const content = newsItem.content || '';

  return (
    <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md">
      <div className="p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-3">
          <div className="flex items-center mb-2 md:mb-0">
            <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded-full">
              {newsItem.source}
            </span>
            <span className="ml-3 text-sm text-gray-500">{timeAgo(newsItem.date)}</span>
          </div>
          {relatedCompetitor ? (
            <button
              onClick={(e) => handleCompetitorClick(e, relatedCompetitor.id)}
              className="text-xs font-medium text-emerald-600 bg-emerald-100 px-2 py-1 rounded-full hover:bg-emerald-200 transition-colors"
            >
              {relatedCompetitor.name}
            </button>
          ) : (
            newsItem.competitorId === null && (
              <span className="text-xs font-medium text-purple-600 bg-purple-100 px-2 py-1 rounded-full">
                Industry News
              </span>
            )
          )}
        </div>

        <h3 className="text-xl font-semibold text-gray-900 mb-3">{newsItem.title}</h3>

        <div className="mb-4">
          {expanded ? (
            <p className="text-gray-700">{content}</p>
          ) : (
            <p className="text-gray-700">{truncateString(content, 150)}</p>
          )}
          {content.length > 150 && (
            <button
              onClick={() => setExpanded(!expanded)}
              className="mt-2 text-sm font-medium text-emerald-600 hover:text-emerald-700"
            >
              {expanded ? 'Show less' : 'Read more'}
            </button>
          )}
        </div>

        <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
          <span className="text-sm text-gray-500">{formatDate(newsItem.date)}</span>
          <a
            href={newsItem.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center text-sm font-medium text-emerald-600 hover:text-emerald-700"
          >
            Read full article <ExternalLink size={14} className="ml-1" />
          </a>
        </div>
      </div>
    </div>
  );
};

export default NewsCard;