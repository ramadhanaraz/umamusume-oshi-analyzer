'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';

export interface ModalShellProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  zIndexClass?: string;
  backdropClassName?: string;
  panelClassName?: string;
  panelStyle?: React.CSSProperties;
  panelRef?: React.Ref<HTMLDivElement>;
  role?: 'dialog' | 'alertdialog';
  ariaLabelledBy?: string;
  ariaLabel?: string;
}

/**
 * Shared full-viewport portaled modal shell with smooth Framer Motion
 * spring pop-in and 150ms pop-out transitions.
 */
export const ModalShell: React.FC<ModalShellProps> = ({
  isOpen,
  onClose,
  children,
  zIndexClass = 'z-[90]',
  backdropClassName = 'bg-black/55 light:bg-slate-900/35 backdrop-blur-md p-2.5 sm:p-4',
  panelClassName = '',
  panelStyle,
  panelRef,
  role = 'dialog',
  ariaLabelledBy,
  ariaLabel,
}) => {
  const [mounted, setMounted] = useState(
    () => typeof document !== 'undefined' && process.env.NODE_ENV === 'test'
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="modal-backdrop"
          data-modal-backdrop="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: 0.18, ease: 'easeOut' } }}
          exit={{ opacity: 0, transition: { duration: 0.16, ease: 'easeIn' } }}
          className={`fixed inset-0 ${zIndexClass} flex items-center justify-center overflow-y-auto ${backdropClassName}`}
          onClick={onClose}
          role={role}
          aria-modal="true"
          aria-labelledby={ariaLabelledBy}
          aria-label={ariaLabel}
        >
          <motion.div
            key="modal-panel"
            ref={panelRef}
            initial={{ opacity: 0, scale: 0.93, y: 14 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: 0,
              transition: { type: 'spring', stiffness: 460, damping: 30, mass: 0.8 },
            }}
            exit={{
              opacity: 0,
              scale: 0.95,
              y: 10,
              transition: { duration: 0.15, ease: 'easeIn' },
            }}
            onClick={(e) => e.stopPropagation()}
            style={panelStyle}
            className={panelClassName}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
};
