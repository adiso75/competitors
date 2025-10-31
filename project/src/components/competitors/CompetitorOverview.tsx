import React from 'react';
import { Link2, Building, Users, Calendar, MapPin, Clock, Coins } from 'lucide-react';
import { Competitor } from '../../types';
import { formatDate } from '../../utils/helpers';

interface CompetitorOverviewProps {
  competitor: Competitor;
}

interface InfoItemProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  className?: string;
}

const InfoItem: React.FC<InfoItemProps> = ({ icon, label, value, className = '' }) => {
  return (
    <div className={`bg-white p-4 rounded-lg border border-gray-200 shadow-sm ${className}`}>
      <div className="flex items-start">
        <div className="p-2 bg-gray-100 rounded-lg">
          {icon}
        </div>
        <div className="ml-4">
          <p className="text-sm text-gray-500">{label}</p>
          <p className="text-base font-medium text-gray-900 mt-1">{value || 'N/A'}</p>
        </div>
      </div>
    </div>
  );
};

const formatCurrency = (amount: number | null | undefined): string => {
  if (amount === null || amount === undefined || amount === 0) return 'No funding data';
  
  if (amount >= 1000000000) {
    return `$${(amount / 1000000000).toFixed(1)}B`;
  }
  return `$${(amount / 1000000).toFixed(1)}M`;
};

const getFundingInfo = (competitor: Competitor): string => {
  const totalFunding = competitor.total_funding || competitor.totalFunding;
  const fundingRounds = competitor.funding_rounds || competitor.fundingRounds;

  if (!fundingRounds || fundingRounds.length === 0) {
    return formatCurrency(totalFunding);
  }

  const roundsText = `${fundingRounds.length} round${fundingRounds.length === 1 ? '' : 's'}`;
  const amountText = formatCurrency(totalFunding);
  
  return `${amountText} (${roundsText})`;
};

const formatMonthYear = (dateString: string): string => {
  if (!dateString) return 'N/A';
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return 'N/A';
  }
  
  return new Intl.DateTimeFormat('en-US', { year: 'numeric', month: 'long' }).format(date);
};

const CompetitorOverview: React.FC<CompetitorOverviewProps> = ({ competitor }) => {
  // Format headquarters string based on the data type
  const formatHeadquarters = (headquarters: any): string => {
    if (!headquarters) return 'N/A';
    if (typeof headquarters === 'string') return headquarters;
    if (typeof headquarters === 'object' && headquarters.city && headquarters.country) {
      return `${headquarters.city}, ${headquarters.country}`;
    }
    return 'N/A';
  };

  const fundingRounds = competitor.funding_rounds || competitor.fundingRounds || [];

  return (
    <div className="space-y-6">
      {/* Description */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <h2 className="text-lg font-medium text-gray-900 mb-4">Description</h2>
        <p className="text-gray-700 whitespace-pre-line">
          {competitor.description || 'No description available.'}
        </p>
      </div>

      {/* Key Information */}
      <div>
        <h2 className="text-lg font-medium text-gray-900 mb-4">Key Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <InfoItem
            icon={<Link2 size={20} className="text-gray-600" />}
            label="Website"
            value={competitor.website}
          />
          <InfoItem
            icon={<Building size={20} className="text-gray-600" />}
            label="Industry"
            value={competitor.industry}
          />
          <InfoItem
            icon={<Calendar size={20} className="text-gray-600" />}
            label="Founded"
            value={competitor.founded}
          />
          <InfoItem
            icon={<Users size={20} className="text-gray-600" />}
            label="Employees"
            value={competitor.employees}
          />
          <InfoItem
            icon={<MapPin size={20} className="text-gray-600" />}
            label="Headquarters"
            value={formatHeadquarters(competitor.headquarters)}
          />
          <InfoItem
            icon={<Coins size={20} className="text-gray-600" />}
            label="Total Funding"
            value={getFundingInfo(competitor)}
          />
        </div>
      </div>

      {/* Funding Rounds */}
      {fundingRounds.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow-sm">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Funding History</h2>
          <div className="space-y-4">
            {fundingRounds
              .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
              .map((round, index) => (
                <div
                  key={round.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-gray-50 rounded-lg"
                >
                  <div className="mb-2 sm:mb-0">
                    <h3 className="text-base font-medium text-gray-900">{round.type}</h3>
                    <p className="text-sm text-gray-500">{formatMonthYear(round.date)}</p>
                  </div>
                  <div className="text-lg font-semibold text-emerald-600">
                    {formatCurrency(round.amount)}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Last Updated */}
      <div className="bg-white p-6 rounded-lg shadow-sm">
        <div className="flex items-center text-sm text-gray-500">
          <Clock size={16} className="mr-2" />
          Last updated on {formatDate(competitor.lastUpdated)}
        </div>
      </div>
    </div>
  );
};

export default CompetitorOverview;