import React, { createContext, useContext, useState, useEffect } from 'react';
import { Competitor } from '../types';
import { supabase } from '../lib/supabase';

interface CompetitorContextType {
  competitors: Competitor[];
  selectedCompetitor: Competitor | null;
  isLoading: boolean;
  error: string | null;
  addCompetitor: (competitor: Omit<Competitor, 'id'>) => Promise<void>;
  updateCompetitor: (competitor: Competitor) => Promise<void>;
  deleteCompetitor: (id: string) => Promise<void>;
  selectCompetitor: (id: string | null) => void;
  refreshCompetitors: () => Promise<void>;
}

const CompetitorContext = createContext<CompetitorContextType | undefined>(undefined);

export const CompetitorProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [competitors, setCompetitors] = useState<Competitor[]>([]);
  const [selectedCompetitor, setSelectedCompetitor] = useState<Competitor | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const refreshCompetitors = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('competitors')
        .select('*')
        .order('name', { ascending: true });

      if (fetchError) {
        throw fetchError;
      }

      const mappedCompetitors = (data || []).map(competitor => ({
        ...competitor,
        fundingRounds: competitor.manual_funding_rounds?.length > 0 
          ? competitor.manual_funding_rounds 
          : competitor.funding_rounds || [],
        totalFunding: competitor.total_funding || 0,
        linkedinMetrics: competitor.linkedin_metrics,
        lastUpdated: competitor.last_updated,
        dualityNotes: competitor.duality_notes,
        focusedIndustries: competitor.focused_industries || [],
        otherIndustries: competitor.other_industries || [],
        pets: competitor.pets || [],
        strength: competitor.strength,
        weaknesses: competitor.weaknesses,
        dualityAngle: competitor.duality_angle
      }));

      setCompetitors(mappedCompetitors);
    } catch (err) {
      console.error('Error fetching competitors:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch competitors');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshCompetitors();
  }, []);

  const addCompetitor = async (competitor: Omit<Competitor, 'id'>) => {
    try {
      setError(null);
      
      const { data, error: insertError } = await supabase
        .from('competitors')
        .insert([{
          name: competitor.name,
          website: competitor.website,
          industry: competitor.industry,
          founded: competitor.founded,
          description: competitor.description,
          employees: competitor.employees,
          headquarters: competitor.headquarters,
          last_updated: new Date().toISOString(),
          linkedin_metrics: competitor.linkedinMetrics,
          products: competitor.products,
          funding_rounds: competitor.fundingRounds,
          total_funding: competitor.totalFunding,
          manual_funding_rounds: competitor.fundingRounds.filter(round => round.is_manual),
          events: competitor.events,
          external_sources: competitor.external_sources || [],
          duality_notes: competitor.dualityNotes,
          focused_industries: competitor.focusedIndustries || [],
          other_industries: competitor.otherIndustries || [],
          pets: competitor.pets || [],
          strength: competitor.strength,
          weaknesses: competitor.weaknesses,
          duality_angle: competitor.dualityAngle
        }])
        .select()
        .single();

      if (insertError) {
        throw insertError;
      }

      if (data) {
        const mappedCompetitor = {
          ...data,
          fundingRounds: data.manual_funding_rounds?.length > 0 
            ? data.manual_funding_rounds 
            : data.funding_rounds || [],
          totalFunding: data.total_funding || 0,
          linkedinMetrics: data.linkedin_metrics,
          lastUpdated: data.last_updated,
          dualityNotes: data.duality_notes,
          focusedIndustries: data.focused_industries || [],
          otherIndustries: data.other_industries || [],
          pets: data.pets || [],
          strength: data.strength,
          weaknesses: data.weaknesses,
          dualityAngle: data.duality_angle
        };
        setCompetitors(prev => [...prev, mappedCompetitor]);
      }
    } catch (err) {
      console.error('Error adding competitor:', err);
      throw new Error(err instanceof Error ? err.message : 'Failed to add competitor');
    }
  };

  const updateCompetitor = async (competitor: Competitor) => {
    try {
      setError(null);
      
      const { error: updateError } = await supabase
        .from('competitors')
        .update({
          name: competitor.name,
          website: competitor.website,
          industry: competitor.industry,
          founded: competitor.founded,
          description: competitor.description,
          employees: competitor.employees,
          headquarters: competitor.headquarters,
          last_updated: new Date().toISOString(),
          linkedin_metrics: competitor.linkedinMetrics,
          products: competitor.products,
          funding_rounds: competitor.fundingRounds,
          total_funding: competitor.totalFunding,
          manual_funding_rounds: competitor.fundingRounds.filter(round => round.is_manual),
          events: competitor.events,
          external_sources: competitor.external_sources || [],
          duality_notes: competitor.dualityNotes,
          focused_industries: competitor.focusedIndustries || [],
          other_industries: competitor.otherIndustries || [],
          pets: competitor.pets || [],
          strength: competitor.strength,
          weaknesses: competitor.weaknesses,
          duality_angle: competitor.dualityAngle
        })
        .eq('id', competitor.id);

      if (updateError) {
        throw updateError;
      }

      setCompetitors(prev =>
        prev.map(c => (c.id === competitor.id ? {
          ...competitor,
          fundingRounds: competitor.fundingRounds,
          totalFunding: competitor.totalFunding
        } : c))
      );
    } catch (err) {
      console.error('Error updating competitor:', err);
      throw new Error(err instanceof Error ? err.message : 'Failed to update competitor');
    }
  };

  const deleteCompetitor = async (id: string) => {
    try {
      setError(null);
      
      // First, get the competitor to find their name
      const competitor = competitors.find(c => c.id === id);
      if (!competitor) {
        throw new Error('Competitor not found');
      }

      // Delete all news items for this competitor
      const { error: newsDeleteError } = await supabase
        .from('news')
        .delete()
        .eq('company_name', competitor.name);

      if (newsDeleteError) {
        console.error('Error deleting news:', newsDeleteError);
        // Don't throw here - we still want to delete the competitor even if news deletion fails
      }

      // Then delete the competitor
      const { error: deleteError } = await supabase
        .from('competitors')
        .delete()
        .eq('id', id);

      if (deleteError) {
        throw deleteError;
      }

      setCompetitors(prev => prev.filter(c => c.id !== id));
      if (selectedCompetitor?.id === id) {
        setSelectedCompetitor(null);
      }
    } catch (err) {
      console.error('Error deleting competitor:', err);
      throw new Error(err instanceof Error ? err.message : 'Failed to delete competitor');
    }
  };

  const selectCompetitor = (id: string | null) => {
    if (!id) {
      setSelectedCompetitor(null);
      return;
    }
    
    const competitor = competitors.find((c) => c.id === id) || null;
    setSelectedCompetitor(competitor);
  };

  return (
    <CompetitorContext.Provider
      value={{
        competitors,
        selectedCompetitor,
        isLoading,
        error,
        addCompetitor,
        updateCompetitor,
        deleteCompetitor,
        selectCompetitor,
        refreshCompetitors,
      }}
    >
      {children}
    </CompetitorContext.Provider>
  );
};

export const useCompetitors = () => {
  const context = useContext(CompetitorContext);
  if (context === undefined) {
    throw new Error('useCompetitors must be used within a CompetitorProvider');
  }
  return context;
};