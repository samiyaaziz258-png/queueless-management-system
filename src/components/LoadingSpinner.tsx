import React from 'react';

export const LoadingSpinner: React.FC<{ label?: string }> = ({
  label = 'Loading...',
}) => (
  <div className="flex flex-col items-center justify-center gap-3 py-14 px-4 text-slate-500">
    <div
      className="w-6 h-6 rounded-full border-2 border-slate-200 border-t-[#14857C] animate-spin"
      aria-hidden="true"
    />
    <span className="text-sm font-medium">{label}</span>
  </div>
);
