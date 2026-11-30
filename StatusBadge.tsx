import React from 'react';
import {
  CheckCircle2,
  Clock,
  PauseCircle,
  PlayCircle,
  XCircle,
} from 'lucide-react';
import { QueueEntryStatus } from '../types/queue';

const STATUS_MAP: Record<
  QueueEntryStatus,
  { label: string; classes: string; icon: React.ReactNode }
> = {
  waiting: {
    label: 'Waiting',
    classes: 'bg-[#FFF0E1] text-[#C95D20] border-[#E97828]/30',
    icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
  },
  serving: {
    label: 'Now Serving',
    classes: 'bg-[#EAF2E9] text-[#174D3A] border-[#39745A]/30',
    icon: <PlayCircle className="w-3.5 h-3.5 shrink-0" />,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-[#174D3A] text-white border-[#174D3A]',
    icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
  },
  skipped: {
    label: 'Skipped',
    classes: 'bg-[#FFF0E1] text-[#172C26] border-[#E97828]/40',
    icon: <PauseCircle className="w-3.5 h-3.5 shrink-0" />,
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'bg-red-50 text-red-800 border-red-200',
    icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
  },
};

export const StatusBadge: React.FC<{ status: QueueEntryStatus }> = ({ status }) => {
  const cfg = STATUS_MAP[status] ?? {
    label: status,
    classes: 'bg-[#F7F4ED] text-[#172C26] border-[#E8E8DF]',
    icon: null,
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-semibold border whitespace-nowrap shrink-0 ${cfg.classes}`}
    >
      {cfg.icon}
      {cfg.label}
    </span>
  );
};
