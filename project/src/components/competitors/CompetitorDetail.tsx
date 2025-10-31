import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Edit, ExternalLink, AlertTriangle } from 'lucide-react';
import { useCompetitors } from '../../context/CompetitorContext';
import { TabType } from '../../types';
import CompetitorOverview from './CompetitorOverview';
import CompetitorNews from './CompetitorNews';
import CompetitorProducts from './CompetitorProducts';
import CompetitorEvents from './CompetitorEvents';
import CompetitorAnalysis from './CompetitorAnalysis';
import CompetitorForm from './CompetitorForm';

interface DeleteConfirmationProps {
  competitor: Competitor;
  onConfirm: () => void;
  onCancel: () => void;
}

const DeleteConfirmation: React.FC<DeleteConfirmationProps> = ({ competitor, onConfirm, onCancel }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={onCancel}>
    <div className="bg-white rounded-lg shadow-xl w-full max-w-md" onClick={e => e.stopPropagation()}>
      <div className="p-6">
        <div className="flex items-center mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
            <AlertTriangle size={20} className="text-red-600" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 ml-3">Delete Competitor</h3>
        </div>
        
        <p className="text-gray-600 mb-4">
          Are you sure you want to delete <span className="font-medium text-gray-900">{competitor.name}</span>? 
          This action cannot be undone.
        </p>

        <div className="flex justify-end space-x-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  </div>
);

const CompetitorDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { competitors, selectCompetitor, deleteCompetitor } = useCompetitors();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [deletingCompetitor, setDeletingCompetitor] = useState<Competitor | null>(null);
  
  const competitor = competitors.find((c) => c.id === id);

  useEffect(() => {
    if (id) {
      selectCompetitor(id);
    }
    
    return () => {
      selectCompetitor(null);
    };
  }, [id, selectCompetitor]);

  const handleFormClose = () => {
    setIsEditModalOpen(false);
  };

  const handleDelete = (competitor: Competitor) => {
    setDeletingCompetitor(competitor);
  };

  const confirmDelete = async () => {
    if (deletingCompetitor) {
      await deleteCompetitor(deletingCompetitor.id);
      setDeletingCompetitor(null);
      navigate('/competitors');
    }
  };

  if (!competitor) {
    return (
      <div className="bg-white rounded-lg shadow-sm p-8 text-center">
        <p className="text-lg text-gray-600">Competitor not found</p>
        <button
          onClick={() => navigate('/competitors')}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700"
        >
          Back to Competitors
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="bg-white rounded-lg shadow-sm mb-6">
        <div className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6">
            <button
              onClick={() => navigate('/competitors')}
              className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4 sm:mb-0"
            >
              <ArrowLeft size={16} className="mr-1" />
              Back to Competitors
            </button>
            <div className="flex items-center space-x-3">
              <a
                href={`https://${competitor.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Visit Website <ExternalLink size={14} className="ml-1" />
              </a>
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700"
              >
                <Edit size={14} className="mr-1" />
                Edit
              </button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-t border-gray-200">
          <div className="flex border-b overflow-x-auto">
            <button
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'overview'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              onClick={() => setActiveTab('overview')}
            >
              Overview
            </button>
            <button
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'products'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              onClick={() => setActiveTab('products')}
            >
              Products
            </button>
            <button
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'events'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              onClick={() => setActiveTab('events')}
            >
              Events
            </button>
            <button
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'news'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              onClick={() => setActiveTab('news')}
            >
              News
            </button>
            <button
              className={`px-6 py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${
                activeTab === 'analysis'
                  ? 'border-emerald-600 text-emerald-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
              onClick={() => setActiveTab('analysis')}
            >
              Analysis
            </button>
          </div>
        </div>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'overview' && <CompetitorOverview competitor={competitor} />}
        {activeTab === 'products' && <CompetitorProducts competitor={competitor} />}
        {activeTab === 'events' && <CompetitorEvents competitor={competitor} />}
        {activeTab === 'news' && <CompetitorNews competitorId={competitor.id} />}
        {activeTab === 'analysis' && <CompetitorAnalysis competitor={competitor} />}
      </div>

      {/* Edit Modal */}
      {isEditModalOpen && (
        <CompetitorForm
          competitor={competitor}
          onClose={handleFormClose}
          title="Edit Competitor"
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingCompetitor && (
        <DeleteConfirmation
          competitor={deletingCompetitor}
          onConfirm={confirmDelete}
          onCancel={() => setDeletingCompetitor(null)}
        />
      )}
    </div>
  );
};

export default CompetitorDetail;