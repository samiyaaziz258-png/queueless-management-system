import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { cancelTicket, subscribeTicketByTrackingRef } from '../services/queueService';
import { subscribeServiceById } from '../services/serviceManagementService';
import { QueueEntry, QueueService } from '../types/queue';
import { getReadableErrorMessage } from '../lib/firestoreError';
import { formatDateTime } from '../lib/utils';
import { useToast } from '../contexts/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { StatusBadge } from '../components/StatusBadge';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState } from '../components/EmptyState';

export const DigitalTicketPage: React.FC = () => {
  const { trackingRef } = useParams<{ trackingRef: string }>();
  const { showToast } = useToast();

  const [ticket, setTicket] = useState<QueueEntry | null>(null);
  const [service, setService] = useState<QueueService | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!trackingRef) {
      setLoading(false);
      return;
    }

    const unsubTicket = subscribeTicketByTrackingRef(
      trackingRef,
      (entry) => {
        setTicket(entry);
        setLoading(false);
      },
      (err) => {
        setError(getReadableErrorMessage(err, 'Unable to load ticket.'));
        setLoading(false);
      }
    );

    return () => unsubTicket();
  }, [trackingRef]);

  useEffect(() => {
    if (!ticket?.serviceId) return;
    const unsubService = subscribeServiceById(ticket.serviceId, setService);
    return () => unsubService();
  }, [ticket?.serviceId]);

  const handleCopyRef = async () => {
    if (!ticket) return;
    try {
      await navigator.clipboard.writeText(ticket.trackingRef);
      setCopied(true);
      showToast('Private tracking reference copied.', 'success');
      setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('Copy failed. Please save the tracking code manually.', 'error');
    }
  };

  const handleConfirmCancel = async () => {
    if (!ticket) return;
    setCancelling(true);
    try {
      await cancelTicket(ticket.trackingRef);
      showToast('Your ticket has been cancelled.', 'info');
      setConfirmOpen(false);
    } catch (err) {
      showToast(getReadableErrorMessage(err, 'Failed to cancel ticket.'), 'error');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading real-time ticket status..." />;
  }

  if (error || !ticket) {
    return (
      <EmptyState
        icon={<AlertCircle className="w-5 h-5" />}
        title="Ticket Not Found"
        description={
          error ||
          'We could not find a ticket matching that private tracking reference. Please verify the code and try again.'
        }
        action={
          <div className="flex flex-wrap gap-3 justify-center">
            <Link
              to="/track"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0F223D] rounded-lg"
            >
              Try Another Code
            </Link>
            <Link
              to="/services"
              className="px-4 py-2 text-sm font-semibold text-[#0F223D] bg-white border border-slate-300 rounded-lg"
            >
              Browse Services
            </Link>
          </div>
        }
      />
    );
  }

  const waitingSequences = service?.waitingSequences || [];
  const positionIndex = waitingSequences.indexOf(ticket.sequenceNumber);
  const queuePosition =
    ticket.status === 'waiting'
      ? positionIndex >= 0
        ? positionIndex + 1
        : waitingSequences.filter((n) => n < ticket.sequenceNumber).length + 1
      : null;

  const peopleAhead = queuePosition !== null ? Math.max(0, queuePosition - 1) : 0;
  const estMinutes =
    queuePosition !== null
      ? (peopleAhead + (service?.currentServingToken ? 1 : 0)) *
        (service?.estimatedMinutesPerCustomer || 10)
      : 0;

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      {/* Live Status Banners */}
      {ticket.status === 'serving' && (
        <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl p-4 text-sm">
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <strong>It&apos;s your turn!</strong> Please proceed to the counter for{' '}
            <strong>{ticket.serviceName}</strong>.
          </div>
        </div>
      )}

      {ticket.status === 'skipped' && (
        <div className="flex items-start gap-3 bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-4 text-sm">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Ticket Skipped:</strong> You were marked as skipped. Please check with the
            service desk if you need to be recalled.
          </div>
        </div>
      )}

      {ticket.status === 'completed' && (
        <div className="flex items-start gap-3 bg-teal-50 border border-teal-200 text-teal-900 rounded-xl p-4 text-sm">
          <CheckCircle2 className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
          <div>
            <strong>Service Completed:</strong> Thank you for using QueueLess.
          </div>
        </div>
      )}

      {ticket.status === 'cancelled' && (
        <div className="flex items-start gap-3 bg-red-50 border border-red-200 text-red-900 rounded-xl p-4 text-sm">
          <XCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <div>
            <strong>Ticket Cancelled:</strong> This ticket is no longer active in the queue.
          </div>
        </div>
      )}

      {/* Token Card */}
      <div className="bg-[#0F223D] text-white rounded-2xl p-8 text-center">
        <div className="text-xs font-medium text-slate-300">
          {ticket.organizationName} · {ticket.serviceName}
        </div>
        <div className="text-5xl md:text-6xl font-bold font-mono tabular-nums tracking-tight my-3">
          {ticket.tokenNumber}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <StatusBadge status={ticket.status} />
          <span className="text-sm text-slate-300">Issued for {ticket.customerName}</span>
        </div>
      </div>

      {/* Live Queue Position & Serving Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500 mb-1">Currently Serving</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F6B64]">
            {service?.currentServingToken || 'Idle'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500 mb-1">Your Position</div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F223D]">
            {ticket.status === 'serving'
              ? 'Serving Now'
              : queuePosition !== null
                ? `#${queuePosition}`
                : '—'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500 mb-1">Estimated Wait</div>
          <div className="text-2xl font-semibold tabular-nums text-[#0F223D] inline-flex items-center gap-1.5">
            <Clock className="w-5 h-5 text-slate-400" />
            {ticket.status === 'waiting' ? `${estMinutes}m` : '—'}
          </div>
        </div>
      </div>

      {/* Private Tracking Credential & Cancellation */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-1.5">
          <ShieldCheck className="w-5 h-5 text-[#14857C]" />
          <h2 className="text-base font-semibold text-[#0F223D]">
            Private Tracking Reference
          </h2>
        </div>
        <p className="text-sm text-slate-600 mb-4">
          Keep this credential private. Use it on the Track Ticket page to return to this live
          view from any device.
        </p>

        <div className="flex items-center justify-between gap-3 bg-slate-50 border border-dashed border-slate-300 rounded-lg px-4 py-3 mb-5">
          <code className="font-mono text-sm text-[#0F223D] break-all">
            {ticket.trackingRef}
          </code>
          <button
            type="button"
            onClick={handleCopyRef}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0F223D] bg-white border border-slate-300 rounded-md hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-slate-200 text-sm">
          <div>
            <span className="text-slate-500">Joined At: </span>
            <strong className="text-[#0F223D]">{formatDateTime(ticket.joinedAt)}</strong>
          </div>
          <div>
            <span className="text-slate-500">Customers Ahead: </span>
            <strong className="text-[#0F223D] tabular-nums">
              {ticket.status === 'waiting' ? peopleAhead : '—'}
            </strong>
          </div>
        </div>

        {(ticket.status === 'waiting' || ticket.status === 'skipped') && (
          <div className="mt-5 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              No longer need service? Release your spot in the queue.
            </span>
            <button
              type="button"
              onClick={() => setConfirmOpen(true)}
              className="px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
            >
              Cancel Ticket
            </button>
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Cancel Your Digital Ticket?"
        message={`Are you sure you want to cancel token ${ticket.tokenNumber} for ${ticket.serviceName}? This action cannot be undone.`}
        confirmLabel="Yes, Cancel Ticket"
        cancelLabel="Keep My Spot"
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
