export interface Competitor {
  id: string;
  name: string;
  website: string;
  industry: string;
  founded: string;
  description: string;
  employees: string;
  headquarters: string;
  lastUpdated: string;
  linkedinMetrics: LinkedinMetrics;
  products: Product[];
  customers: any[];
  partners: any[];
  fundingRounds: FundingRound[];
  totalFunding: number;
  events: Event[];
  created_at?: string;
  updated_at?: string;
  external_sources: ExternalSource[];
  dualityNotes?: string;
  manual_funding_rounds?: FundingRound[];
  focusedIndustries?: string[];
  otherIndustries?: string[];
  pets?: string[];
  strength?: string;
  weaknesses?: string;
  dualityAngle?: string;
}

export interface Event {
  id: string;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  location: string;
  type: 'conference' | 'webinar' | 'workshop' | 'other';
  url?: string;
}

export interface LinkedinMetrics {
  followers: number;
  followersGrowth: number;
  pageViews: number;
  lastUpdated: string;
}

export interface Product {
  id: string;
  name: string;
  description: string;
}

export interface FundingRound {
  id: string;
  type: string;
  amount: number;
  date: string;
  is_manual?: boolean;
}

export interface NewsItem {
  id: string;
  competitorId: string | null;
  title: string;
  content: string;
  source: string;
  date: string;
  url: string;
  news_date_str?: string;
  description?: string;
}

export interface ExternalSource {
  id: string;
  url: string;
  description: string;
}

export type TabType = 'overview' | 'news' | 'products' | 'events' | 'analysis';

export const INDUSTRY_OPTIONS = [
  'FSI',
  'Healthcare',
  'Government',
  'Telco',
  'Manufacturing',
  'Marketing',
  'Others'
] as const;

export const PET_OPTIONS = [
  'FHE',
  'TEE',
  'FL',
  'DP'
] as const;