import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Layers, Menu, X } from 'lucide-react';

export const Layout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#0F223D] whitespace-nowrap shrink-0"
            onClick={() => setMobileOpen(false)}
          >
            <span className="w-8 h-8 rounded-lg bg-[#0F223D] text-white inline-flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </span>
            QueueLess
          </Link>

          {/* Zone 2: Concise Single-Line Nav Links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
            aria-label="Main navigation"
          >
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[#0F223D] ${
                  isActive ? 'text-[#0F6B64] font-semibold underline underline-offset-8 decoration-2' : ''
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/services"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[#0F223D] ${
                  isActive ? 'text-[#0F6B64] font-semibold underline underline-offset-8 decoration-2' : ''
                }`
              }
            >
              Services
            </NavLink>
            <NavLink
              to="/track"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[#0F223D] ${
                  isActive ? 'text-[#0F6B64] font-semibold underline underline-offset-8 decoration-2' : ''
                }`
              }
            >
              Track Ticket
            </NavLink>
          </nav>

          {/* Zone 3: Primary Action */}
          <div className="hidden md:flex items-center shrink-0">
            <Link
              to="/admin/login"
              className="px-4 py-2 text-sm font-semibold text-white bg-[#0F223D] rounded-lg hover:bg-[#173154] transition-colors whitespace-nowrap shrink-0"
            >
              Admin Portal
            </Link>
          </div>

          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center p-2 rounded-lg border border-slate-200 text-[#0F223D] cursor-pointer"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-5 py-3 flex flex-col gap-1">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-teal-50 text-[#0F6B64]' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/services"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-teal-50 text-[#0F6B64]' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              Services
            </NavLink>
            <NavLink
              to="/track"
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive ? 'bg-teal-50 text-[#0F6B64]' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              Track Ticket
            </NavLink>
            <Link
              to="/admin/login"
              onClick={() => setMobileOpen(false)}
              className="mt-1 px-3 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#0F223D] text-center"
            >
              Admin Portal
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1 py-8 md:py-10">
        <div className="max-w-6xl mx-auto px-5">
          <Outlet />
        </div>
      </main>

      <footer className="bg-white border-t border-slate-200 py-6 text-sm text-slate-500">
        <div className="max-w-6xl mx-auto px-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-semibold text-[#0F223D]">QueueLess</span> — Your turn, without the
            wait.
          </div>
          <div className="flex items-center gap-6">
            <Link to="/services" className="hover:text-[#0F223D] transition-colors">
              Services
            </Link>
            <Link to="/track" className="hover:text-[#0F223D] transition-colors">
              Track Ticket
            </Link>
            <Link to="/admin/login" className="hover:text-[#0F223D] transition-colors">
              Admin Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
