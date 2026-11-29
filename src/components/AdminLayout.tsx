import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Layers,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Settings,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const AdminLayout: React.FC = () => {
  const { adminProfile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileNav, setMobileNav] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-[#14857C] text-white'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`;

  const navItems = (
    <>
      <NavLink to="/admin" end className={navLinkClass} onClick={() => setMobileNav(false)}>
        <LayoutDashboard className="w-4 h-4 shrink-0" />
        Dashboard
      </NavLink>
      <NavLink to="/admin/queues" className={navLinkClass} onClick={() => setMobileNav(false)}>
        <ListOrdered className="w-4 h-4 shrink-0" />
        Queue Management
      </NavLink>
      <NavLink to="/admin/services" className={navLinkClass} onClick={() => setMobileNav(false)}>
        <Settings className="w-4 h-4 shrink-0" />
        Service Management
      </NavLink>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F7F8FA] grid grid-cols-1 lg:grid-cols-[256px_1fr]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#0A1628] text-slate-300 p-4">
        <div>
          <Link
            to="/admin"
            className="flex items-center gap-2.5 text-white font-bold text-base px-2 pt-1 pb-6 whitespace-nowrap"
          >
            <span className="w-8 h-8 rounded-lg bg-[#14857C] inline-flex items-center justify-center">
              <Layers className="w-4 h-4 text-white" />
            </span>
            QueueLess Admin
          </Link>
          <nav className="flex flex-col gap-1" aria-label="Admin sidebar">
            {navItems}
          </nav>
        </div>

        <div className="border-t border-white/10 pt-4">
          <div className="px-2 pb-3 text-xs">
            <div className="text-white font-semibold truncate">
              {adminProfile?.displayName || user?.displayName || 'Administrator'}
            </div>
            <div className="text-slate-400 truncate">{user?.email}</div>
          </div>
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            <ExternalLink className="w-4 h-4 shrink-0" />
            Public Portal
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-white/10 hover:text-white transition-colors cursor-pointer text-left"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex flex-col min-w-0">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between bg-[#0A1628] text-white px-5 py-3.5">
          <Link to="/admin" className="flex items-center gap-2 font-bold text-base">
            <Layers className="w-4 h-4 text-teal-300" />
            QueueLess Admin
          </Link>
          <button
            type="button"
            onClick={() => setMobileNav((v) => !v)}
            className="p-1.5 rounded-lg text-slate-200 hover:bg-white/10 cursor-pointer"
            aria-label="Toggle admin navigation"
          >
            {mobileNav ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileNav && (
          <div className="lg:hidden bg-[#0F223D] px-4 py-3 flex flex-col gap-1">
            {navItems}
            <Link
              to="/"
              onClick={() => setMobileNav(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-white/10"
            >
              <ExternalLink className="w-4 h-4" />
              Public Portal
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-white/10 text-left cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        )}

        <main className="flex-1 p-5 md:p-8 max-w-6xl w-full">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
