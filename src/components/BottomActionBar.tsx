import React from 'react';

interface BottomActionBarProps {
  children: React.ReactNode;
}

/**
 * Fixed bottom action bar anchored cleanly in the mobile thumb zone
 * with iOS safe-area-inset-bottom support.
 */
export const BottomActionBar: React.FC<BottomActionBarProps> = ({ children }) => {
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 px-3 pt-2.5"
      style={{ paddingBottom: 'max(12px, env(safe-area-inset-bottom))' }}
    >
      <div className="max-w-xl mx-auto w-full">{children}</div>
    </div>
  );
};
