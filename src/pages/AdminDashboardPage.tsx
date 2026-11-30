import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Layers,
  ListOrdered,
  Plus,
  Users,
} from 'lucide-react';
import {
  ensureStarterDataIfEmpty,
  subscribeServices,
} from '../services/serviceManagementService';
import { QueueService } from '../types/queue';
import { useToast } from '../contexts/ToastContext';
import { getReadableErrorMessage } from '../lib/firestoreError';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export const AdminDashboardPage: React.FC = () => {
  const { showToast } = useToast();
  const [services, setServices] = useState<QueueService[]>([]);
  const [loading, setLoading] = useState(true);
  const autoSeedAttempted = useRef(false);

  useEffect(() => {
    const unsub = subscribeServices(
      async (data) => {
        setServices(data);
        setLoading(false);
        if (data.length === 0 && !autoSeedAttempted.current) {
          autoSeedAttempted.current = true;
          try {
            const seeded = await ensureStarterDataIfEmpty();
            if (seeded) {
              showToast('Starter organizations and services initialized in Firestore.', 'success');
            }
          } catch (err) {
            showToast(
              getReadableErrorMessage(err, 'Could not auto-initialize starter services.'),
              'error'
            );
          }
        }
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, [showToast]);

  const activeCount = services.filter((s) => s.isActive).length;
  const totalWaiting = services.reduce((sum, s) => sum + (s.waitingCount || 0), 0);
  const servingCount = services.filter((s) => Boolean(s.currentServingEntryId)).length;
  const completedCount = services.reduce((sum, s) => sum + (s.completedTodayCount || 0), 0);
  const totalCustomersToday = totalWaiting + servingCount + completedCount;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#172C26]">Admin Dashboard</h1>
          <p className="text-sm text-[#6B7771] mt-1">
            Real-time overview across all organizations and service counters.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/services"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#172C26] bg-white border border-[#E8E8DF] rounded-lg hover:bg-[#EAF2E9] hover:border-[#39745A]/30 transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <Plus className="w-4 h-4 text-[#174D3A]" /> Manage Services
          </Link>
          <Link
            to="/admin/queues"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <ListOrdered className="w-4 h-4" /> Open Queue Console
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7771]">Waiting Customers</span>
            <span className="w-8 h-8 rounded-lg bg-[#FFF0E1] text-[#C95D20] inline-flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-[#172C26]">
              {totalWaiting}
            </span>
            <span className="text-xs font-medium text-[#C95D20] bg-[#FFF0E1] px-2 py-0.5 rounded-md">
              In Queue
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7771]">Currently Serving</span>
            <span className="w-8 h-8 rounded-lg bg-[#EAF2E9] text-[#174D3A] inline-flex items-center justify-center shrink-0">
              <Activity className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-[#172C26]">
              {servingCount}
            </span>
            <span className="text-xs font-medium text-[#174D3A] bg-[#EAF2E9] px-2 py-0.5 rounded-md">
              {activeCount} Open
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7771]">Completed Customers</span>
            <span className="w-8 h-8 rounded-lg bg-[#EAF2E9] text-[#39745A] inline-flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-[#172C26]">
              {completedCount}
            </span>
            <span className="text-xs font-medium text-[#39745A] bg-[#EAF2E9] px-2 py-0.5 rounded-md">
              Served
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7771]">Total Customers Today</span>
            <span className="w-8 h-8 rounded-lg bg-[#FFF0E1] text-[#E97828] inline-flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline justify-between gap-2">
            <span className="text-3xl font-bold font-mono tabular-nums text-[#172C26]">
              {totalCustomersToday}
            </span>
            <span className="text-xs font-medium text-[#6B7771] bg-[#F7F4ED] px-2 py-0.5 rounded-md">
              {services.length} Counters
            </span>
          </div>
        </div>
      </div>

      {/* Services Table */}
      {loading ? (
        <LoadingSpinner label="Loading live counters..." />
      ) : services.length === 0 ? (
        <EmptyState
          icon={<Layers className="w-5 h-5" />}
          title="No services configured yet"
          description="Create an organization and service counter—or initialize starter services—in Service Management."
          action={
            <Link
              to="/admin/services"
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#E97828] hover:bg-[#C95D20] rounded-lg transition-colors"
            >
              Go to Service Management
            </Link>
          }
        />
      ) : (
        <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8E8DF] flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[#172C26]">Live Service Counters</h2>
            <span className="text-xs font-medium text-[#6B7771]">
              {activeCount} of {services.length} open
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-[#F7F4ED] border-b border-[#E8E8DF] text-xs font-semibold text-[#6B7771]">
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Now Serving</th>
                  <th className="py-3 px-4 text-right">Waiting</th>
                  <th className="py-3 px-4 text-right">Completed</th>
                  <th className="py-3 px-4 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E8DF]">
                {services.map((svc) => (
                  <tr key={svc.id} className="hover:bg-[#F7F4ED]/60 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#172C26]">{svc.name}</td>
                    <td className="py-3.5 px-4 text-[#6B7771]">{svc.organizationName}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
                          svc.isActive
                            ? 'bg-[#EAF2E9] text-[#174D3A] border-[#39745A]/30'
                            : 'bg-[#FFF0E1] text-[#C95D20] border-[#E97828]/30'
                        }`}
                      >
                        {svc.isActive ? 'Open' : 'Closed'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-semibold tabular-nums text-[#174D3A]">
                      {svc.currentServingToken || 'Idle'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#172C26]">
                      {svc.waitingCount || 0}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#172C26]">
                      {svc.completedTodayCount || 0}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <Link
                        to={`/admin/queues/${svc.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#174D3A] bg-white border border-[#E8E8DF] rounded-md hover:bg-[#EAF2E9] hover:border-[#39745A]/40 transition-colors whitespace-nowrap"
                      >
                        Manage <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
