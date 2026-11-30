import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Clock, Search, Sparkles, Users } from 'lucide-react';
import {
  ensureStarterDataIfEmpty,
  subscribeActiveServices,
} from '../services/serviceManagementService';
import { OrganizationType, QueueService } from '../types/queue';
import { getReadableErrorMessage } from '../lib/firestoreError';
import { getOrgTypeLabel } from '../lib/utils';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

const TYPE_FILTERS: Array<{ value: 'all' | OrganizationType; label: string }> = [
  { value: 'all', label: 'All Sectors' },
  { value: 'clinic', label: 'Clinics' },
  { value: 'university', label: 'Universities' },
  { value: 'bank', label: 'Banks' },
  { value: 'office', label: 'Offices' },
  { value: 'other', label: 'Other' },
];

export const ServicesPage: React.FC = () => {
  const { isAuthorizedAdmin } = useAuth();
  const { showToast } = useToast();

  const [services, setServices] = useState<QueueService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | OrganizationType>('all');
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    const unsub = subscribeActiveServices(
      (data) => {
        setServices(data);
        setError(null);
        setLoading(false);
      },
      (err) => {
        setError(getReadableErrorMessage(err, 'Failed to load services.'));
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return services.filter((svc) => {
      if (typeFilter !== 'all' && svc.organizationType !== typeFilter) return false;
      if (!q) return true;
      return (
        svc.name.toLowerCase().includes(q) ||
        svc.organizationName.toLowerCase().includes(q) ||
        svc.description.toLowerCase().includes(q)
      );
    });
  }, [services, search, typeFilter]);

  const handleAuthorizedSeed = async () => {
    setSeeding(true);
    try {
      const created = await ensureStarterDataIfEmpty();
      if (created) {
        showToast('Sample organizations and services initialized.', 'success');
      }
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to initialize sample services.'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-[#172C26]">
            Available Services
          </h1>
          <p className="text-sm text-[#6B7771] mt-1">
            Select an open service counter to join the queue and receive your digital token.
          </p>
        </div>
        <Link
          to="/track"
          className="px-4 py-2 text-sm font-semibold text-[#172C26] bg-white border border-[#E8E8DF] rounded-lg hover:bg-[#EAF2E9] transition-colors whitespace-nowrap shrink-0"
        >
          Track Existing Ticket
        </Link>
      </div>

      {/* Search and Sector Filters */}
      <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-full sm:w-auto sm:flex-1 sm:min-w-[240px] sm:max-w-sm">
          <Search className="w-4 h-4 text-[#6B7771] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A] focus:ring-2 focus:ring-[#174D3A]/15"
            placeholder="Search service or organization..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div
          className="flex flex-wrap items-center gap-1 p-1 bg-[#F7F4ED] border border-[#E8E8DF] rounded-lg"
          role="tablist"
          aria-label="Filter by sector"
        >
          {TYPE_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setTypeFilter(f.value)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                typeFilter === f.value
                  ? 'bg-[#174D3A] text-white shadow-xs'
                  : 'text-[#6B7771] hover:text-[#172C26]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-[#FFF0E1] border border-[#E97828]/35 text-[#172C26] rounded-xl p-4 text-sm mb-6">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading live services..." />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-5 h-5" />}
          title={services.length === 0 ? 'No active services published yet' : 'No matching services'}
          description={
            services.length === 0
              ? 'An administrator must sign in at the Admin Portal to publish or initialize service queues.'
              : 'No active services match your current search or sector filter.'
          }
          action={
            services.length > 0 ? (
              <button
                type="button"
                className="px-4 py-2 text-sm font-semibold text-[#172C26] bg-white border border-[#E8E8DF] rounded-lg hover:bg-[#F7F4ED] cursor-pointer"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('all');
                }}
              >
                Reset Filters
              </button>
            ) : isAuthorizedAdmin ? (
              <button
                type="button"
                disabled={seeding}
                onClick={handleAuthorizedSeed}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                {seeding ? 'Initializing Sample Services...' : 'Initialize Sample Services'}
              </button>
            ) : (
              <Link
                to="/admin/login"
                className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#174D3A] rounded-lg hover:bg-[#123B2E]"
              >
                Administrator Sign In
              </Link>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((svc) => {
            const estWait =
              ((svc.waitingCount || 0) + (svc.currentServingToken ? 1 : 0)) *
              (svc.estimatedMinutesPerCustomer || 10);

            return (
              <div
                key={svc.id}
                className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6 flex flex-col justify-between gap-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs mb-2">
                    <span className="text-[#6B7771] font-medium truncate">
                      {getOrgTypeLabel(svc.organizationType)} · {svc.organizationName}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md font-semibold border whitespace-nowrap shrink-0 bg-[#EAF2E9] text-[#174D3A] border-[#39745A]/25">
                      Open
                    </span>
                  </div>

                  <h2 className="text-lg font-bold text-[#172C26] mb-1">{svc.name}</h2>
                  <p className="text-sm text-[#6B7771]">
                    {svc.description || 'Standard service counter.'}
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#E8E8DF]">
                    <div>
                      <div className="text-xs text-[#6B7771]">Now Serving</div>
                      <div className="text-base font-bold font-mono tabular-nums text-[#174D3A] mt-0.5">
                        {svc.currentServingToken || 'Idle'}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#6B7771]">Waiting</div>
                      <div className="text-base font-bold tabular-nums text-[#172C26] mt-0.5 inline-flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-[#E97828]" />
                        {svc.waitingCount || 0}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-[#6B7771]">Est. Wait</div>
                      <div className="text-base font-semibold tabular-nums text-[#172C26] mt-0.5 inline-flex items-center gap-1.5">
                        <Clock className="w-4 h-4 text-[#39745A]" />
                        {estWait}m
                      </div>
                    </div>
                  </div>

                  <Link
                    to={`/join/${svc.id}`}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] transition-colors"
                  >
                    Join Queue <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
