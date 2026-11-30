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
      <section className="bg-white border border-[#E8E8DF] rounded-2xl shadow-xs p-7 md:p-11 grid grid-cols-1 lg:grid-cols-[1.25fr_0.9fr] gap-8 items-stretch">
        <div className="flex flex-col justify-center">
          <p className="text-xs font-semibold tracking-wide text-[#39745A] mb-3">
            Real-Time Digital Queue Platform
          </p>
          <h1 className="text-3xl md:text-5xl font-bold tracking-tight text-[#172C26] leading-[1.12] mb-4">
            Your turn, without the wait.
          </h1>
          <p className="text-base text-[#6B7771] max-w-xl mb-7 leading-relaxed">
            Join service queues remotely, receive a unique digital token with a private tracking
            reference, and monitor live counter progress from your phone or desktop—no customer
            account required.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/services"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] active:bg-[#C95D20] transition-colors whitespace-nowrap shrink-0 shadow-xs"
            >
              Join a Queue <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/track"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#172C26] bg-white border border-[#E8E8DF] rounded-lg hover:bg-[#F7F4ED] transition-colors whitespace-nowrap shrink-0"
            >
              Track My Ticket
            </Link>
          </div>
        </div>

        {/* Live Snapshot Banner — Deep Forest Green */}
        <div className="bg-[#174D3A] text-white rounded-xl p-6 md:p-7 flex flex-col justify-between gap-6">
          <div className="flex items-center justify-between text-xs text-white/80 border-b border-white/15 pb-3.5">
            <span className="font-semibold tracking-wide">Live Queue Snapshot</span>
            <span className="text-[#FFF0E1] font-medium">Real-Time Sync</span>
          </div>

          <div>
            <div className="text-xs text-white/75 mb-1">Open Service Counters</div>
            <div className="text-4xl font-bold font-mono tabular-nums text-[#FFF0E1]">
              {activeServices.length}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/15">
            <div className="bg-[#123B2E] rounded-lg p-3.5">
              <div className="text-xs text-white/75">Customers Waiting</div>
              <div className="text-2xl font-bold font-mono tabular-nums mt-0.5 text-white">
                {totalWaiting}
              </div>
            </div>
            <div className="bg-[#123B2E] rounded-lg p-3.5">
              <div className="text-xs text-white/75">Tickets Served</div>
              <div className="text-2xl font-bold font-mono tabular-nums mt-0.5 text-white">
                {totalServed}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#172C26]">How QueueLess works</h2>
          <p className="text-sm text-[#6B7771] mt-1">
            Three straightforward steps from check-in to counter service.
          </p>
        </div>

        <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E8E8DF]">
          <div className="p-6">
            <div className="text-xs font-semibold text-[#E97828] mb-2">01. Choose Service</div>
            <h3 className="text-base font-semibold text-[#172C26] mb-1.5">
              Pick an active counter
            </h3>
            <p className="text-sm text-[#6B7771] leading-relaxed">
              Browse available services across clinics, universities, banks, and public offices
              with live waiting counts and estimated wait times.
            </p>
          </div>

          <div className="p-6">
            <div className="text-xs font-semibold text-[#39745A] mb-2">02. Get Token</div>
            <h3 className="text-base font-semibold text-[#172C26] mb-1.5">
              Atomic token &amp; private reference
            </h3>
            <p className="text-sm text-[#6B7771] leading-relaxed">
              Enter your name to receive a unique sequential token (e.g., Q-001) and a private
              tracking reference only you can access.
            </p>
          </div>

          <div className="p-6">
            <div className="text-xs font-semibold text-[#174D3A] mb-2">03. Track Live</div>
            <h3 className="text-base font-semibold text-[#172C26] mb-1.5">
              Follow counter updates
            </h3>
            <p className="text-sm text-[#6B7771] leading-relaxed">
              Watch the currently serving token and your exact queue position update in real time
              until your turn is called.
            </p>
          </div>
        </div>
      </section>

      {/* Supported Sectors */}
      <section>
        <div className="mb-5">
          <h2 className="text-xl font-bold text-[#172C26]">Built for service organizations</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-5">
            <div className="w-9 h-9 rounded-lg bg-[#EAF2E9] text-[#174D3A] flex items-center justify-center mb-3">
              <GraduationCap className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-[#172C26] mb-1">Universities</h3>
            <p className="text-sm text-[#6B7771]">
              Registrar desks, admissions, and student financial aid advising.
            </p>
          </div>

          <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-5">
            <div className="w-9 h-9 rounded-lg bg-[#FFF0E1] text-[#C95D20] flex items-center justify-center mb-3">
              <Stethoscope className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-[#172C26] mb-1">Clinics</h3>
            <p className="text-sm text-[#6B7771]">
              Outpatient triage, consultations, lab intake, and pharmacy pickup.
            </p>
          </div>

          <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-5">
            <div className="w-9 h-9 rounded-lg bg-[#EAF2E9] text-[#174D3A] flex items-center justify-center mb-3">
              <Landmark className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-[#172C26] mb-1">Banks</h3>
            <p className="text-sm text-[#6B7771]">
              Teller services, account opening, and personal loan consultations.
            </p>
          </div>

          <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-5">
            <div className="w-9 h-9 rounded-lg bg-[#FFF0E1] text-[#C95D20] flex items-center justify-center mb-3">
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-[#172C26] mb-1">Public Offices</h3>
            <p className="text-sm text-[#6B7771]">
              Permit counters, licensing desks, and citizen support offices.
            </p>
          </div>
        </div>
      </section>

      {/* Privacy Strip */}
      <section className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-[#EAF2E9] text-[#174D3A] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-semibold text-[#172C26] text-sm">
              Customer privacy protected by default
            </div>
            <div className="text-sm text-[#6B7771]">
              Other customers&apos; names and private tracking credentials are never exposed to
              the public.
            </div>
          </div>
        </div>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] transition-colors whitespace-nowrap shrink-0"
        >
          <Ticket className="w-4 h-4" /> Browse Services
        </Link>
      </section>
    </div>
  );
};
