import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ListOrdered,
  Play,
  RotateCcw,
  SkipForward,
  Users,
} from 'lucide-react';
import { subscribeServices } from '../services/serviceManagementService';
import {
  adminCallNextCustomer,
  adminCompleteService,
  adminRecallCustomer,
  adminSkipCustomer,
  subscribeServiceQueueEntries,
} from '../services/queueService';
import { QueueEntry, QueueService } from '../types/queue';
import { getReadableErrorMessage } from '../lib/firestoreError';
import { formatTimestamp } from '../lib/utils';
import { useToast } from '../contexts/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { StatusBadge } from '../components/StatusBadge';

type QueueTab = 'waiting' | 'skipped' | 'history';

export const AdminQueueManagementPage: React.FC = () => {
  const { serviceId: routeServiceId } = useParams<{ serviceId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [services, setServices] = useState<QueueService[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState<string>(routeServiceId || '');
  const [entries, setEntries] = useState<QueueEntry[]>([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [loadingEntries, setLoadingEntries] = useState(false);
  const [activeTab, setActiveTab] = useState<QueueTab>('waiting');
  const [busyAction, setBusyAction] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeServices((list) => {
      setServices(list);
      setLoadingServices(false);
      if (!routeServiceId && !selectedServiceId && list.length > 0) {
        setSelectedServiceId(list[0].id);
      }
    });
    return () => unsub();
  }, [routeServiceId, selectedServiceId]);

  useEffect(() => {
    if (routeServiceId) {
      setSelectedServiceId(routeServiceId);
    }
  }, [routeServiceId]);

  useEffect(() => {
    if (!selectedServiceId) {
      setEntries([]);
      return;
    }
    setLoadingEntries(true);
    const unsub = subscribeServiceQueueEntries(
      selectedServiceId,
      (list) => {
        setEntries(list);
        setLoadingEntries(false);
      },
      (err) => {
        showToast(getReadableErrorMessage(err, 'Failed to stream queue entries.'), 'error');
        setLoadingEntries(false);
      }
    );
    return () => unsub();
  }, [selectedServiceId, showToast]);

  const selectedService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) || null,
    [services, selectedServiceId]
  );

  const currentServing = useMemo(
    () => entries.find((e) => e.status === 'serving') || null,
    [entries]
  );
  const waitingEntries = useMemo(
    () => entries.filter((e) => e.status === 'waiting'),
    [entries]
  );
  const skippedEntries = useMemo(
    () => entries.filter((e) => e.status === 'skipped'),
    [entries]
  );
  const historyEntries = useMemo(
    () =>
      entries
        .filter((e) => e.status === 'completed' || e.status === 'cancelled')
        .slice()
        .reverse(),
    [entries]
  );

  const handleCallNext = async () => {
    if (!selectedService) return;
    setBusyAction('call-next');
    try {
      const res = await adminCallNextCustomer(selectedService.id);
      showToast(`Now serving ${res.tokenNumber} (${res.customerName}).`, 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to call next customer.'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleComplete = async () => {
    if (!selectedService || !currentServing) return;
    setBusyAction('complete');
    try {
      await adminCompleteService(selectedService.id, currentServing.id);
      showToast(`Completed ${currentServing.tokenNumber}. Ready for next customer.`, 'success');
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to complete service.'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSkip = async (entry: QueueEntry) => {
    if (!selectedService) return;
    setBusyAction(`skip-${entry.id}`);
    try {
      await adminSkipCustomer(selectedService.id, entry.id);
      showToast(`Skipped ${entry.tokenNumber}.`, 'info');
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to skip customer.'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRecall = async (entry: QueueEntry) => {
    if (!selectedService) return;
    setBusyAction(`recall-${entry.id}`);
    try {
      const res = await adminRecallCustomer(selectedService.id, entry.id);
      if (res.outcome === 'serving') {
        showToast(`Recalled ${res.tokenNumber} directly to Now Serving.`, 'success');
      } else {
        showToast(
          `Counter busy — ${res.tokenNumber} returned to waiting queue in original order.`,
          'info'
        );
      }
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to recall customer.'), 'error');
    } finally {
      setBusyAction(null);
    }
  };

  if (loadingServices) {
    return <LoadingSpinner label="Loading service counters..." />;
  }

  if (services.length === 0) {
    return (
      <EmptyState
        icon={<ListOrdered className="w-5 h-5" />}
        title="No services available"
        description="Create at least one service before managing queues."
        action={
          <Link
            to="/admin/services"
            className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#E97828] hover:bg-[#C95D20] rounded-lg transition-colors"
          >
            Create Service
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172C26]">Queue Management</h1>
          <p className="text-sm text-[#6B7771] mt-1">
            Call waiting customers, complete active service, skip no-shows, or recall skipped
            tickets.
          </p>
        </div>

        <div className="w-full sm:w-auto sm:min-w-[280px]">
          <label
            htmlFor="serviceSelect"
            className="block text-xs font-semibold text-[#172C26] mb-1"
          >
            Active Counter
          </label>
          <select
            id="serviceSelect"
            className="w-full px-3.5 py-2 text-sm text-[#172C26] bg-white border border-[#E8E8DF] rounded-lg shadow-xs focus:outline-none focus:border-[#174D3A]"
            value={selectedServiceId}
            onChange={(e) => {
              setSelectedServiceId(e.target.value);
              navigate(`/admin/queues/${e.target.value}`);
            }}
          >
            {services.map((svc) => (
              <option key={svc.id} value={svc.id}>
                {svc.name} ({svc.organizationName}) — {svc.waitingCount || 0} waiting
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedService && (
        <>
          {/* Counter Control Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Currently Serving Banner Card — Deep Forest Green */}
            <div className="bg-[#174D3A] text-white rounded-xl shadow-xs p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="text-xs font-semibold uppercase tracking-wider text-white/80">
                  Currently Serving
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-md text-xs font-semibold ${
                    selectedService.isActive
                      ? 'bg-[#39745A] text-white'
                      : 'bg-[#FFF0E1] text-[#C95D20]'
                  }`}
                >
                  {selectedService.isActive ? 'Counter Open' : 'Counter Closed'}
                </span>
              </div>

              {currentServing ? (
                <div>
                  <div className="flex items-baseline gap-3 mb-1.5">
                    <span className="text-4xl font-bold font-mono tabular-nums text-white">
                      {currentServing.tokenNumber}
                    </span>
                    <span className="text-lg font-semibold text-[#EAF2E9]">
                      {currentServing.customerName}
                    </span>
                  </div>
                  <div className="text-xs text-white/75 mb-5">
                    Called at {formatTimestamp(currentServing.calledAt)}
                    {currentServing.notes ? ` · Note: ${currentServing.notes}` : ''}
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#174D3A] bg-white rounded-lg hover:bg-[#EAF2E9] transition-colors cursor-pointer disabled:opacity-50"
                      onClick={handleComplete}
                      disabled={busyAction !== null}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {busyAction === 'complete' ? 'Completing...' : 'Complete Service'}
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#123B2E] border border-white/20 rounded-lg hover:bg-[#0E2E24] transition-colors cursor-pointer disabled:opacity-50"
                      onClick={() => handleSkip(currentServing)}
                      disabled={busyAction !== null}
                    >
                      <SkipForward className="w-4 h-4" />
                      Skip Customer
                    </button>
                  </div>
                </div>
              ) : (
                <div className="py-2">
                  <div className="text-lg font-semibold text-white mb-1">
                    No customer currently at counter
                  </div>
                  <p className="text-sm text-white/80">
                    {waitingEntries.length > 0
                      ? 'Use Call Next Customer to advance the earliest waiting ticket.'
                      : 'The waiting queue for this service is empty.'}
                  </p>
                </div>
              )}
            </div>

            {/* Call Next Customer & Counter Stats Card */}
            <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-[#6B7771] mb-4">
                  Counter Summary
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-[#FFF0E1] rounded-lg p-3">
                    <div className="text-xs font-medium text-[#C95D20]">Waiting</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#172C26] mt-0.5">
                      {waitingEntries.length}
                    </div>
                  </div>
                  <div className="bg-[#F7F4ED] rounded-lg p-3">
                    <div className="text-xs font-medium text-[#6B7771]">Skipped</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#172C26] mt-0.5">
                      {skippedEntries.length}
                    </div>
                  </div>
                  <div className="bg-[#EAF2E9] rounded-lg p-3">
                    <div className="text-xs font-medium text-[#174D3A]">Completed</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#172C26] mt-0.5">
                      {selectedService.completedTodayCount || 0}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 text-base font-bold text-white bg-[#E97828] rounded-xl hover:bg-[#C95D20] active:bg-[#B24F18] transition-colors shadow-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={
                  busyAction !== null ||
                  Boolean(currentServing) ||
                  waitingEntries.length === 0
                }
                onClick={handleCallNext}
              >
                <Play className="w-4 h-4 fill-current" />
                {busyAction === 'call-next'
                  ? 'Calling Next Customer...'
                  : currentServing
                    ? 'Complete or Skip Current Customer First'
                    : waitingEntries.length === 0
                      ? 'No Waiting Customers'
                      : `Call Next Customer (${waitingEntries[0].tokenNumber})`}
              </button>
            </div>
          </div>

          {/* Queue Tabs */}
          <div>
            <div className="inline-flex flex-wrap gap-1 p-1 bg-[#E8E8DF]/70 rounded-lg mb-4">
              <button
                type="button"
                onClick={() => setActiveTab('waiting')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTab === 'waiting'
                    ? 'bg-[#174D3A] text-white shadow-xs'
                    : 'text-[#6B7771] hover:text-[#172C26]'
                }`}
              >
                Waiting ({waitingEntries.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('skipped')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTab === 'skipped'
                    ? 'bg-[#174D3A] text-white shadow-xs'
                    : 'text-[#6B7771] hover:text-[#172C26]'
                }`}
              >
                Skipped ({skippedEntries.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-[#174D3A] text-white shadow-xs'
                    : 'text-[#6B7771] hover:text-[#172C26]'
                }`}
              >
                Completed &amp; Cancelled ({historyEntries.length})
              </button>
            </div>

            {loadingEntries ? (
              <LoadingSpinner label="Syncing live queue..." />
            ) : (
              <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs overflow-hidden">
                {activeTab === 'waiting' &&
                  (waitingEntries.length === 0 ? (
                    <div className="py-10 px-6 text-center text-sm text-[#6B7771]">
                      <Users className="w-6 h-6 mx-auto mb-2 text-[#6B7771]" />
                      No customers are currently waiting in this queue.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-[#F7F4ED] border-b border-[#E8E8DF] text-xs font-semibold text-[#6B7771]">
                            <th className="py-3 px-4">Token</th>
                            <th className="py-3 px-4">Customer Name</th>
                            <th className="py-3 px-4">Note</th>
                            <th className="py-3 px-4">Joined</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E8DF]">
                          {waitingEntries.map((entry, idx) => (
                            <tr key={entry.id} className="hover:bg-[#F7F4ED]/60 transition-colors">
                              <td className="py-3.5 px-4 font-mono font-bold tabular-nums text-[#172C26]">
                                {entry.tokenNumber}
                                {idx === 0 && (
                                  <span className="ml-2 text-xs font-sans font-semibold text-[#E97828]">
                                    · Next
                                  </span>
                                )}
                              </td>
                              <td className="py-3.5 px-4 font-medium text-[#172C26]">
                                {entry.customerName}
                              </td>
                              <td className="py-3.5 px-4 text-[#6B7771]">{entry.notes || '—'}</td>
                              <td className="py-3.5 px-4 tabular-nums text-[#6B7771]">
                                {formatTimestamp(entry.joinedAt)}
                              </td>
                              <td className="py-3.5 px-4">
                                <StatusBadge status={entry.status} />
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#172C26] bg-white border border-[#E8E8DF] rounded-md hover:bg-[#FFF0E1] hover:text-[#C95D20] hover:border-[#E97828]/40 transition-colors cursor-pointer disabled:opacity-50"
                                  onClick={() => handleSkip(entry)}
                                  disabled={busyAction !== null}
                                >
                                  <SkipForward className="w-3.5 h-3.5" /> Skip
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}

                {activeTab === 'skipped' &&
                  (skippedEntries.length === 0 ? (
                    <div className="py-10 px-6 text-center text-sm text-[#6B7771]">
                      No skipped tickets for this counter.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-[#F7F4ED] border-b border-[#E8E8DF] text-xs font-semibold text-[#6B7771]">
                            <th className="py-3 px-4">Token</th>
                            <th className="py-3 px-4">Customer Name</th>
                            <th className="py-3 px-4">Skipped At</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E8DF]">
                          {skippedEntries.map((entry) => (
                            <tr key={entry.id} className="hover:bg-[#F7F4ED]/60 transition-colors">
                              <td className="py-3.5 px-4 font-mono font-bold tabular-nums text-[#172C26]">
                                {entry.tokenNumber}
                              </td>
                              <td className="py-3.5 px-4 font-medium text-[#172C26]">
                                {entry.customerName}
                              </td>
                              <td className="py-3.5 px-4 tabular-nums text-[#6B7771]">
                                {formatTimestamp(entry.skippedAt)}
                              </td>
                              <td className="py-3.5 px-4">
                                <StatusBadge status={entry.status} />
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-[#174D3A] rounded-md hover:bg-[#123B2E] transition-colors cursor-pointer disabled:opacity-50"
                                  onClick={() => handleRecall(entry)}
                                  disabled={busyAction !== null}
                                >
                                  <RotateCcw className="w-3.5 h-3.5" /> Recall
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}

                {activeTab === 'history' &&
                  (historyEntries.length === 0 ? (
                    <div className="py-10 px-6 text-center text-sm text-[#6B7771]">
                      No completed or cancelled tickets yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-[#F7F4ED] border-b border-[#E8E8DF] text-xs font-semibold text-[#6B7771]">
                            <th className="py-3 px-4">Token</th>
                            <th className="py-3 px-4">Customer Name</th>
                            <th className="py-3 px-4">Joined</th>
                            <th className="py-3 px-4">Updated</th>
                            <th className="py-3 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E8E8DF]">
                          {historyEntries.map((entry) => (
                            <tr key={entry.id} className="hover:bg-[#F7F4ED]/60 transition-colors">
                              <td className="py-3.5 px-4 font-mono font-bold tabular-nums text-[#172C26]">
                                {entry.tokenNumber}
                              </td>
                              <td className="py-3.5 px-4 font-medium text-[#172C26]">
                                {entry.customerName}
                              </td>
                              <td className="py-3.5 px-4 tabular-nums text-[#6B7771]">
                                {formatTimestamp(entry.joinedAt)}
                              </td>
                              <td className="py-3.5 px-4 tabular-nums text-[#6B7771]">
                                {formatTimestamp(entry.completedAt || entry.cancelledAt || entry.updatedAt)}
                              </td>
                              <td className="py-3.5 px-4">
                                <StatusBadge status={entry.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
