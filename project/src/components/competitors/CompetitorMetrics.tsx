import React from 'react';
import { TrendingUp, TrendingDown, Users, Eye, RefreshCw } from 'lucide-react';
import { Competitor } from '../../types';
import { formatDate } from '../../utils/helpers';

interface CompetitorMetricsProps {
  competitor: Competitor;
}

const CompetitorMetrics: React.FC<CompetitorMetricsProps> = ({ competitor }) => {
  const { linkedinMetrics } = competitor;

  if (!linkedinMetrics) {
    return (
      <div className="p-6 text-center text-gray-500">
        <p>No LinkedIn metrics available for this competitor.</p>
      </div>
    );
  }

  const isPositiveGrowth = linkedinMetrics.followersGrowth >= 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium text-gray-900">LinkedIn Metrics</h2>
        <button
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 inline-flex items-center"
        >
          <RefreshCw size={16} className="mr-2" />
          Refresh Metrics
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Followers Card */}
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <Users size={20} className="text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">LinkedIn Followers</p>
                <p className="text-2xl font-semibold text-gray-900 mt-1">
                  {linkedinMetrics.followers.toLocaleString()}
                </p>
              </div>
            </div>
            <div className={`flex items-center ${isPositiveGrowth ? 'text-green-600' : 'text-red-600'}`}>
              {isPositiveGrowth ? (
                <TrendingUp size={20} className="mr-1" />
              ) : (
                <TrendingDown size={20} className="mr-1" />
              )}
              <span className="text-sm font-medium">
                {isPositiveGrowth ? '+' : ''}{linkedinMetrics.followersGrowth}%
              </span>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-4">
            Growth in the last 30 days
          </p>
        </div>

        {/* Page Views Card */}
        <div className="bg-white p-6 rounded-lg border border-gray-200 shadow-sm">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Eye size={20} className="text-purple-600" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-500">LinkedIn Page Views</p>
              <p className="text-2xl font-semibold text-gray-900 mt-1">
                {linkedinMetrics.pageViews.toLocaleString()}
              </p>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-4">
            Total page views in the last 30 days
          </p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex items-center text-sm text-gray-500">
          <RefreshCw size={16} className="mr-2" />
          Last updated on {formatDate(linkedinMetrics.lastUpdated)}
        </div>
      </div>
    </div>
  );
};

export default CompetitorMetrics;