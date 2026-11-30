import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Clock, Ticket, Users } from 'lucide-react';
import { subscribeServiceById } from '../services/serviceManagementService';
import { joinQueue } from '../services/queueService';
import { QueueService } from '../types/queue';
import { getReadableErrorMessage } from '../lib/firestoreError';
import { FIELD_LIMITS, getOrgTypeLabel, saveRecentTicketRef } from '../lib/utils';
import { useToast } from '../contexts/ToastContext';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';

export const JoinQueuePage: React.FC = () => {
  const { serviceId } = useParams<{ serviceId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [service, setService] = useState<QueueService | null>(null);
  const [loadingService, setLoadingService] = useState(true);
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!serviceId) {
      setLoadingService(false);
      return;
    }
    const unsub = subscribeServiceById(
      serviceId,
      (svc) => {
        setService(svc);
        setLoadingService(false);
      },
      () => setLoadingService(false)
    );
    return () => unsub();
  }, [serviceId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!service) return;
    if (!service.isActive) {
      setFormError('This service queue is currently closed and cannot accept new entries.');
      return;
    }

    const trimmed = customerName.trim();
    if (trimmed.length < FIELD_LIMITS.CUSTOMER_NAME_MIN) {
      setFormError(
        `Please enter your full name (at least ${FIELD_LIMITS.CUSTOMER_NAME_MIN} characters).`
      );
      return;
    }
    if (trimmed.length > FIELD_LIMITS.CUSTOMER_NAME_MAX) {
      setFormError(`Name must be ${FIELD_LIMITS.CUSTOMER_NAME_MAX} characters or fewer.`);
      return;
    }

    setSubmitting(true);
    try {
      const result = await joinQueue({
        serviceId: service.id,
        customerName: trimmed,
        notes,
      });

      saveRecentTicketRef({
        trackingRef: result.trackingRef,
        tokenNumber: result.tokenNumber,
        serviceName: service.name,
        organizationName: service.organizationName,
        createdAtIso: new Date().toISOString(),
      });

      showToast(`Token ${result.tokenNumber} issued successfully.`, 'success');
      navigate(`/ticket/${result.trackingRef}`);
    } catch (err) {
      const msg = getReadableErrorMessage(err, 'Unable to join queue. Please try again.');
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingService) {
    return <LoadingSpinner label="Loading service details..." />;
  }

  if (!service) {
    return (
      <EmptyState
        icon={<AlertCircle className="w-5 h-5" />}
        title="Service not found"
        description="The requested service could not be found or may have been removed."
        action={
          <Link
            to="/services"
            className="inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-[#174D3A] rounded-lg"
          >
            Back to Services
          </Link>
        }
      />
    );
  }

  const estWait =
    ((service.waitingCount || 0) + (service.currentServingToken ? 1 : 0)) *
    (service.estimatedMinutesPerCustomer || 10);

  return (
    <div className="max-w-xl mx-auto">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B7771] hover:text-[#172C26] mb-4"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Services
      </Link>

      <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6 md:p-7">
        <div className="flex items-center justify-between gap-3 text-xs mb-2">
          <span className="text-[#6B7771] font-medium">
            {getOrgTypeLabel(service.organizationType)} · {service.organizationName}
          </span>
          <span
            className={`px-2.5 py-0.5 rounded-md font-semibold border ${
              service.isActive
                ? 'bg-[#EAF2E9] text-[#174D3A] border-[#39745A]/25'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            {service.isActive ? 'Queue Open' : 'Queue Closed'}
          </span>
        </div>

        <h1 className="text-2xl font-bold text-[#172C26] mb-1">{service.name}</h1>
        <p className="text-sm text-[#6B7771] mb-6">{service.description}</p>

        {/* Live Counter Telemetry */}
        <div className="grid grid-cols-3 gap-4 py-4 border-y border-[#E8E8DF] mb-6">
          <div>
            <div className="text-xs text-[#6B7771]">Now Serving</div>
            <div className="text-lg font-bold font-mono tabular-nums text-[#174D3A] mt-0.5">
              {service.currentServingToken || 'Idle'}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6B7771]">Waiting</div>
            <div className="text-lg font-bold tabular-nums text-[#172C26] mt-0.5 inline-flex items-center gap-1.5">
              <Users className="w-4 h-4 text-[#E97828]" />
              {service.waitingCount || 0}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#6B7771]">Est. Wait</div>
            <div className="text-lg font-semibold tabular-nums text-[#172C26] mt-0.5 inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#39745A]" />
              {estWait} min
            </div>
          </div>
        </div>

        {!service.isActive ? (
          <div className="flex items-start gap-3 bg-[#FFF0E1] border border-[#E97828]/35 text-[#172C26] rounded-xl p-4 text-sm">
            <AlertCircle className="w-5 h-5 text-[#C95D20] shrink-0 mt-0.5" />
            <div>
              <strong>Service Closed:</strong> This queue is currently paused by the administrator
              and cannot accept new customers.
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div>
              <label
                htmlFor="customerName"
                className="block text-sm font-semibold text-[#172C26] mb-1.5"
              >
                Your Full Name <span className="text-[#C95D20]">*</span>
              </label>
              <input
                id="customerName"
                type="text"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A] focus:ring-2 focus:ring-[#174D3A]/15"
                placeholder="e.g. Ayesha Khan"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                maxLength={FIELD_LIMITS.CUSTOMER_NAME_MAX}
                required
                autoFocus
              />
              <p className="text-xs text-[#6B7771] mt-1.5">
                Visible only to authorized staff managing this counter.
              </p>
            </div>

            <div>
              <label htmlFor="notes" className="block text-sm font-semibold text-[#172C26] mb-1.5">
                Purpose or Reference Note (Optional)
              </label>
              <input
                id="notes"
                type="text"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#E8E8DF] rounded-lg focus:outline-none focus:border-[#174D3A] focus:ring-2 focus:ring-[#174D3A]/15"
                placeholder="e.g. Official transcript pickup"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                maxLength={FIELD_LIMITS.NOTES_MAX}
              />
            </div>

            {formError && (
              <div className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-800 rounded-lg p-3 text-sm">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{formError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] transition-colors cursor-pointer disabled:opacity-60"
            >
              <Ticket className="w-4 h-4" />
              {submitting ? 'Issuing Digital Token...' : 'Get Digital Token'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
