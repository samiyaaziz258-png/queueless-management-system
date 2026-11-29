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
            className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#0F223D] rounded-lg"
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
          <h1 className="text-2xl font-bold tracking-tight text-[#0F223D]">Queue Management</h1>
          <p className="text-sm text-slate-600 mt-1">
            Call waiting customers, complete active service, skip no-shows, or recall skipped
            tickets.
          </p>
        </div>

        <div className="min-w-[280px]">
          <label
            htmlFor="serviceSelect"
            className="block text-xs font-semibold text-slate-600 mb-1"
          >
            Active Counter
          </label>
          <select
            id="serviceSelect"
            className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#14857C]"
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
            {/* Currently Serving Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between gap-3 mb-4">
                <span className="text-xs font-semibold text-slate-500">Currently Serving</span>
                <span
                  className={`px-2 py-0.5 rounded-md text-xs font-semibold border ${
                    selectedService.isActive
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-red-50 text-red-800 border-red-200'
                  }`}
                >
                  {selectedService.isActive ? 'Counter Open' : 'Counter Closed'}
                </span>
              </div>

              {currentServing ? (
                <div>
                  <div className="flex items-baseline gap-3 mb-1">
                    <span className="text-3xl font-bold font-mono tabular-nums text-[#0F223D]">
                      {currentServing.tokenNumber}
                    </span>
                    <span className="text-lg font-semibold text-slate-900">
                      {currentServing.customerName}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mb-5">
                    Called at {formatTimestamp(currentServing.calledAt)}
                    {currentServing.notes ? ` · Note: ${currentServing.notes}` : ''}
                  </div>
                  <div className="flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#14857C] rounded-lg hover:bg-[#0F6B64] transition-colors cursor-pointer disabled:opacity-50"
                      onClick={handleComplete}
                      disabled={busyAction !== null}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {busyAction === 'complete' ? 'Completing...' : 'Complete Service'}
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0F223D] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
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
                  <div className="text-base font-semibold text-slate-700 mb-1">
                    No customer currently at counter
                  </div>
                  <p className="text-sm text-slate-500">
                    {waitingEntries.length > 0
                      ? 'Click Call Next to serve the earliest waiting customer.'
                      : 'The waiting queue for this service is empty.'}
                  </p>
                </div>
              )}
            </div>

            {/* Call Next & Counter Stats Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5">
              <div>
                <div className="text-xs font-semibold text-slate-500 mb-4">Counter Summary</div>
                <div className="grid grid-cols-3 gap-4 pt-1">
                  <div>
                    <div className="text-xs text-slate-500">Waiting</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#0F223D] mt-0.5">
                      {waitingEntries.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Skipped</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#0F223D] mt-0.5">
                      {skippedEntries.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Completed</div>
                    <div className="text-2xl font-bold font-mono tabular-nums text-[#0F223D] mt-0.5">
                      {selectedService.completedTodayCount || 0}
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F223D] rounded-lg hover:bg-[#173154] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={
                  busyAction !== null ||
                  Boolean(currentServing) ||
                  waitingEntries.length === 0
                }
                onClick={handleCallNext}
              >
                <Play className="w-4 h-4" />
                {busyAction === 'call-next'
                  ? 'Calling Next...'
                  : currentServing
                    ? 'Complete or Skip Current Customer First'
                    : waitingEntries.length === 0
                      ? 'No Waiting Customers'
                      : `Call Next (${waitingEntries[0].tokenNumber})`}
              </button>
            </div>
          </div>

          {/* Queue Tabs */}
          <div>
            <div className="inline-flex flex-wrap gap-1 p-1 bg-slate-200/70 rounded-lg mb-4">
              <button
                type="button"
                onClick={() => setActiveTab('waiting')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTab === 'waiting'
                    ? 'bg-white text-[#0F223D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F223D]'
                }`}
              >
                Waiting ({waitingEntries.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('skipped')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTab === 'skipped'
                    ? 'bg-white text-[#0F223D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F223D]'
                }`}
              >
                Skipped ({skippedEntries.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-white text-[#0F223D] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F223D]'
                }`}
              >
                Completed &amp; Cancelled ({historyEntries.length})
              </button>
            </div>

            {loadingEntries ? (
              <LoadingSpinner label="Syncing live queue..." />
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                {activeTab === 'waiting' &&
                  (waitingEntries.length === 0 ? (
                    <div className="py-10 px-6 text-center text-sm text-slate-500">
                      <Users className="w-6 h-6 mx-auto mb-2 text-slate-400" />
                      No customers are currently waiting in this queue.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                            <th className="py-3 px-4">Token</th>
                            <th className="py-3 px-4">Customer Name</th>
                            <th className="py-3 px-4">Note</th>
                            <th className="py-3 px-4">Joined</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {waitingEntries.map((entry, idx) => (
                            <tr key={entry.id} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4 font-mono font-bold tabular-nums text-[#0F223D]">
                                {entry.tokenNumber}
                                {idx === 0 && (
                                  <span className="ml-2 text-xs font-sans font-semibold text-[#0F6B64]">
                                    · Next
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-4 font-medium text-slate-900">
                                {entry.customerName}
                              </td>
                              <td className="py-3 px-4 text-slate-500">{entry.notes || '—'}</td>
                              <td className="py-3 px-4 tabular-nums text-slate-600">
                                {formatTimestamp(entry.joinedAt)}
                              </td>
                              <td className="py-3 px-4">
                                <StatusBadge status={entry.status} />
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 cursor-pointer disabled:opacity-50"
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
                    <div className="py-10 px-6 text-center text-sm text-slate-500">
                      No skipped tickets for this counter.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                            <th className="py-3 px-4">Token</th>
                            <th className="py-3 px-4">Customer Name</th>
                            <th className="py-3 px-4">Skipped At</th>
                            <th className="py-3 px-4">Status</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {skippedEntries.map((entry) => (
                            <tr key={entry.id} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4 font-mono font-bold tabular-nums text-[#0F223D]">
                                {entry.tokenNumber}
                              </td>
                              <td className="py-3 px-4 font-medium text-slate-900">
                                {entry.customerName}
                              </td>
                              <td className="py-3 px-4 tabular-nums text-slate-600">
                                {formatTimestamp(entry.skippedAt)}
                              </td>
                              <td className="py-3 px-4">
                                <StatusBadge status={entry.status} />
                              </td>
                              <td className="py-3 px-4 text-right">
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold text-white bg-[#14857C] rounded-md hover:bg-[#0F6B64] cursor-pointer disabled:opacity-50"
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
                    <div className="py-10 px-6 text-center text-sm text-slate-500">
                      No completed or cancelled tickets yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                            <th className="py-3 px-4">Token</th>
                            <th className="py-3 px-4">Customer Name</th>
                            <th className="py-3 px-4">Joined</th>
                            <th className="py-3 px-4">Updated</th>
                            <th className="py-3 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {historyEntries.map((entry) => (
                            <tr key={entry.id} className="hover:bg-slate-50/70">
                              <td className="py-3 px-4 font-mono font-bold tabular-nums text-[#0F223D]">
                                {entry.tokenNumber}
                              </td>
                              <td className="py-3 px-4 font-medium text-slate-900">
                                {entry.customerName}
                              </td>
                              <td className="py-3 px-4 tabular-nums text-slate-600">
                                {formatTimestamp(entry.joinedAt)}
                              </td>
                              <td className="py-3 px-4 tabular-nums text-slate-600">
                                {formatTimestamp(entry.completedAt || entry.cancelledAt || entry.updatedAt)}
                              </td>
                              <td className="py-3 px-4">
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
