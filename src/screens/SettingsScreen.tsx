import React, { useEffect, useRef, useState } from 'react';
import { Download, Upload, Trash2, Database, Eye, EyeOff, KeyRound } from 'lucide-react';
import { PWAInstallButton } from '../components/PWAInstallButton.tsx';
import { useLaunchpad } from '../context/LaunchpadContext.tsx';
import { validateBackupPayload } from '../logic/index.ts';
import type { LaunchpadBackup } from '../logic/types.ts';

export const SettingsScreen: React.FC = () => {
  const {
    projects,
    logs,
    ideas,
    reviews,
    todayDate,
    geminiApiKey,
    saveGeminiApiKey,
    removeGeminiApiKey,
    exportBackup,
    importBackup,
    wipeAllData,
    seedDevData,
  } = useLaunchpad();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [apiKeyDraft, setApiKeyDraft] = useState(geminiApiKey);
  const [showApiKey, setShowApiKey] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingImport, setPendingImport] = useState<LaunchpadBackup | null>(null);
  const [clearStep, setClearStep] = useState<0 | 1>(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setApiKeyDraft(geminiApiKey);
  }, [geminiApiKey]);

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);
    setBusy(true);
    try {
      const saved = await saveGeminiApiKey(apiKeyDraft);
      setStatusMessage(
        saved
          ? 'Gemini API key saved to IndexedDB on this device.'
          : 'Gemini API key removed from this device.'
      );
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save API key.');
    } finally {
      setBusy(false);
    }
  };

  const handleClearApiKey = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setBusy(true);
    try {
      await removeGeminiApiKey();
      setApiKeyDraft('');
      setStatusMessage('Gemini API key removed from this device.');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to remove API key.');
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      const data = await exportBackup();
      const json = JSON.stringify(data, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `launchpad-backup-${todayDate}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setStatusMessage('Backup JSON exported.');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to export backup.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setErrorMessage(null);
    setStatusMessage(null);
    setPendingImport(null);

    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed: unknown = JSON.parse(text);
      const result = validateBackupPayload(parsed);
      if (!result.valid) {
        setErrorMessage(result.error);
        return;
      }
      setPendingImport(result.data);
    } catch {
      setErrorMessage('Selected file is not valid JSON.');
    }
  };

  const handleConfirmImport = async () => {
    if (!pendingImport) return;
    setBusy(true);
    setErrorMessage(null);
    try {
      await importBackup(pendingImport);
      setPendingImport(null);
      setStatusMessage('Backup imported and local database replaced.');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmClear = async () => {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await wipeAllData();
      setClearStep(0);
      setStatusMessage('All local data cleared.');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to clear data.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedData = async () => {
    setBusy(true);
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await seedDevData();
      setStatusMessage('3 weeks of sample logs and test records loaded.');
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to seed data.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="border-b border-[#222733] pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-slate-100">Settings</h1>
        <p className="mt-1 text-xs text-slate-400">
          All records are stored locally in your browser&apos;s IndexedDB.
        </p>
      </header>

      {statusMessage && (
        <div
          role="status"
          className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-sm text-amber-200"
        >
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-500/40 bg-red-950/30 px-4 py-3 text-sm text-red-300"
        >
          {errorMessage}
        </div>
      )}

      {/* Local Storage Summary + Install */}
      <section className="rounded-xl border border-[#222733] bg-[#13161D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Local Store Summary</h2>
          <p className="mt-1 text-xs font-mono tabular-nums text-slate-400">
            {projects.length} projects · {logs.length} logs · {ideas.length} ideas ·{' '}
            {reviews.length} reviews
          </p>
        </div>
        <PWAInstallButton />
      </section>

      {/* Gemini API Key (Device-local IndexedDB) */}
      <section className="rounded-xl border border-[#222733] bg-[#13161D] p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">Gemini API Key</h2>
            <p className="mt-1 text-xs text-slate-400">
              Stored only in IndexedDB on this device and used directly from your browser for Weekly Reviews. Never included in JSON backups or builds.
            </p>
          </div>
          <span
            className={`text-xs font-mono shrink-0 ${
              geminiApiKey ? 'text-amber-400' : 'text-slate-500'
            }`}
          >
            {geminiApiKey ? 'Saved on device' : 'Not set'}
          </span>
        </div>

        <form onSubmit={(e) => void handleSaveApiKey(e)} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type={showApiKey ? 'text' : 'password'}
              value={apiKeyDraft}
              onChange={(e) => setApiKeyDraft(e.target.value)}
              placeholder="Paste your Gemini API key"
              aria-label="Gemini API key"
              autoComplete="off"
              spellCheck={false}
              className="w-full min-h-[42px] rounded-lg border border-[#222733] bg-[#0B0D11] pl-9 pr-11 py-2 text-sm font-mono text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-amber-500"
            />
            <button
              type="button"
              onClick={() => setShowApiKey((prev) => !prev)}
              aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
              className="absolute right-1 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center rounded-md text-slate-400 hover:text-slate-100"
            >
              {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              disabled={busy || apiKeyDraft.trim() === geminiApiKey}
              className="min-h-[42px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              Save key
            </button>
            {geminiApiKey && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleClearApiKey()}
                className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[#2A303E] bg-[#0B0D11] text-xs font-medium text-slate-300 hover:bg-[#191D26] hover:text-red-300 transition-colors whitespace-nowrap"
              >
                Remove
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Export & Import */}
      <section className="rounded-xl border border-[#222733] bg-[#13161D] p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Backup &amp; Restore</h2>
          <p className="mt-1 text-xs text-slate-400">
            Export a JSON snapshot or restore from a previous backup. Importing validates the schema before overwriting local records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExport()}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-[#2A303E] bg-[#0B0D11] text-xs font-medium text-slate-200 hover:bg-[#191D26] transition-colors flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON Backup</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-[#2A303E] bg-[#0B0D11] text-xs font-medium text-slate-200 hover:bg-[#191D26] transition-colors flex items-center gap-2"
          >
            <Upload className="w-4 h-4" />
            <span>Import JSON Backup</span>
          </button>
        </div>

        {pendingImport && (
          <div className="rounded-lg border border-amber-500/40 bg-[#0B0D11] p-4 space-y-3">
            <div className="text-sm font-medium text-slate-100">
              Confirm backup overwrite
            </div>
            <p className="text-xs font-mono tabular-nums text-slate-300">
              Ready to restore {pendingImport.projects.length} projects,{' '}
              {pendingImport.logs.length} logs, {pendingImport.ideas.length} ideas,{' '}
              {pendingImport.focuses.length} daily focuses, and{' '}
              {pendingImport.reviews.length} reviews. This replaces all current data.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmImport()}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-amber-500 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors"
              >
                Overwrite &amp; Import
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setPendingImport(null)}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#222733] text-xs font-medium text-slate-300 hover:bg-[#191D26]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Dev-only Seed Data */}
      {import.meta.env.DEV && (
        <section className="rounded-xl border border-[#222733] bg-[#13161D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Development Sample Data
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Dev-only helper: populates 3 weeks of realistic sample logs, projects, locked/unlocked ideas, and one past review.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSeedData()}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-[#2A303E] bg-[#0B0D11] text-xs font-medium text-slate-200 hover:bg-[#191D26] transition-colors flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Database className="w-4 h-4" />
            <span>Seed 3-week sample data</span>
          </button>
        </section>
      )}

      {/* Clear All Data (Double Confirmation) */}
      <section className="rounded-xl border border-red-500/30 bg-[#13161D] p-5 space-y-3">
        <div>
          <h2 className="text-sm font-semibold text-red-400">Clear All Data</h2>
          <p className="mt-1 text-xs text-slate-400">
            Permanently remove every project, log, idea, daily focus, and review from this device.
          </p>
        </div>

        {clearStep === 0 ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => setClearStep(1)}
            className="min-h-[42px] px-4 py-2 rounded-lg border border-red-500/40 bg-red-500/10 text-xs font-medium text-red-300 hover:bg-red-500/20 transition-colors flex items-center gap-2"
          >
            <Trash2 className="w-4 h-4" />
            <span>Clear all data</span>
          </button>
        ) : (
          <div className="rounded-lg border border-red-500/40 bg-red-950/25 p-4 space-y-3">
            <p className="text-xs text-red-200">
              Second confirmation: this action cannot be undone unless you exported a JSON backup.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleConfirmClear()}
                className="min-h-[40px] px-4 py-2 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-500 transition-colors"
              >
                {busy ? 'Clearing...' : 'Confirm Permanent Erase'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => setClearStep(0)}
                className="min-h-[40px] px-3.5 py-2 rounded-lg border border-[#222733] text-xs font-medium text-slate-300 hover:bg-[#191D26]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
