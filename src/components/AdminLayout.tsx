import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Layers,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  Menu,
  Settings,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const AdminLayout: React.FC = () => {
  const { adminProfile, user, signOut } = useAuth();
  const navigate = useNavigate();
  const [mobileNav, setMobileNav] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-[#E97828] text-white font-semibold shadow-xs'
        : 'text-white/90 hover:bg-[#123B2E] hover:text-white'
    }`;

  const navItems = (
    <>
      <NavLink to="/admin" end className={navLinkClass} onClick={() => setMobileNav(false)}>
        <LayoutDashboard className="w-4 h-4 text-white shrink-0" />
        Dashboard
      </NavLink>
      <NavLink to="/admin/queues" className={navLinkClass} onClick={() => setMobileNav(false)}>
        <ListOrdered className="w-4 h-4 text-white shrink-0" />
        Queue Management
      </NavLink>
      <NavLink to="/admin/services" className={navLinkClass} onClick={() => setMobileNav(false)}>
        <Settings className="w-4 h-4 text-white shrink-0" />
        Service Management
      </NavLink>
    </>
  );

  return (
    <div className="min-h-screen bg-[#F7F4ED] text-[#172C26] grid grid-cols-1 lg:grid-cols-[260px_1fr]">
      {/* Desktop Sidebar — Deep Forest Green */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#174D3A] text-white p-5">
        <div>
          <Link
            to="/admin"
            className="flex items-center gap-3 text-white font-bold text-lg px-2 pt-1 pb-7 whitespace-nowrap"
          >
            <span className="w-9 h-9 rounded-lg bg-[#E97828] inline-flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5 text-white" />
            </span>
            <span>QueueLess</span>
          </Link>
          <nav className="flex flex-col gap-1.5" aria-label="Admin sidebar">
            {navItems}
          </nav>
        </div>

        <div className="space-y-3 border-t border-white/15 pt-4">
          {/* Online Status Indicator */}
          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#123B2E] text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-white/90">
              {isOnline ? (
                <Wifi className="w-3.5 h-3.5 text-[#EAF2E9]" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-[#FFF0E1]" />
              )}
              {isOnline ? 'Online · Live Sync' : 'Offline Mode'}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                isOnline
                  ? 'bg-[#39745A] text-white'
                  : 'bg-[#C95D20] text-white'
              }`}
            >
              {isOnline ? 'Active' : 'Paused'}
            </span>
          </div>

          <div className="px-2 pb-1 text-xs">
            <div className="text-white font-semibold truncate">
              {adminProfile?.displayName || user?.displayName || 'Administrator'}
            </div>
            <div className="text-white/70 truncate">{user?.email}</div>
          </div>

          <div className="space-y-1">
            <Link
              to="/"
              className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-white/85 hover:bg-[#123B2E] hover:text-white transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-white shrink-0" />
              Public Portal
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-white/85 hover:bg-[#123B2E] hover:text-white transition-colors cursor-pointer text-left"
            >
              <LogOut className="w-4 h-4 text-white shrink-0" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex flex-col min-w-0">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between bg-[#174D3A] text-white px-5 py-3.5">
          <Link to="/admin" className="flex items-center gap-2.5 font-bold text-base">
            <span className="w-7 h-7 rounded-md bg-[#E97828] inline-flex items-center justify-center">
              <Layers className="w-4 h-4 text-white" />
            </span>
            QueueLess
          </Link>
          <button
            type="button"
            onClick={() => setMobileNav((v) => !v)}
            className="p-1.5 rounded-lg text-white hover:bg-[#123B2E] cursor-pointer"
            aria-label="Toggle admin navigation"
          >
            {mobileNav ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileNav && (
          <div className="lg:hidden bg-[#123B2E] px-4 py-3 flex flex-col gap-1.5">
            {navItems}
            <div className="border-t border-white/15 my-1 pt-2 flex items-center justify-between px-3 text-xs text-white/85">
              <span>{isOnline ? 'Online · Live Sync' : 'Offline Mode'}</span>
              <span className="font-semibold text-[#EAF2E9]">
                {isOnline ? 'Active' : 'Paused'}
              </span>
            </div>
            <Link
              to="/"
              onClick={() => setMobileNav(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-white/90 hover:bg-[#174D3A]"
            >
              <ExternalLink className="w-4 h-4 text-white" />
              Public Portal
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-white/90 hover:bg-[#174D3A] text-left cursor-pointer"
            >
              <LogOut className="w-4 h-4 text-white" />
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
