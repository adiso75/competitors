import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, ChevronDown, ChevronUp, Edit, Trash2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useCompetitors } from '../../context/CompetitorContext';
import { Competitor } from '../../types';
import { formatDate } from '../../utils/helpers';
import CompetitorForm from './CompetitorForm';

interface SortConfig {
  key: keyof Competitor;
  direction: 'asc' | 'desc';
}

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

const CompetitorList: React.FC = () => {
  const { competitors, isLoading, deleteCompetitor, refreshCompetitors } = useCompetitors();
  const [search, setSearch] = useState('');
  const [sortConfig, setSortConfig] = useState<SortConfig>({ key: 'name', direction: 'asc' });
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [editingCompetitor, setEditingCompetitor] = useState<Competitor | null>(null);
  const [deletingCompetitor, setDeletingCompetitor] = useState<Competitor | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const navigate = useNavigate();

  // Filtering
  const filteredCompetitors = competitors.filter(
    (competitor) =>
      competitor.name.toLowerCase().includes(search.toLowerCase()) ||
      competitor.industry.toLowerCase().includes(search.toLowerCase()) ||
      competitor.description?.toLowerCase().includes(search.toLowerCase())
  );

  // Sorting
  const sortedCompetitors = [...filteredCompetitors].sort((a, b) => {
    if (sortConfig.key === 'updated_at') {
      const dateA = new Date(a.updated_at || '').getTime();
      const dateB = new Date(b.updated_at || '').getTime();
      return sortConfig.direction === 'asc' ? dateA - dateB : dateB - dateA;
    }
    
    if (a[sortConfig.key] < b[sortConfig.key]) {
      return sortConfig.direction === 'asc' ? -1 : 1;
    }
    if (a[sortConfig.key] > b[sortConfig.key]) {
      return sortConfig.direction === 'asc' ? 1 : -1;
    }
    return 0;
  });

  const handleSort = (key: keyof Competitor) => {
    setSortConfig((prev) => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc',
    }));
  };

  const renderSortIcon = (key: keyof Competitor) => {
    if (sortConfig.key !== key) return null;
    return sortConfig.direction === 'asc' ? (
      <ChevronUp size={16} className="ml-1" />
    ) : (
      <ChevronDown size={16} className="ml-1" />
    );
  };

  const handleViewCompetitor = (id: string) => {
    navigate(`/competitor/${id}`);
  };

  const handleEdit = (competitor: Competitor) => {
    setEditingCompetitor(competitor);
  };

  const handleDelete = (competitor: Competitor) => {
    setDeletingCompetitor(competitor);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await refreshCompetitors();
    } finally {
      setIsRefreshing(false);
    }
  };

  const confirmDelete = async () => {
    if (deletingCompetitor) {
      await deleteCompetitor(deletingCompetitor.id);
      setDeletingCompetitor(null);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-sm">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border-b">
        <div className="relative mb-4 sm:mb-0 flex-1 max-w-md">
          <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
            <Search size={18} className="text-gray-400" />
          </div>
          <input
            type="text"
            className="bg-gray-50 border border-gray-300 text-gray-900 text-sm rounded-lg block w-full pl-10 p-2.5 focus:ring-emerald-500 focus:border-emerald-500"
            placeholder="Search competitors..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex space-x-2">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="px-3 py-2.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:ring-4 focus:ring-gray-300 flex items-center disabled:opacity-50 disabled:cursor-not-allowed"
            title="Refresh competitors"
          >
            <RefreshCw size={16} className={`${isRefreshing ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setIsAddFormOpen(true)}
            className="px-4 py-2.5 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 focus:ring-4 focus:ring-emerald-300 flex items-center"
          >
            <Plus size={16} className="mr-2" />
            Add Competitor
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left text-gray-500">
          <thead className="text-xs text-gray-700 uppercase bg-gray-50">
            <tr>
              <th
                scope="col"
                className="px-6 py-3 cursor-pointer"
                onClick={() => handleSort('name')}
              >
                <div className="flex items-center">
                  Name {renderSortIcon('name')}
                </div>
              </th>
              <th
                scope="col"
                className="px-6 py-3 cursor-pointer"
                onClick={() => handleSort('industry')}
              >
                <div className="flex items-center">
                  Industry {renderSortIcon('industry')}
                </div>
              </th>
              <th
                scope="col"
                className="px-6 py-3 cursor-pointer"
                onClick={() => handleSort('founded')}
              >
                <div className="flex items-center">
                  Founded {renderSortIcon('founded')}
                </div>
              </th>
              <th scope="col" className="px-6 py-3 hidden md:table-cell">
                Website
              </th>
              <th
                scope="col"
                className="px-6 py-3 hidden lg:table-cell cursor-pointer"
                onClick={() => handleSort('updated_at')}
              >
                <div className="flex items-center">
                  Last Updated {renderSortIcon('updated_at')}
                </div>
              </th>
              <th scope="col" className="px-6 py-3">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedCompetitors.length === 0 ? (
              <tr className="bg-white border-b">
                <td colSpan={6} className="px-6 py-12 text-center text-gray-500">
                  {search ? 'No competitors found matching your search.' : 'No competitors yet. Add your first one!'}
                </td>
              </tr>
            ) : (
              sortedCompetitors.map((competitor) => (
                <tr
                  key={competitor.id}
                  className="bg-white border-b hover:bg-gray-50 transition-colors"
                >
                  <td
                    className="px-6 py-4 font-medium text-gray-900 cursor-pointer"
                    onClick={() => handleViewCompetitor(competitor.id)}
                  >
                    {competitor.name}
                  </td>
                  <td className="px-6 py-4">{competitor.industry}</td>
                  <td className="px-6 py-4">{competitor.founded || 'N/A'}</td>
                  <td className="px-6 py-4 hidden md:table-cell">
                    <a
                      href={`https://${competitor.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-blue-600 hover:underline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {competitor.website}
                    </a>
                  </td>
                  <td className="px-6 py-4 hidden lg:table-cell">
                    {formatDate(competitor.updated_at)}
                  </td>
                  <td className="px-6 py-4 text-right space-x-2 whitespace-nowrap">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit(competitor);
                      }}
                      className="font-medium text-blue-600 hover:text-blue-900 inline-flex items-center"
                    >
                      <Edit size={16} className="mr-1" />
                      <span className="hidden sm:inline">Edit</span>
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(competitor);
                      }}
                      className="font-medium text-red-600 hover:text-red-900 inline-flex items-center"
                    >
                      <Trash2 size={16} className="mr-1" />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Competitor Modal */}
      {isAddFormOpen && (
        <CompetitorForm
          onClose={() => setIsAddFormOpen(false)}
          title="Add New Competitor"
        />
      )}

      {/* Edit Competitor Modal */}
      {editingCompetitor && (
        <CompetitorForm
          competitor={editingCompetitor}
          onClose={() => setEditingCompetitor(null)}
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

export default CompetitorList;