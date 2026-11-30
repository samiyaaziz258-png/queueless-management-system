import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Layers, Menu, X } from 'lucide-react';

export const Layout: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F4ED] text-[#172C26]">
      <header className="bg-white border-b border-[#E8E8DF] sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-lg font-bold tracking-tight text-[#172C26] whitespace-nowrap shrink-0"
            onClick={() => setMobileOpen(false)}
          >
            <span className="w-8 h-8 rounded-lg bg-[#174D3A] text-white inline-flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </span>
            QueueLess
          </Link>

          {/* Zone 2: Concise Single-Line Nav Links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6B7771]"
            aria-label="Main navigation"
          >
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[#172C26] ${
                  isActive
                    ? 'text-[#174D3A] font-semibold underline underline-offset-8 decoration-2 decoration-[#E97828]'
                    : ''
                }`
              }
            >
              Home
            </NavLink>
            <NavLink
              to="/services"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[#172C26] ${
                  isActive
                    ? 'text-[#174D3A] font-semibold underline underline-offset-8 decoration-2 decoration-[#E97828]'
                    : ''
                }`
              }
            >
              Services
            </NavLink>
            <NavLink
              to="/track"
              className={({ isActive }) =>
                `whitespace-nowrap shrink-0 transition-colors hover:text-[#172C26] ${
                  isActive
                    ? 'text-[#174D3A] font-semibold underline underline-offset-8 decoration-2 decoration-[#E97828]'
                    : ''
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
              className="px-4 py-2 text-sm font-semibold text-white bg-[#174D3A] rounded-lg hover:bg-[#123B2E] transition-colors whitespace-nowrap shrink-0"
            >
              Admin Portal
            </Link>
          </div>

          <button
            type="button"
            className="md:hidden inline-flex items-center justify-center p-2 rounded-lg border border-[#E8E8DF] text-[#172C26] cursor-pointer"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#E8E8DF] bg-white px-5 py-3 flex flex-col gap-1">
            <NavLink
              to="/"
              end
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `px-3 py-2.5 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-[#EAF2E9] text-[#174D3A] font-semibold'
                    : 'text-[#6B7771] hover:bg-[#F7F4ED] hover:text-[#172C26]'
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
                  isActive
                    ? 'bg-[#EAF2E9] text-[#174D3A] font-semibold'
                    : 'text-[#6B7771] hover:bg-[#F7F4ED] hover:text-[#172C26]'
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
                  isActive
                    ? 'bg-[#EAF2E9] text-[#174D3A] font-semibold'
                    : 'text-[#6B7771] hover:bg-[#F7F4ED] hover:text-[#172C26]'
                }`
              }
            >
              Track Ticket
            </NavLink>
            <Link
              to="/admin/login"
              onClick={() => setMobileOpen(false)}
              className="mt-1 px-3 py-2.5 rounded-lg text-sm font-semibold text-white bg-[#174D3A] text-center"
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

      <footer className="bg-white border-t border-[#E8E8DF] py-6 text-sm text-[#6B7771]">
        <div className="max-w-6xl mx-auto px-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-semibold text-[#172C26]">QueueLess</span> — Your turn, without the
            wait.
          </div>
          <div className="flex items-center gap-6">
            <Link to="/services" className="hover:text-[#172C26] transition-colors">
              Services
            </Link>
            <Link to="/track" className="hover:text-[#172C26] transition-colors">
              Track Ticket
            </Link>
            <Link to="/admin/login" className="hover:text-[#172C26] transition-colors">
              Admin Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
