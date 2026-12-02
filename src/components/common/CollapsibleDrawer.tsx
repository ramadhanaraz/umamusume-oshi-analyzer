'use client';

import React, { useEffect, useState } from 'react';

interface CollapsibleDrawerProps {
  isOpen: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Smooth CSS grid-rows-[0fr] -> grid-rows-[1fr] height transition drawer.
 * Lazily mounts children on open and unmounts after collapse completes so large lists
 * (e.g. 160+ Database cards) stay lightweight while keeping silky 200ms transitions.
 */
export const CollapsibleDrawer: React.FC<CollapsibleDrawerProps> = ({
  isOpen,
  children,
  className = '',
}) => {
  const [shouldRender, setShouldRender] = useState(isOpen);
  const [expanded, setExpanded] = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setShouldRender(true);
      const raf =
        typeof requestAnimationFrame === 'function'
          ? requestAnimationFrame(() => setExpanded(true))
          : null;
      if (raf === null) setExpanded(true);
      return () => {
        if (raf !== null && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(raf);
        }
      };
    } else {
      setExpanded(false);
      const timer = setTimeout(() => setShouldRender(false), 200);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!shouldRender) return null;

  return (
    <div
      className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
        expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
      } ${className}`}
    >
      <div className="overflow-hidden min-h-0">{children}</div>
    </div>
  );
};
