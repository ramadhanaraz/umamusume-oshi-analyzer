'use client';

import React, { useEffect } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { ModalShell } from './ModalShell';

interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
  onConfirm: () => void;
  onClose: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Clear All Slots',
  cancelLabel = 'Cancel',
  variant = 'danger',
  onConfirm,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const getVariantStyles = () => {
    switch (variant) {
      case 'warning':
        return {
          border: 'border-amber-500/30 light:border-amber-200',
          iconBg:
            'bg-amber-500/10 light:bg-amber-100 border-amber-500/20 light:border-amber-300 text-amber-400 light:text-amber-700',
          btnBg:
            'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-amber-500/25',
          Icon: AlertTriangle,
        };
      case 'danger':
      default:
        return {
          border: 'border-rose-500/30 light:border-rose-200',
          iconBg:
            'bg-rose-500/10 light:bg-rose-100 border-rose-500/20 light:border-rose-300 text-rose-400 light:text-rose-700',
          btnBg:
            'bg-rose-600 hover:bg-rose-500 text-white shadow-rose-600/30',
          Icon: Trash2,
        };
    }
  };

  const { border, iconBg, btnBg, Icon } = getVariantStyles();

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={onClose}
      zIndexClass="z-[100]"
      role="alertdialog"
      ariaLabelledBy="confirm-modal-title"
      backdropClassName="bg-slate-950/60 light:bg-slate-900/40 backdrop-blur-sm p-4"
      panelClassName={`bg-slate-950/92 light:bg-white/95 backdrop-blur-2xl border ${border} rounded-3xl w-full max-w-md p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_28px_90px_rgba(0,0,0,0.75)] light:shadow-2xl space-y-5 relative select-none`}
    >
      {/* Close Button */}
      <button
        type="button"
        onClick={onClose}
        aria-label="Close dialog"
        className="absolute top-4 right-4 p-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] light:bg-slate-100 light:hover:bg-slate-200 border border-white/10 light:border-slate-200 text-slate-300 hover:text-white light:text-slate-600 light:hover:text-slate-900 transition-colors cursor-pointer"
        title="Close dialog"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Header Icon + Titles */}
      <div className="flex items-start gap-4">
        <div className={`p-3 rounded-2xl border backdrop-blur-md ${iconBg} shrink-0`}>
          <Icon className="w-6 h-6" />
        </div>
        <div className="space-y-1 min-w-0 pr-4">
          <h3
            id="confirm-modal-title"
            className="text-base font-black text-white light:text-slate-900"
          >
            {title}
          </h3>
          <p className="text-xs text-slate-300 light:text-slate-600 leading-relaxed">
            {description}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10 light:border-slate-200">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] light:bg-slate-100 light:hover:bg-slate-200 border border-white/15 light:border-slate-200 text-slate-200 hover:text-white light:text-slate-700 light:hover:text-slate-900 text-xs font-bold transition-all active:scale-95 cursor-pointer"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          data-keep-white={variant !== 'warning' ? 'true' : undefined}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold shadow-lg transition-all active:scale-95 cursor-pointer ${btnBg}`}
        >
          <Icon className="w-3.5 h-3.5" />
          <span>{confirmLabel}</span>
        </button>
      </div>
    </ModalShell>
  );
};