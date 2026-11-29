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
    classes: 'bg-sky-50 text-sky-800 border-sky-200',
    icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
  },
  serving: {
    label: 'Now Serving',
    classes: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    icon: <PlayCircle className="w-3.5 h-3.5 shrink-0" />,
  },
  completed: {
    label: 'Completed',
    classes: 'bg-teal-50 text-teal-800 border-teal-200',
    icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
  },
  skipped: {
    label: 'Skipped',
    classes: 'bg-amber-50 text-amber-800 border-amber-200',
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
    classes: 'bg-slate-100 text-slate-800 border-slate-200',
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
