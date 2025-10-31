import React from 'react';
import { Handshake } from 'lucide-react';
import { Competitor } from '../../types';

interface CompetitorPartnersProps {
  competitor: Competitor;
}

const CompetitorPartners: React.FC<CompetitorPartnersProps> = ({ competitor }) => {
  const partnersLength = competitor.partners?.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium text-gray-900">Partners</h2>
        <span className="text-sm text-gray-500">
          {partnersLength} partner{partnersLength !== 1 ? 's' : ''}
        </span>
      </div>

      {(!competitor.partners || partnersLength === 0) ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <div className="p-3 bg-gray-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
            <Handshake size={24} className="text-gray-400" />
          </div>
          <p className="text-lg text-gray-600">No partners found</p>
          <p className="text-sm text-gray-500 mt-2">
            Partnership information will appear here once added.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {competitor.partners.map((partner) => (
            <div
              key={partner.id}
              className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {partner.name}
                </h3>
                <p className="text-gray-600">
                  {partner.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CompetitorPartners;