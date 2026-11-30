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
        <div className="min-h-screen bg-[#F7F4ED] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E8E8DF] rounded-xl p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <AlertCircle className="w-6 h-6 text-[#C95D20] shrink-0" />
              <h2 className="text-lg font-semibold text-[#172C26]">
                Something went wrong
              </h2>
            </div>
            <p className="text-sm text-[#6B7771] mb-5">
              {getReadableErrorMessage(
                this.state.error,
                'An unexpected application error occurred.'
              )}
            </p>
            <button
              type="button"
              onClick={() => window.location.assign(import.meta.env.BASE_URL || '/')}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#E97828] rounded-lg hover:bg-[#C95D20] transition-colors cursor-pointer"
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
