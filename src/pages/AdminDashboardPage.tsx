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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F223D]">Admin Dashboard</h1>
          <p className="text-sm text-slate-600 mt-1">
            Real-time overview across all organizations and service counters.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/admin/services"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#0F223D] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" /> Manage Services
          </Link>
          <Link
            to="/admin/queues"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#0F223D] rounded-lg hover:bg-[#173154] transition-colors whitespace-nowrap shrink-0"
          >
            <ListOrdered className="w-4 h-4" /> Open Queue Console
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            Active Services
            <Layers className="w-4 h-4 text-[#14857C]" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-[#0F223D] mt-2">
            {activeCount}
            <span className="text-sm font-medium text-slate-400 ml-1">/ {services.length}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            Waiting Customers
            <Users className="w-4 h-4 text-[#14857C]" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-[#0F223D] mt-2">
            {totalWaiting}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            Counters Serving
            <Activity className="w-4 h-4 text-[#14857C]" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-[#0F223D] mt-2">
            {servingCount}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            Served / Completed
            <CheckCircle2 className="w-4 h-4 text-[#14857C]" />
          </div>
          <div className="text-3xl font-bold font-mono tabular-nums text-[#0F223D] mt-2">
            {completedCount}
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
              className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#0F223D] rounded-lg"
            >
              Go to Service Management
            </Link>
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-[#0F223D]">Live Service Counters</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Organization</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Now Serving</th>
                  <th className="py-3 px-4 text-right">Waiting</th>
                  <th className="py-3 px-4 text-right">Completed</th>
                  <th className="py-3 px-4 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {services.map((svc) => (
                  <tr key={svc.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-semibold text-[#0F223D]">{svc.name}</td>
                    <td className="py-3 px-4 text-slate-600">{svc.organizationName}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold border ${
                          svc.isActive
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-red-50 text-red-800 border-red-200'
                        }`}
                      >
                        {svc.isActive ? 'Open' : 'Closed'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold tabular-nums text-[#0F223D]">
                      {svc.currentServingToken || 'Idle'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {svc.waitingCount || 0}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {svc.completedTodayCount || 0}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/admin/queues/${svc.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0F223D] bg-white border border-slate-300 rounded-md hover:bg-slate-50 whitespace-nowrap"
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
