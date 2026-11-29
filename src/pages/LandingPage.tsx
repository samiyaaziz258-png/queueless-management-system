import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  GraduationCap,
  Landmark,
  ShieldCheck,
  Stethoscope,
  Ticket,
} from 'lucide-react';
import { subscribeActiveServices } from '../services/serviceManagementService';
import { QueueService } from '../types/queue';

export const LandingPage: React.FC = () => {
  const [services, setServices] = useState<QueueService[]>([]);

  useEffect(() => {
    const unsub = subscribeActiveServices(setServices, () => {
      // Gracefully keep 0 count if unavailable
    });
    return () => unsub();
  }, []);

  const activeServices = services.filter((s) => s.isActive);
  const totalWaiting = activeServices.reduce((sum, s) => sum + (s.waitingCount || 0), 0);
  const totalServed = services.reduce((sum, s) => sum + (s.completedTodayCount || 0), 0);

  return (
    <div className="space-y-10">
      {/* Hero Split */}
      <section className="bg-white border border-slate-200 rounded-2xl p-7 md:p-11 grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-8 items-stretch">
        <div className="flex flex-col justify-center">
          <p className="text-xs font-semibold tracking-wide text-[#0F6B64] mb-3">
            Real-Time Digital Queue Platform
          </p>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-[#0A1628] leading-[1.12] mb-4">
            Your turn, without the wait.
          </h1>
          <p className="text-base text-slate-600 max-w-xl mb-7 leading-relaxed">
            Join service queues remotely, receive a unique digital token with a private tracking
            reference, and monitor live counter progress from your phone or desktop—no customer
            account required.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0F223D] rounded-lg hover:bg-[#173154] transition-colors whitespace-nowrap shrink-0"
            >
              Join a Queue <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/track"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0F223D] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
            >
              Track My Ticket
            </Link>
          </div>
        </div>

        {/* Live Snapshot Panel */}
        <div className="bg-[#0F223D] text-white rounded-xl p-6 md:p-7 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between text-xs text-slate-300 border-b border-white/10 pb-3.5">
            <span className="font-semibold tracking-wide">Live Queue Snapshot</span>
            <span className="text-teal-300 font-medium">Firestore Real-Time</span>
          </div>

          <div>
            <div className="text-xs text-slate-300 mb-1">Open Service Counters</div>
            <div className="text-4xl font-bold font-mono tabular-nums text-teal-300">
              {activeServices.length}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/10">
            <div>
              <div className="text-xs text-slate-400">Customers Waiting</div>
              <div className="text-2xl font-bold font-mono tabular-nums mt-0.5">
                {totalWaiting}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Tickets Served</div>
              <div className="text-2xl font-bold font-mono tabular-nums mt-0.5">
                {totalServed}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works — Editorial Numbering */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#0F223D]">
            How QueueLess works
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Three straightforward steps from check-in to counter service.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
          <div className="p-6">
            <div className="text-xs font-semibold text-[#0F6B64] mb-2">01. Choose Service</div>
            <h3 className="text-base font-semibold text-[#0F223D] mb-1.5">
              Pick an active counter
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Browse available services across clinics, universities, banks, and public offices
              with live waiting counts and estimated wait times.
            </p>
          </div>

          <div className="p-6">
            <div className="text-xs font-semibold text-[#0F6B64] mb-2">02. Get Token</div>
            <h3 className="text-base font-semibold text-[#0F223D] mb-1.5">
              Atomic token &amp; private reference
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Enter your name to receive a unique sequential token (e.g., Q-001) and a private
              tracking reference only you can access.
            </p>
          </div>

          <div className="p-6">
            <div className="text-xs font-semibold text-[#0F6B64] mb-2">03. Track Live</div>
            <h3 className="text-base font-semibold text-[#0F223D] mb-1.5">
              Follow counter updates
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Watch the currently serving token and your exact queue position update in real time
              until your turn is called.
            </p>
          </div>
        </div>
      </section>

      {/* Supported Sectors */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#0F223D]">
            Built for service organizations
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <GraduationCap className="w-5 h-5 text-[#14857C] mb-3" />
            <h3 className="text-base font-semibold text-[#0F223D] mb-1">Universities</h3>
            <p className="text-sm text-slate-600">
              Registrar desks, admissions, and student financial aid advising.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <Stethoscope className="w-5 h-5 text-[#14857C] mb-3" />
            <h3 className="text-base font-semibold text-[#0F223D] mb-1">Clinics</h3>
            <p className="text-sm text-slate-600">
              Outpatient triage, consultations, lab intake, and pharmacy pickup.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <Landmark className="w-5 h-5 text-[#14857C] mb-3" />
            <h3 className="text-base font-semibold text-[#0F223D] mb-1">Banks</h3>
            <p className="text-sm text-slate-600">
              Teller services, account opening, and personal loan consultations.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <Building2 className="w-5 h-5 text-[#14857C] mb-3" />
            <h3 className="text-base font-semibold text-[#0F223D] mb-1">Public Offices</h3>
            <p className="text-sm text-slate-600">
              Permit counters, licensing desks, and citizen support offices.
            </p>
          </div>
        </div>
      </section>

      {/* Privacy Strip */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <ShieldCheck className="w-6 h-6 text-[#14857C] shrink-0 mt-0.5 sm:mt-0" />
          <div>
            <div className="font-semibold text-[#0F223D] text-sm">
              Customer privacy protected by default
            </div>
            <div className="text-sm text-slate-600">
              Other customers&apos; names and private tracking credentials are never exposed to
              the public.
            </div>
          </div>
        </div>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#14857C] rounded-lg hover:bg-[#0F6B64] transition-colors whitespace-nowrap shrink-0"
        >
          <Ticket className="w-4 h-4" /> Browse Services
        </Link>
      </section>
    </div>
  );
};
