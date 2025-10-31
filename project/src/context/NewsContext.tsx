import React, { createContext, useContext, useState, useEffect } from 'react';
import { NewsItem } from '../types';
import { supabase } from '../lib/supabase';
import { useCompetitors } from './CompetitorContext';

interface NewsContextType {
  news: NewsItem[];
  isLoading: boolean;
  error: string | null;
  getNewsForCompetitor: (competitorId: string | null) => NewsItem[];
  getLatestNews: (limit?: number) => NewsItem[];
  addNews: (newsItem: Omit<NewsItem, 'id'>) => Promise<void>;
  refreshNews: () => Promise<void>;
}

const NewsContext = createContext<NewsContextType | undefined>(undefined);

export const useNews = (): NewsContextType => {
  const context = useContext(NewsContext);
  if (context === undefined) {
    throw new Error('useNews must be used within a NewsProvider');
  }
  return context;
};

export const NewsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { competitors } = useCompetitors();

  const sortNews = (items: NewsItem[]): NewsItem[] => {
    return items.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const fetchNewsWithRetry = async (retries = 3, delay = 1000): Promise<NewsItem[]> => {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const { data, error: fetchError } = await supabase
          .from('news')
          .select('*')
          .eq('deleted', false);

        if (fetchError) throw fetchError;
        if (!data) throw new Error('No data received from Supabase');
        
        return data;
      } catch (err) {
        if (attempt === retries) throw err;
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, delay * attempt));
      }
    }
    throw new Error('Failed to fetch news after multiple attempts');
  };

  const refreshNews = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const data = await fetchNewsWithRetry();
      setNews(sortNews(data));
    } catch (err) {
      console.error('Error refreshing news:', err);
      setError(
        err instanceof Error 
          ? `Failed to fetch news: ${err.message}` 
          : 'Failed to fetch news. Please check your connection and try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Initial fetch of news
  useEffect(() => {
    refreshNews();
  }, []);

  const getNewsForCompetitor = (competitorId: string | null) => {
    if (!competitorId) {
      return sortNews(news);
    }
    
    const competitor = competitors.find(c => c.id === competitorId);
    if (!competitor) return [];

    return sortNews(
      news.filter((item) => item.company_name?.toLowerCase() === competitor.name.toLowerCase())
    );
  };

  const getLatestNews = (limit = 5) => {
    return sortNews(news).slice(0, limit);
  };

  const addNews = async (newsItem: Omit<NewsItem, 'id'>) => {
    try {
      const { data, error: insertError } = await supabase
        .from('news')
        .insert([{ ...newsItem, deleted: false }])
        .select()
        .single();

      if (insertError) throw insertError;

      if (data) {
        setNews(prev => sortNews([...prev, data]));
      }
    } catch (err) {
      console.error('Error adding news:', err);
      throw new Error(
        err instanceof Error 
          ? `Failed to add news: ${err.message}`
          : 'Failed to add news. Please try again.'
      );
    }
  };

  return (
    <NewsContext.Provider
      value={{
        news,
        isLoading,
        error,
        getNewsForCompetitor,
        getLatestNews,
        addNews,
        refreshNews,
      }}
    >
      {children}
    </NewsContext.Provider>
  );
};