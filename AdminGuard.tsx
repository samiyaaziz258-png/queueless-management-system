import React from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { LogOut, ShieldAlert } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';

export const AdminGuard: React.FC = () => {
  const { user, adminProfile, loading, isAuthorizedAdmin, signOut } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return <LoadingSpinner label="Verifying administrator credentials..." />;
  }

  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  if (!isAuthorizedAdmin) {
    return (
      <div className="max-w-lg mx-auto py-16 px-5">
        <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6">
          <div className="flex items-center gap-3 mb-3">
            <ShieldAlert className="w-6 h-6 text-[#C95D20] shrink-0" />
            <h2 className="text-lg font-semibold text-[#172C26]">
              Administrator Access Not Authorized
            </h2>
          </div>
          <p className="text-sm text-[#6B7771] mb-4 leading-relaxed">
            You are signed in as <strong className="text-[#172C26]">{user.email}</strong> (UID:{' '}
            <code className="font-mono text-xs bg-[#F7F4ED] px-1.5 py-0.5 rounded border border-[#E8E8DF]">
              {user.uid}
            </code>
            ), but this account does not have an active administrator profile.
          </p>
          {adminProfile && !adminProfile.isActive && (
            <div className="bg-[#FFF0E1] border border-[#E97828]/30 text-[#172C26] text-sm rounded-lg p-3 mb-4">
              This administrator profile is currently marked inactive.
            </div>
          )}
          <div className="flex flex-wrap gap-3 mt-5">
            <button
              type="button"
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#172C26] bg-white border border-[#E8E8DF] rounded-lg hover:bg-[#F7F4ED] cursor-pointer"
              onClick={async () => {
                await signOut();
                navigate('/admin/login');
              }}
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
            <button
              type="button"
              className="px-4 py-2 text-sm font-semibold text-[#6B7771] hover:text-[#172C26] cursor-pointer"
              onClick={() => navigate('/')}
            >
              Return to Public Site
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <Outlet />;
};
