import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../context/useOnlineStatus.ts';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed top-3 right-3 z-50 flex items-center gap-2 rounded-lg border border-amber-500/40 bg-[#13161D] px-3 py-1.5 text-xs font-medium text-amber-300 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" />
      <span>Offline mode — local storage active</span>
    </div>
  );
};
