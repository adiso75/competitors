import React from 'react';
import { Package, ExternalLink } from 'lucide-react';
import { Competitor } from '../../types';

interface CompetitorProductsProps {
  competitor: Competitor;
}

const CompetitorProducts: React.FC<CompetitorProductsProps> = ({ competitor }) => {
  const productsLength = competitor.products?.length ?? 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium text-gray-900">Products</h2>
          <p className="text-sm text-gray-500 mt-1">
            {productsLength} product{productsLength !== 1 ? 's' : ''} from {competitor.name}
          </p>
        </div>
        <a
          href={`https://${competitor.website}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Visit Website <ExternalLink size={14} className="ml-1" />
        </a>
      </div>

      {/* Products Grid */}
      {(!competitor.products || productsLength === 0) ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <div className="p-3 bg-gray-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
            <Package size={24} className="text-gray-400" />
          </div>
          <p className="text-lg text-gray-600">No products found</p>
          <p className="text-sm text-gray-500 mt-2">
            Products will appear here once they are added to {competitor.name}.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {competitor.products.map((product) => (
            <div
              key={product.id}
              className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="p-6">
                <div className="flex items-start">
                  <div className="p-2 bg-emerald-100 rounded-lg">
                    <Package size={20} className="text-emerald-600" />
                  </div>
                  <div className="ml-4">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {product.name}
                    </h3>
                    <p className="mt-2 text-gray-600 leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CompetitorProducts;