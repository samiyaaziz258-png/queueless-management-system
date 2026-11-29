import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { getReadableErrorMessage } from '../lib/firestoreError';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <div className="flex items-center gap-3 mb-3">
              <AlertCircle className="w-6 h-6 text-red-600 shrink-0" />
              <h2 className="text-lg font-semibold text-[#0F223D]">
                Something went wrong
              </h2>
            </div>
            <p className="text-sm text-slate-600 mb-5">
              {getReadableErrorMessage(
                this.state.error,
                'An unexpected application error occurred.'
              )}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F223D] rounded-lg hover:bg-[#173154] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Reload QueueLess
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
