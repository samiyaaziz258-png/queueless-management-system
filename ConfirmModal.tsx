import React from 'react';
import { AlertCircle } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Keep',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#123B2E]/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-white border border-[#E8E8DF] rounded-xl shadow-lg w-full max-w-md p-6">
        <div className="flex items-center gap-2.5 mb-2.5">
          <AlertCircle
            className={`w-5 h-5 shrink-0 ${
              variant === 'danger' ? 'text-[#C95D20]' : 'text-[#174D3A]'
            }`}
          />
          <h3 className="text-lg font-semibold text-[#172C26]">{title}</h3>
        </div>
        <p className="text-sm text-[#6B7771] mb-6 leading-relaxed">{message}</p>
        <div className="flex items-center justify-end gap-2.5">
          <button
            type="button"
            className="px-4 py-2 text-sm font-semibold text-[#172C26] bg-white border border-[#E8E8DF] rounded-lg hover:bg-[#F7F4ED] transition-colors cursor-pointer disabled:opacity-50"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`px-4 py-2 text-sm font-semibold text-white rounded-lg transition-colors cursor-pointer disabled:opacity-50 ${
              variant === 'danger'
                ? 'bg-[#C95D20] hover:bg-red-700'
                : 'bg-[#E97828] hover:bg-[#C95D20]'
            }`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
