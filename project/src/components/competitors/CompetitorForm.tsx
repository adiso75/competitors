import React, { useState } from 'react';
import { Plus, ExternalLink, Trash2, Loader2, AlertCircle } from 'lucide-react';
import { useCompetitors } from '../../context/CompetitorContext';
import { Competitor, Product, FundingRound } from '../../types';

interface CompetitorFormProps {
  competitor?: Competitor;
  onClose: () => void;
  title: string;
}

const emptyCompetitor: Omit<Competitor, 'id'> = {
  website: '',
  name: '',
  industry: '',
  founded: '',
  description: '',
  employees: '',
  headquarters: '',
  products: [],
  fundingRounds: [],
  totalFunding: 0,
  events: [],
  external_sources: [],
  duality_notes: '',
  manual_funding_rounds: []
};

const CompetitorForm: React.FC<CompetitorFormProps> = ({
  competitor,
  onClose,
  title,
}) => {
  const isEditing = !!competitor;
  const { addCompetitor, updateCompetitor } = useCompetitors();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Omit<Competitor, 'id'> | Competitor>(() => {
    if (competitor) {
      const fundingRounds = competitor.manual_funding_rounds?.length > 0
        ? competitor.manual_funding_rounds
        : competitor.fundingRounds || [];

      return {
        ...competitor,
        fundingRounds: fundingRounds.map(round => ({
          ...round,
          amount: Number(round.amount),
          is_manual: true
        })),
        manual_funding_rounds: fundingRounds.map(round => ({
          ...round,
          is_manual: true
        }))
      };
    }
    return { ...emptyCompetitor };
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const validateStep1 = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.website.trim()) {
      newErrors.website = 'Website is required';
    } else {
      const websiteValue = formData.website.trim();
      const domainRegex = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-./?%&=]*)?$/;
      if (!domainRegex.test(websiteValue)) {
        newErrors.website = 'Please enter a valid website URL';
      }
    }

    if (!formData.name.trim()) {
      newErrors.name = 'Company name is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const validateStep2 = () => {
    const newErrors: Record<string, string> = {};
    
    if (!formData.industry.trim()) {
      newErrors.industry = 'Industry is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = async () => {
    if (!validateStep1()) return;

    if (isEditing) {
      // In edit mode, just move to step 2 while preserving current data
      setStep(2);
      return;
    }
    
    setIsLoading(true);
    setFetchError(null);

    try {
      // Use the website as entered by the user
      const websiteForApi = formData.website.replace(/^https?:\/\//, '');
      
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/company-info`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ website: websiteForApi }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch company information');
      }

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }

      setFormData(prev => ({
        ...prev,
        description: data.description !== 'N/A' ? data.description : prev.description,
        founded: data.founded !== 'N/A' ? data.founded : prev.founded,
        employees: data.employees !== 'N/A' ? data.employees : prev.employees,
        headquarters: data.headquarters !== 'N/A' ? data.headquarters : prev.headquarters,
        industry: data.industry !== 'N/A' ? data.industry : prev.industry,
        products: data.products?.length > 0 ? data.products.map((product: any, index: number) => ({
          id: `temp-${index}`,
          name: product.name,
          description: product.description,
        })) : prev.products,
        fundingRounds: Array.isArray(data.fundingRounds) ? data.fundingRounds.map((round: any) => ({
          id: round.id || `round-${Date.now()}-${Math.random()}`,
          type: round.type,
          amount: Number(round.amount),
          date: round.date,
          is_manual: false
        })) : prev.fundingRounds,
        totalFunding: typeof data.totalFunding === 'number' ? data.totalFunding : prev.totalFunding
      }));

      setStep(2);
    } catch (error) {
      console.error('Error fetching company info:', error);
      setFetchError('Unable to fetch company information. Please try again or enter details manually.');
      // Still move to step 2 even if fetch fails
      setStep(2);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddProduct = () => {
    setFormData(prev => ({
      ...prev,
      products: [
        ...prev.products,
        {
          id: `new-${Date.now()}`,
          name: '',
          description: ''
        }
      ]
    }));
  };

  const handleProductChange = (index: number, field: keyof Product, value: string) => {
    setFormData(prev => ({
      ...prev,
      products: prev.products.map((product, i) => 
        i === index ? { ...product, [field]: value } : product
      )
    }));
  };

  const handleRemoveProduct = (index: number) => {
    setFormData(prev => ({
      ...prev,
      products: prev.products.filter((_, i) => i !== index)
    }));
  };

  const handleAddFundingRound = () => {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const year = today.getFullYear();
    
    setFormData(prev => ({
      ...prev,
      fundingRounds: [
        ...prev.fundingRounds,
        {
          id: `manual-${Date.now()}-${Math.random()}`,
          type: '',
          amount: 0,
          date: `${year}-${month}`,
          is_manual: true
        }
      ]
    }));
  };

  const handleFundingRoundChange = (index: number, field: keyof FundingRound, value: string | number) => {
    setFormData(prev => {
      const newFundingRounds = prev.fundingRounds.map((round, i) => 
        i === index ? { 
          ...round, 
          [field]: field === 'amount' ? Number(value) : value,
          is_manual: true 
        } : round
      );

      const newTotalFunding = newFundingRounds.reduce((sum, round) => sum + round.amount, 0);

      return {
        ...prev,
        fundingRounds: newFundingRounds,
        totalFunding: newTotalFunding,
        manual_funding_rounds: newFundingRounds
      };
    });
  };

  const handleRemoveFundingRound = (index: number) => {
    setFormData(prev => {
      const newFundingRounds = prev.fundingRounds.filter((_, i) => i !== index);
      const newTotalFunding = newFundingRounds.reduce((sum, round) => sum + round.amount, 0);

      return {
        ...prev,
        fundingRounds: newFundingRounds,
        totalFunding: newTotalFunding,
        manual_funding_rounds: newFundingRounds
      };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateStep2()) {
      return;
    }
    
    try {
      setIsLoading(true);
      
      const cleanFormData = {
        ...formData,
        website: formData.website,
        lastUpdated: new Date().toISOString(),
        funding_rounds: formData.fundingRounds,
        manual_funding_rounds: formData.fundingRounds.map(round => ({
          ...round,
          is_manual: true
        })),
        total_funding: formData.totalFunding
      };

      if (isEditing && 'id' in cleanFormData) {
        await updateCompetitor(cleanFormData as Competitor);
      } else {
        await addCompetitor(cleanFormData);
      }
      onClose();
    } catch (error) {
      console.error('Error saving competitor:', error);
      setFetchError('Failed to save competitor. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50" onClick={onClose}>
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-semibold text-gray-800">
            {title} - Step {step} of 2
          </h2>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-gray-100 transition-colors"
          >
            <Plus size={20} className="text-gray-500 transform rotate-45" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {fetchError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start">
              <AlertCircle size={20} className="text-red-600 mr-2 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-600">{fetchError}</p>
            </div>
          )}

          {step === 1 ? (
            <div className="space-y-6">
              <div className="col-span-1 relative">
                <label htmlFor="website" className="block text-sm font-medium text-gray-700 mb-1">
                  Website*
                </label>
                <div className="relative">
                  <input
                    type="text"
                    id="website"
                    name="website"
                    value={formData.website}
                    onChange={handleChange}
                    placeholder="example.com or https://example.com"
                    className={`block w-full rounded-md border ${
                      errors.website ? 'border-red-500' : 'border-gray-300'
                    } shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500`}
                  />
                </div>
                {errors.website && <p className="mt-1 text-sm text-red-600">{errors.website}</p>}
              </div>

              <div className="col-span-1">
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                  Company Name*
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  className={`block w-full rounded-md border ${
                    errors.name ? 'border-red-500' : 'border-gray-300'
                  } shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500`}
                />
                {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={isLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={16} className="mr-2 animate-spin" />
                      Loading...
                    </>
                  ) : (
                    'Next'
                  )}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="col-span-1">
                <label htmlFor="industry" className="block text-sm font-medium text-gray-700 mb-1">
                  Industry*
                </label>
                <input
                  type="text"
                  id="industry"
                  name="industry"
                  value={formData.industry}
                  onChange={handleChange}
                  className={`block w-full rounded-md border ${
                    errors.industry ? 'border-red-500' : 'border-gray-300'
                  } shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500`}
                />
                {errors.industry && <p className="mt-1 text-sm text-red-600">{errors.industry}</p>}
              </div>

              <div className="col-span-1">
                <label htmlFor="founded" className="block text-sm font-medium text-gray-700 mb-1">
                  Founded
                </label>
                <input
                  type="text"
                  id="founded"
                  name="founded"
                  value={formData.founded}
                  onChange={handleChange}
                  placeholder="e.g., 2010"
                  className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                />
              </div>

              <div className="col-span-1">
                <label htmlFor="employees" className="block text-sm font-medium text-gray-700 mb-1">
                  Employees
                </label>
                <input
                  type="text"
                  id="employees"
                  name="employees"
                  value={formData.employees}
                  onChange={handleChange}
                  placeholder="e.g., 100-500"
                  className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                />
              </div>

              <div className="col-span-1">
                <label htmlFor="headquarters" className="block text-sm font-medium text-gray-700 mb-1">
                  Headquarters
                </label>
                <input
                  type="text"
                  id="headquarters"
                  name="headquarters"
                  value={formData.headquarters}
                  onChange={handleChange}
                  placeholder="e.g., San Francisco, CA"
                  className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                />
              </div>

              <div className="col-span-2">
                <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={4}
                  value={formData.description}
                  onChange={handleChange}
                  className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                />
              </div>

              {/* Products Section */}
              <div className="col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <label className="block text-sm font-medium text-gray-700">Products</label>
                  <button
                    type="button"
                    onClick={handleAddProduct}
                    className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-emerald-600 bg-emerald-50 rounded-lg hover:bg-emerald-100"
                  >
                    <Plus size={16} className="mr-1" />
                    Add Product
                  </button>
                </div>
                
                <div className="space-y-4">
                  {formData.products.map((product, index) => (
                    <div key={product.id} className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-gray-700">Product {index + 1}</h4>
                        <button
                          type="button"
                          onClick={() => handleRemoveProduct(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={product.name}
                          onChange={(e) => handleProductChange(index, 'name', e.target.value)}
                          placeholder="Product name"
                          className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                        />
                        <textarea
                          value={product.description}
                          onChange={(e) => handleProductChange(index, 'description', e.target.value)}
                          placeholder="Product description"
                          rows={2}
                          className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Funding Rounds Section */}
              <div className="col-span-2">
                <div className="flex items-center justify-between mb-4">
                  <label className="block text-sm font-medium text-gray-700">Funding Rounds</label>
                  <button
                    type="button"
                    onClick={handleAddFundingRound}
                    className="inline-flex items-center px-3 py-1.5 text-sm font-medium text-emerald-600 bg-emerald-50 rounded-lg hover:bg-emerald-100"
                  >
                    <Plus size={16} className="mr-1" />
                    Add Funding Round
                  </button>
                </div>
                
                <div className="space-y-4">
                  {formData.fundingRounds.map((round, index) => (
                    <div key={round.id} className="bg-gray-50 p-4 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="text-sm font-medium text-gray-700">Round {index + 1}</h4>
                        <button
                          type="button"
                          onClick={() => handleRemoveFundingRound(index)}
                          className="text-red-600 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                          <input
                            type="text"
                            value={round.type}
                            onChange={(e) => handleFundingRoundChange(index, 'type', e.target.value)}
                            placeholder="Round type (e.g., Seed, Series A)"
                            className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                          />
                        </div>
                        <div>
                          <input
                            type="number"
                            value={round.amount}
                            onChange={(e) => handleFundingRoundChange(index, 'amount', e.target.value)}
                            placeholder="Amount in USD"
                            className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                          />
                        </div>
                        <div>
                          <input
                            type="month"
                            value={round.date.substring(0, 7)}
                            onChange={(e) => handleFundingRoundChange(index, 'date', e.target.value)}
                            className="block w-full rounded-md border border-gray-300 shadow-sm p-2.5 focus:border-emerald-500 focus:ring-emerald-500"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {formData.fundingRounds.length > 0 && (
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-700">
                      Total Funding: ${formData.totalFunding.toLocaleString()}
                    </p>
                  </div>
                )}
              </div>

              <div className="col-span-2 flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center"
                >
                  {isLoading ? (
                    <>
                      <Loader2 size={16} className="mr-2 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    isEditing ? 'Update' : 'Add'
                  )}
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
};

export default CompetitorForm;