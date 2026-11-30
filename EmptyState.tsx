import React from 'react';

interface EmptyStateProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
}) => (
  <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-xs py-12 px-6 text-center flex flex-col items-center gap-2.5">
    <div className="w-12 h-12 rounded-full bg-[#EAF2E9] text-[#174D3A] flex items-center justify-center mb-1">
      {icon}
    </div>
    <h3 className="text-base font-semibold text-[#172C26]">{title}</h3>
    <p className="text-sm text-[#6B7771] max-w-md">{description}</p>
    {action && <div className="mt-3">{action}</div>}
  </div>
);
