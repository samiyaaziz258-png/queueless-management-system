import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, History, Search } from 'lucide-react';
import { getTicketByTrackingRef } from '../services/queueService';
import { getReadableErrorMessage } from '../lib/firestoreError';
import {
  getRecentTicketRefs,
  isValidTrackingRefFormat,
  normalizeTrackingRef,
} from '../lib/utils';

export const TrackTicketPage: React.FC = () => {
  const navigate = useNavigate();
  const [trackingInput, setTrackingInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const recentTickets = getRecentTicketRefs();

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalized = normalizeTrackingRef(trackingInput);
    if (!normalized) {
      setError('Please enter your private tracking reference.');
      return;
    }
    if (!isValidTrackingRefFormat(normalized)) {
      setError(
        'Invalid format. Private tracking references start with "QL-" followed by 20 characters.'
      );
      return;
    }

    setChecking(true);
    try {
      const ticket = await getTicketByTrackingRef(normalized);
      if (!ticket) {
        setError('No ticket was found matching that private tracking reference.');
        return;
      }
      navigate(`/ticket/${ticket.trackingRef}`);
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Unable to verify tracking reference.'));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#172C26]">
          Track Your Ticket
        </h1>
        <p className="text-sm text-[#6B7771] mt-1">
          Enter your private tracking reference to view your live token status and queue position.
        </p>
      </div>

      <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6">
        <form onSubmit={handleLookup} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="trackingRef"
              className="block text-sm font-semibold text-[#172C26] mb-1.5"
            >
              Private Tracking Reference
            </label>
            <input
              id="trackingRef"
              type="text"
              className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A] focus:ring-2 focus:ring-[#174D3A]/15"
              placeholder="QL-XXXXXXXXXXXXXXXXXXXX"
              value={trackingInput}
              onChange={(e) => setTrackingInput(e.target.value)}
              autoFocus
            />
            <p className="text-xs text-[#6B7771] mt-1.5">
              Issued when you joined the queue. Never shared publicly.
            </p>
          </div>

          {error && (
            <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={checking}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] transition-colors cursor-pointer disabled:opacity-60"
          >
            <Search className="w-4 h-4" />
            {checking ? 'Checking Ticket...' : 'View Live Ticket'}
          </button>
        </form>
      </div>

      {recentTickets.length > 0 && (
        <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6">
          <div className="flex items-center gap-2 mb-3.5">
            <History className="w-4 h-4 text-[#39745A]" />
            <h2 className="text-sm font-semibold text-[#172C26]">
              Recent Tickets on This Browser
            </h2>
          </div>

          <div className="divide-y divide-[#E8E8DF]">
            {recentTickets.map((item) => (
              <Link
                key={item.trackingRef}
                to={`/ticket/${item.trackingRef}`}
                className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3 hover:bg-[#EAF2E9]/60 -mx-2 px-2 rounded-lg transition-colors"
              >
                <div>
                  <div className="text-sm font-semibold text-[#172C26]">
                    <span className="font-mono text-[#174D3A]">{item.tokenNumber}</span> ·{' '}
                    {item.serviceName}
                  </div>
                  <div className="text-xs text-[#6B7771]">{item.organizationName}</div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#E97828] shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
