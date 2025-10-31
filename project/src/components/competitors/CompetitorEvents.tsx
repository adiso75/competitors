import React, { useState } from 'react';
import { Calendar, MapPin, ExternalLink, Clock, Loader2 } from 'lucide-react';
import { Competitor, Event } from '../../types';
import { formatDate } from '../../utils/helpers';
import { useCompetitors } from '../../context/CompetitorContext';
import { supabase } from '../../lib/supabase';

interface CompetitorEventsProps {
  competitor: Competitor;
}

const CompetitorEvents: React.FC<CompetitorEventsProps> = ({ competitor }) => {
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'past'>('all');
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { updateCompetitor } = useCompetitors();
  
  const currentDate = new Date();
  const events = competitor.events || [];

  const filteredEvents = events.filter(event => {
    const endDate = new Date(event.endDate);
    switch (filter) {
      case 'upcoming':
        return endDate >= currentDate;
      case 'past':
        return endDate < currentDate;
      default:
        return true;
    }
  }).sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());

  const getEventStatusClass = (event: Event) => {
    const endDate = new Date(event.endDate);
    return endDate < currentDate ? 'bg-gray-100 text-gray-600' : 'bg-emerald-100 text-emerald-600';
  };

  const handleUpdateEvents = async () => {
    try {
      setIsUpdating(true);
      setError(null);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/get-events-v2`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ 
            companyName: competitor.name
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to fetch events');
      }

      const events = await response.json();
      
      if (Array.isArray(events)) {
        const updatedCompetitor = {
          ...competitor,
          events
        };

        await updateCompetitor(updatedCompetitor);
      }
    } catch (err) {
      console.error('Error updating events:', err);
      setError('Failed to update events. Please try again.');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Filters and Update Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h2 className="text-lg font-medium text-gray-900">Events</h2>
        <div className="flex items-center gap-4">
          <div className="flex gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                filter === 'all'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              All Events
            </button>
            <button
              onClick={() => setFilter('upcoming')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                filter === 'upcoming'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Upcoming
            </button>
            <button
              onClick={() => setFilter('past')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                filter === 'past'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-gray-700 border border-gray-300 hover:bg-gray-50'
              }`}
            >
              Past
            </button>
          </div>
          <button
            onClick={handleUpdateEvents}
            disabled={isUpdating}
            className="px-4 py-2 text-sm font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center"
          >
            {isUpdating ? (
              <>
                <Loader2 size={16} className="mr-2 animate-spin" />
                Updating...
              </>
            ) : (
              'Update Events'
            )}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-600">
          {error}
        </div>
      )}

      {/* Events List */}
      {filteredEvents.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm p-8 text-center">
          <div className="p-3 bg-gray-100 rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4">
            <Calendar size={24} className="text-gray-400" />
          </div>
          <p className="text-lg text-gray-600">No events found</p>
          <p className="text-sm text-gray-500 mt-2">
            {filter === 'upcoming'
              ? 'No upcoming events scheduled.'
              : filter === 'past'
              ? 'No past events found.'
              : 'Events will appear here once they are added.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {filteredEvents.map((event) => (
            <div
              key={event.id}
              className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow"
            >
              <div className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                  <h3 className="text-xl font-semibold text-gray-900">{event.name}</h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getEventStatusClass(event)}`}>
                    {new Date(event.endDate) < currentDate ? 'Past' : 'Upcoming'}
                  </span>
                </div>

                <p className="text-gray-600 mb-4">{event.description}</p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center text-gray-500">
                    <Clock size={16} className="mr-2" />
                    <span>
                      {formatDate(event.startDate).split(',')[0]} - {formatDate(event.endDate).split(',')[0]}
                    </span>
                  </div>
                  <div className="flex items-center text-gray-500">
                    <MapPin size={16} className="mr-2" />
                    <span>{event.location}</span>
                  </div>
                </div>

                {event.url && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <a
                      href={event.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-sm font-medium text-emerald-600 hover:text-emerald-700"
                    >
                      Event Details <ExternalLink size={14} className="ml-1" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default CompetitorEvents;