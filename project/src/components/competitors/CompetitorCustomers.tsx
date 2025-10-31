import React from 'react';
import { Users } from 'lucide-react';
import { Competitor } from '../../types';

interface CompetitorCustomersProps {
  competitor: Competitor;
}

const CompetitorCustomers: React.FC<CompetitorCustomersProps> = ({ competitor }) => {
  const customersLength = competitor.customers?.length ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium text-gray-900">Customers</h2>
        <span className="text-sm text-gray-500">
          {customersLength} customer{customersLength !== 1 ? 's' : ''}
        </span>
      </div>

      {(!competitor.customers || customersLength === 0) ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <div className="p-3 bg-gray-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
            <Users size={24} className="text-gray-400" />
          </div>
          <p className="text-lg text-gray-600">No customers found</p>
          <p className="text-sm text-gray-500 mt-2">
            Customer case studies will appear here once they are added.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {competitor.customers.map((customer) => (
            <div
              key={customer.id}
              className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {customer.name}
                </h3>
                <p className="text-gray-600">
                  {customer.caseStudy}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CompetitorCustomers;