import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, LogIn, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { getReadableErrorMessage } from '../lib/firestoreError';

export const AdminLoginPage: React.FC = () => {
  const { signInWithGoogle, isAuthorizedAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && isAuthorizedAdmin) {
      navigate('/admin', { replace: true });
    }
  }, [authLoading, isAuthorizedAdmin, navigate]);

  const handleGoogleSignIn = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      navigate('/admin');
    } catch (err) {
      setError(getReadableErrorMessage(err, 'Unable to sign in with Google.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6B7771] hover:text-[#174D3A] mb-4 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" /> Back to QueueLess
      </Link>

      <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs p-6 md:p-7">
        <div className="flex items-center gap-3 mb-4">
          <span className="w-10 h-10 rounded-lg bg-[#174D3A] text-white inline-flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-xl font-bold text-[#172C26]">Administrator Sign In</h1>
            <p className="text-xs text-[#6B7771]">Protected by Firebase Authentication</p>
          </div>
        </div>

        <p className="text-sm text-[#6B7771] mb-6 leading-relaxed">
          Sign in with your authorized Google administrator account to manage service counters,
          call waiting customers, and update queue status in real time.
        </p>

        {error && (
          <div className="flex items-start gap-2.5 bg-[#FFF0E1] border border-[#E97828]/40 text-[#C95D20] rounded-lg p-3 text-sm mb-4">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={submitting || authLoading}
          className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] active:bg-[#B24F18] transition-colors cursor-pointer disabled:opacity-60 shadow-xs"
        >
          <LogIn className="w-4 h-4" />
          {submitting ? 'Signing In...' : 'Sign in with Google'}
        </button>

        <div className="mt-5 pt-4 border-t border-[#E8E8DF]">
          <p className="text-xs text-[#6B7771] leading-relaxed">
            Only verified administrators listed in{' '}
            <code className="font-mono text-[#172C26] bg-[#F7F4ED] px-1.5 py-0.5 rounded">
              adminProfiles
            </code>{' '}
            (or the project owner account) can access administrative routes.
          </p>
        </div>
      </div>
    </div>
  );
};
