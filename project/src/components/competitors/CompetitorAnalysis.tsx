import React, { useState } from 'react';
import { Plus, ExternalLink, Trash2, X } from 'lucide-react';
import { Competitor, ExternalSource, INDUSTRY_OPTIONS, PET_OPTIONS } from '../../types';
import { useCompetitors } from '../../context/CompetitorContext';

interface CompetitorAnalysisProps {
  competitor: Competitor;
}

type AnalysisTab = 'details' | 'attachments';

const CompetitorAnalysis: React.FC<CompetitorAnalysisProps> = ({ competitor }) => {
  const [activeTab, setActiveTab] = useState<AnalysisTab>('details');
  const [newUrl, setNewUrl] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const { updateCompetitor } = useCompetitors();
  const [focusedIndustries, setFocusedIndustries] = useState<string[]>(competitor.focusedIndustries || []);
  const [otherIndustry, setOtherIndustry] = useState('');
  const [pets, setPets] = useState<string[]>(competitor.pets || []);
  const [strength, setStrength] = useState(competitor.strength || '');
  const [weaknesses, setWeaknesses] = useState(competitor.weaknesses || '');
  const [dualityAngle, setDualityAngle] = useState(competitor.dualityAngle || '');

  const handleAddSource = async () => {
    if (!newUrl || !newDescription) return;

    const newSource: ExternalSource = {
      id: `src-${Date.now()}`,
      url: newUrl,
      description: newDescription
    };

    const updatedCompetitor = {
      ...competitor,
      external_sources: [...(competitor.external_sources || []), newSource]
    };

    try {
      await updateCompetitor(updatedCompetitor);
      setNewUrl('');
      setNewDescription('');
    } catch (error) {
      console.error('Error adding external source:', error);
    }
  };

  const handleRemoveSource = async (sourceId: string) => {
    const updatedSources = (competitor.external_sources || []).filter(
      source => source.id !== sourceId
    );

    const updatedCompetitor = {
      ...competitor,
      external_sources: updatedSources
    };

    try {
      await updateCompetitor(updatedCompetitor);
    } catch (error) {
      console.error('Error removing external source:', error);
    }
  };

  const handleIndustryToggle = (industry: string) => {
    setFocusedIndustries(prev => {
      const newIndustries = prev.includes(industry)
        ? prev.filter(i => i !== industry)
        : [...prev, industry];

      handleSaveDetails({
        focusedIndustries: newIndustries,
        otherIndustries: industry === 'Others' && !prev.includes('Others') 
          ? [...(competitor.otherIndustries || []), otherIndustry]
          : competitor.otherIndustries
      });

      return newIndustries;
    });
  };

  const handlePetToggle = (pet: string) => {
    setPets(prev => {
      const newPets = prev.includes(pet)
        ? prev.filter(p => p !== pet)
        : [...prev, pet];

      handleSaveDetails({ pets: newPets });
      return newPets;
    });
  };

  const handleSaveDetails = async (updates: Partial<Competitor> = {}) => {
    const updatedCompetitor = {
      ...competitor,
      focusedIndustries,
      pets,
      strength,
      weaknesses,
      dualityAngle,
      ...updates
    };

    try {
      await updateCompetitor(updatedCompetitor);
    } catch (error) {
      console.error('Error saving details:', error);
    }
  };

  return (
    <div className="space-y-6">
      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex space-x-4">
          <button
            className={`py-2 px-4 border-b-2 font-medium text-sm ${
              activeTab === 'details'
                ? 'border-emerald-500 text-emerald-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
            onClick={() => setActiveTab('details')}
          >
            Details
          </button>
          <button
            className={`py-2 px-4 border-b-2 font-medium text-sm ${
              activeTab === 'attachments'
                ? 'border-emerald-500 text-emerald-600'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            }`}
            onClick={() => setActiveTab('attachments')}
          >
            Attachments
          </button>
        </div>
      </div>

      {/* Details Content */}
      {activeTab === 'details' && (
        <div className="bg-white p-6 rounded-lg shadow-sm space-y-6">
          {/* Focused Industries */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Focused Industries
            </label>
            <div className="flex flex-wrap gap-2">
              {INDUSTRY_OPTIONS.map((industry) => (
                <button
                  key={industry}
                  onClick={() => handleIndustryToggle(industry)}
                  className={`px-3 py-1 rounded-full text-sm font-medium ${
                    focusedIndustries.includes(industry)
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {industry}
                </button>
              ))}
            </div>
            {focusedIndustries.includes('Others') && (
              <input
                type="text"
                value={otherIndustry}
                onChange={(e) => setOtherIndustry(e.target.value)}
                placeholder="Specify other industry"
                className="mt-2 block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
              />
            )}
          </div>

          {/* PETs */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Privacy Enhancing Technologies (PETs)
            </label>
            <div className="flex flex-wrap gap-2">
              {PET_OPTIONS.map((pet) => (
                <button
                  key={pet}
                  onClick={() => handlePetToggle(pet)}
                  className={`px-3 py-1 rounded-full text-sm font-medium ${
                    pets.includes(pet)
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {pet}
                </button>
              ))}
            </div>
          </div>

          {/* Strength, Weaknesses, and Notes Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Column - Strength and Weaknesses */}
            <div className="space-y-4">
              {/* Strength */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Strength
                </label>
                <textarea
                  value={strength}
                  onChange={(e) => {
                    setStrength(e.target.value);
                    handleSaveDetails({ strength: e.target.value });
                  }}
                  rows={4}
                  className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                  placeholder="Enter competitor's strengths..."
                />
              </div>

              {/* Weaknesses */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Weaknesses
                </label>
                <textarea
                  value={weaknesses}
                  onChange={(e) => {
                    setWeaknesses(e.target.value);
                    handleSaveDetails({ weaknesses: e.target.value });
                  }}
                  rows={4}
                  className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                  placeholder="Enter competitor's weaknesses..."
                />
              </div>
            </div>

            {/* Right Column - Notes */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Notes
              </label>
              <textarea
                value={dualityAngle}
                onChange={(e) => {
                  setDualityAngle(e.target.value);
                  handleSaveDetails({ dualityAngle: e.target.value });
                }}
                rows={10}
                className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                placeholder="Enter analysis notes..."
              />
            </div>
          </div>
        </div>
      )}

      {/* Attachments Content */}
      {activeTab === 'attachments' && (
        <div className="space-y-6">
          {/* Add New Source Form */}
          <div className="bg-white p-6 rounded-lg shadow-sm space-y-4">
            <h3 className="text-lg font-medium text-gray-900">Add External Source</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Document description"
                className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
              />
              <input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="Document URL"
                className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
              />
            </div>
            <button
              onClick={handleAddSource}
              disabled={!newUrl || !newDescription}
              className="inline-flex items-center px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus size={16} className="mr-2" />
              Add Source
            </button>
          </div>

          {/* Sources List */}
          <div className="space-y-4">
            {(!competitor.external_sources || competitor.external_sources.length === 0) ? (
              <div className="bg-white p-8 rounded-lg shadow-sm text-center">
                <p className="text-gray-500">No external sources added yet.</p>
              </div>
            ) : (
              competitor.external_sources.map((source) => (
                <div
                  key={source.id}
                  className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm flex items-center justify-between"
                >
                  <div>
                    <h4 className="font-medium text-gray-900">{source.description}</h4>
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm text-emerald-600 hover:text-emerald-700 inline-flex items-center mt-1"
                    >
                      View Document <ExternalLink size={14} className="ml-1" />
                    </a>
                  </div>
                  <button
                    onClick={() => handleRemoveSource(source.id)}
                    className="text-gray-400 hover:text-red-600"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CompetitorAnalysis;