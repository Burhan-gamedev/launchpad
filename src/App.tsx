import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarCheck,
  FileText,
  FolderKanban,
  Lightbulb,
  Settings,
} from 'lucide-react';
import { OfflineIndicator } from './components/OfflineIndicator.tsx';
import { PWAInstallButton } from './components/PWAInstallButton.tsx';
import {
  LaunchpadProvider,
  useLaunchpad,
  type ScreenId,
} from './context/LaunchpadContext.tsx';
import { ParkingLotScreen } from './screens/ParkingLotScreen.tsx';
import { ProjectsScreen } from './screens/ProjectsScreen.tsx';
import { SettingsScreen } from './screens/SettingsScreen.tsx';
import { TodayScreen } from './screens/TodayScreen.tsx';
import { WeeklyReviewScreen } from './screens/WeeklyReviewScreen.tsx';

interface NavItem {
  id: ScreenId;
  label: string;
  mobileLabel: string;
  shortcut?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'today', label: 'Today', mobileLabel: 'Today', shortcut: '1', icon: CalendarCheck },
  { id: 'projects', label: 'Projects', mobileLabel: 'Projects', shortcut: '2', icon: FolderKanban },
  { id: 'parking', label: 'Parking Lot', mobileLabel: 'Parking', shortcut: '3', icon: Lightbulb },
  { id: 'review', label: 'Weekly Review', mobileLabel: 'Review', shortcut: '4', icon: FileText },
  { id: 'settings', label: 'Settings', mobileLabel: 'Settings', shortcut: '5', icon: Settings },
];

const LaunchpadShell: React.FC = () => {
  const { isReady } = useLaunchpad();
  const [screen, setScreen] = useState<ScreenId>('today');

  const quickLogInputRef = useRef<HTMLInputElement | null>(null);
  const ideaTitleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target.isContentEditable
        ) {
          return;
        }
      }

      if (e.key === '1') {
        e.preventDefault();
        setScreen('today');
      } else if (e.key === '2') {
        e.preventDefault();
        setScreen('projects');
      } else if (e.key === '3') {
        e.preventDefault();
        setScreen('parking');
      } else if (e.key === '4') {
        e.preventDefault();
        setScreen('review');
      } else if (e.key === '5') {
        e.preventDefault();
        setScreen('settings');
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setScreen('today');
        window.requestAnimationFrame(() => {
          quickLogInputRef.current?.focus();
        });
      } else if (e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setScreen('parking');
        window.requestAnimationFrame(() => {
          ideaTitleInputRef.current?.focus();
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-[100dvh] bg-[#0B0D11] text-[#F1F5F9] flex flex-col md:flex-row">
      <OfflineIndicator />

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:flex-col md:w-60 md:shrink-0 border-r border-[#222733] bg-[#0B0D11] sticky top-0 h-[100dvh]">
        <div className="px-5 py-5 flex items-center gap-2.5 border-b border-[#222733]">
          <svg
            className="w-6 h-6 shrink-0"
            viewBox="0 0 512 512"
            fill="none"
            aria-hidden="true"
          >
            <rect width="512" height="512" rx="112" fill="#13161D" />
            <rect x="24" y="24" width="464" height="464" rx="92" stroke="#222733" strokeWidth="16" />
            <path
              d="M160 352L352 160M352 160H216M352 160V296"
              stroke="#F59E0B"
              strokeWidth="42"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M128 384H240"
              stroke="#94A3B8"
              strokeWidth="28"
              strokeLinecap="round"
            />
          </svg>
          <span className="text-base font-bold tracking-tight text-slate-100 whitespace-nowrap">
            Launchpad
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`w-full min-h-[42px] px-3 py-2 rounded-lg flex items-center justify-between gap-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-[#13161D] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.shortcut && (
                  <kbd className="text-[11px] font-mono text-slate-500">{item.shortcut}</kbd>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#222733] space-y-3">
          <PWAInstallButton compact />
          <div className="space-y-1 text-[11px] font-mono text-slate-500">
            <div className="flex items-center justify-between">
              <span>New log</span>
              <kbd className="text-slate-400">n</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span>Park idea</span>
              <kbd className="text-slate-400">i</kbd>
            </div>
            <div className="flex items-center justify-between">
              <span>Switch view</span>
              <kbd className="text-slate-400">1-4</kbd>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 pb-24 md:pb-12">
        <div className="mx-auto max-w-5xl px-4 sm:px-8 py-6 sm:py-8">
          {!isReady ? (
            <div className="py-12 text-sm text-slate-500 font-mono">Loading workspace...</div>
          ) : (
            <>
              {screen === 'today' && (
                <TodayScreen
                  quickLogInputRef={quickLogInputRef}
                  onNavigate={setScreen}
                />
              )}
              {screen === 'projects' && <ProjectsScreen />}
              {screen === 'parking' && (
                <ParkingLotScreen ideaTitleInputRef={ideaTitleInputRef} />
              )}
              {screen === 'review' && <WeeklyReviewScreen onNavigate={setScreen} />}
              {screen === 'settings' && <SettingsScreen />}
            </>
          )}
        </div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-[#222733] bg-[#0B0D11]/95 backdrop-blur-md pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default function App() {
  return (
    <LaunchpadProvider>
      <LaunchpadShell />
    </LaunchpadProvider>
  );
}
