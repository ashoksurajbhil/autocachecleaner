import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Check,
  ChevronDown,
  ChevronRight,
  Play,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Trash2,
  Wifi,
} from 'lucide-react';
import { AndroidProjectConfig, SimulatedApp, SimulatorLogEntry } from '../types/project';
import { INITIAL_SIMULATED_APPS } from '../data/androidProjectGenerator';

interface AndroidSimulatorProps {
  config: AndroidProjectConfig;
}

type ScreenState =
  | 'main'
  | 'settings_usage'
  | 'settings_accessibility'
  | 'android_app_info'
  | 'android_app_storage';

function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

function formatCacheSize(kb: number): string {
  if (kb === 0) return '0 B';
  if (kb < 1024) return `${kb.toLocaleString()} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export const AndroidSimulator: React.FC<AndroidSimulatorProps> = ({ config }) => {
  // Permission states
  const [usageGranted, setUsageGranted] = useState(false);
  const [notifGranted, setNotifGranted] = useState(false);
  const [accessibilityEnabled, setAccessibilityEnabled] = useState(false);

  // Foreground service & cache state
  const [monitorRunning, setMonitorRunning] = useState(false);
  const [fastMode, setFastMode] = useState(true);
  const [countdownSec, setCountdownSec] = useState(6);
  const [activeForegroundPkg, setActiveForegroundPkg] = useState(
    INITIAL_SIMULATED_APPS[0].packageName
  );
  const [selfCacheKb, setSelfCacheKb] = useState(148);
  const [totalClearedKb, setTotalClearedKb] = useState(0);
  const [lastActiveAppDisplay, setLastActiveAppDisplay] = useState('Waiting for cycle...');
  const [lastCheckDisplay, setLastCheckDisplay] = useState('Not started');
  const [notificationText, setNotificationText] = useState('Monitoring every 1 minute...');
  const [shadeOpen, setShadeOpen] = useState(false);

  // Apps & Assisted cleanup state
  const [apps, setApps] = useState<SimulatedApp[]>(INITIAL_SIMULATED_APPS);
  const [selectedPkg, setSelectedPkg] = useState<string>(INITIAL_SIMULATED_APPS[0].packageName);
  const [deviceLocale, setDeviceLocale] = useState<'en' | 'hi'>('en');
  const [screen, setScreen] = useState<ScreenState>('main');
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [isCleanupArmed, setIsCleanupArmed] = useState(false);
  const [autoClickTarget, setAutoClickTarget] = useState<'storage' | 'clear' | null>(null);
  const [targetAppForSettings, setTargetAppForSettings] = useState<SimulatedApp | null>(null);

  // Toast & Activity Logs
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [logs, setLogs] = useState<SimulatorLogEntry[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const automationTimersRef = useRef<number[]>([]);

  const effectiveInterval = fastMode ? 6 : Math.max(5, config.intervalSeconds);
  const intervalLabel = useMemo(() => {
    if (config.intervalSeconds === 60) return '1-Minute';
    if (config.intervalSeconds % 60 === 0) return `${config.intervalSeconds / 60}-Minute`;
    return `${config.intervalSeconds}-Second`;
  }, [config.intervalSeconds]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  };

  const addLog = (message: string, kind: SimulatorLogEntry['kind'] = 'system') => {
    setLogs((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: formatTimeNow(),
        message,
        kind,
      },
      ...prev.slice(0, 24),
    ]);
  };

  // Accumulate small self cache while service or app runs
  useEffect(() => {
    const id = window.setInterval(() => {
      setSelfCacheKb((prev) => Math.min(2048, prev + Math.floor(Math.random() * 14 + 4)));
    }, 3500);
    return () => window.clearInterval(id);
  }, []);

  // Execute one foreground monitor cycle
  const executeMonitorCycle = () => {
    const timeStr = formatTimeNow();
    const freedKb = selfCacheKb;
    setSelfCacheKb(0);
    setTotalClearedKb((prev) => prev + freedKb);
    setLastActiveAppDisplay(activeForegroundPkg);
    setLastCheckDisplay(`${timeStr} (Self Freed: ${freedKb} KB)`);
    setNotificationText(`Active: ${activeForegroundPkg} | Freed: ${freedKb} KB`);
    addLog(
      `[${timeStr}] Active: ${activeForegroundPkg} | Self Cache Freed: ${freedKb} KB`,
      'cycle'
    );
  };

  // Monitor countdown timer
  useEffect(() => {
    setCountdownSec(effectiveInterval);
  }, [effectiveInterval, monitorRunning]);

  useEffect(() => {
    if (!monitorRunning) return;
    const tick = window.setInterval(() => {
      setCountdownSec((prev) => {
        if (prev <= 1) {
          executeMonitorCycle();
          return effectiveInterval;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(tick);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [monitorRunning, effectiveInterval, activeForegroundPkg, selfCacheKb]);

  // Cleanup automation timers on unmount
  useEffect(() => {
    return () => {
      automationTimersRef.current.forEach((t) => window.clearTimeout(t));
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleToggleMonitor = () => {
    if (!monitorRunning) {
      if (!usageGranted) {
        showToast('Please grant Usage Access first!');
        return;
      }
      setMonitorRunning(true);
      setNotificationText(`Monitoring every ${config.intervalSeconds} seconds...`);
      addLog(`${intervalLabel} Monitor Service Started`, 'service');
      // Match CacheMonitorService onStartCommand immediate run
      window.setTimeout(() => {
        executeMonitorCycle();
      }, 250);
    } else {
      setMonitorRunning(false);
      setShadeOpen(false);
      addLog(`${intervalLabel} Monitor Service Stopped`, 'service');
    }
  };

  const handleManualSelfClean = () => {
    const timeStr = formatTimeNow();
    const freed = selfCacheKb;
    setSelfCacheKb(0);
    setTotalClearedKb((prev) => prev + freed);
    showToast(`Freed ${freed} KB`);
    addLog(`[${timeStr}] Manual Self-Clean: ${freed} KB freed`, 'manual');
  };

  const handleTriggerAssistedClear = () => {
    if (!accessibilityEnabled) {
      showToast('Please enable Accessibility Service first!');
      setScreen('settings_accessibility');
      return;
    }

    const app = apps.find((a) => a.packageName === selectedPkg);
    if (!app) return;

    automationTimersRef.current.forEach((t) => window.clearTimeout(t));
    automationTimersRef.current = [];

    const timeStr = formatTimeNow();
    addLog(`[${timeStr}] Triggered Assisted Clear for ${app.name} (${app.packageName})`, 'assisted');
    setTargetAppForSettings(app);
    setIsCleanupArmed(true);
    setScreen('android_app_info');
    setAutoClickTarget(null);

    // Step A: AccessibilityService detects Storage & cache row and clicks it
    const t1 = window.setTimeout(() => {
      setAutoClickTarget('storage');
    }, 650);

    const t2 = window.setTimeout(() => {
      setAutoClickTarget(null);
      setScreen('android_app_storage');
    }, 1350);

    // Step B: AccessibilityService detects Clear cache button and clicks it
    const t3 = window.setTimeout(() => {
      setAutoClickTarget('clear');
    }, 2050);

    const t4 = window.setTimeout(() => {
      const clearedKb = app.cacheKb;
      setApps((prev) =>
        prev.map((item) =>
          item.packageName === app.packageName ? { ...item, cacheKb: 0 } : item
        )
      );
      setTargetAppForSettings((prev) => (prev ? { ...prev, cacheKb: 0 } : null));
      setTotalClearedKb((prev) => prev + clearedKb);
      setIsCleanupArmed(false);
      setAutoClickTarget(null);
      addLog(
        `[${formatTimeNow()}] Accessibility clicked "${deviceLocale === 'hi' ? 'कैश साफ़ करें' : 'Clear cache'}" — Freed ${formatCacheSize(clearedKb)} from ${app.name}`,
        'assisted'
      );
    }, 2700);

    // Step C: GLOBAL_ACTION_BACK returns to MainActivity
    const t5 = window.setTimeout(() => {
      setScreen('main');
      showToast(`Cache cleared for ${app.name}`);
    }, 3400);

    automationTimersRef.current = [t1, t2, t3, t4, t5];
  };

  const handleGrantAll = () => {
    setUsageGranted(true);
    setNotifGranted(true);
    setAccessibilityEnabled(true);
    addLog(`[${formatTimeNow()}] All required Android permissions granted`, 'system');
    showToast('All permissions enabled');
  };

  const handleResetDevice = () => {
    automationTimersRef.current.forEach((t) => window.clearTimeout(t));
    setUsageGranted(false);
    setNotifGranted(false);
    setAccessibilityEnabled(false);
    setMonitorRunning(false);
    setShadeOpen(false);
    setScreen('main');
    setIsCleanupArmed(false);
    setAutoClickTarget(null);
    setApps(INITIAL_SIMULATED_APPS);
    setSelfCacheKb(148);
    setTotalClearedKb(0);
    setLastActiveAppDisplay('Waiting for cycle...');
    setLastCheckDisplay('Not started');
    setLogs([]);
    showToast('Simulator reset');
  };

  const handleSimulateAppGrowth = (pkg: string) => {
    setApps((prev) =>
      prev.map((a) =>
        a.packageName === pkg
          ? { ...a, cacheKb: a.cacheKb + Math.floor(Math.random() * 48000 + 24000) }
          : a
      )
    );
  };

  const storageRowText = deviceLocale === 'hi' ? 'स्टोरेज और कैश' : 'Storage & cache';
  const clearCacheBtnText = deviceLocale === 'hi' ? 'कैश साफ़ करें' : 'Clear cache';
  const clearStorageBtnText = deviceLocale === 'hi' ? 'स्टोरेज मिटाएं' : 'Clear storage';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left Column: Android 15 Interactive Device */}
      <div className="lg:col-span-5 flex flex-col items-center">
        <div className="w-full max-w-[380px] rounded-[2.25rem] bg-slate-900 p-3 shadow-xl border border-slate-800">
          {/* Inner Android Screen */}
          <div className="relative h-[680px] w-full rounded-[1.65rem] bg-[#F4F6FA] overflow-hidden flex flex-col">
            {/* Android Status Bar */}
            <button
              type="button"
              onClick={() => setShadeOpen((prev) => !prev)}
              className="w-full px-5 pt-2.5 pb-2 bg-[#1A237E] text-white flex items-center justify-between text-xs font-medium select-none cursor-pointer"
              title="Tap to toggle Android notification shade"
            >
              <span className="tabular-nums font-mono text-[11px]">9:41</span>
              <div className="flex items-center gap-2">
                {monitorRunning && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-indigo-200">
                    <Trash2 className="w-3 h-3" />
                  </span>
                )}
                <Wifi className="w-3.5 h-3.5" />
                <span className="tabular-nums font-mono text-[11px]">94%</span>
              </div>
            </button>

            {/* Pull-down Notification Shade */}
            {shadeOpen && (
              <div className="absolute inset-x-0 top-8 z-30 bg-slate-900/95 text-white p-4 border-b border-slate-700 backdrop-blur-sm">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-slate-300">Android Notifications</span>
                  <button
                    type="button"
                    onClick={() => setShadeOpen(false)}
                    className="text-xs text-indigo-300 hover:text-white whitespace-nowrap"
                  >
                    Close
                  </button>
                </div>
                {monitorRunning ? (
                  <div className="rounded-xl bg-slate-800 p-3 border border-slate-700">
                    <div className="flex items-center justify-between text-[11px] text-slate-400 mb-1">
                      <span className="font-semibold text-white">{config.appName}</span>
                      <span>Ongoing</span>
                    </div>
                    <p className="text-xs text-slate-200 break-all">{notificationText}</p>
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 py-2">
                    No active foreground service notification. Start Step 2 to see{' '}
                    <code className="text-slate-200">CacheMonitorService</code> live.
                  </p>
                )}
              </div>
            )}

            {/* Android Runtime Notification Permission Dialog */}
            {notifModalOpen && (
              <div className="absolute inset-0 z-40 bg-black/50 flex items-center justify-center p-5">
                <div className="w-full rounded-2xl bg-white p-5 shadow-lg">
                  <div className="flex items-center justify-center w-10 h-10 rounded-full bg-indigo-50 text-indigo-700 mx-auto mb-3">
                    <Bell className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-slate-900 text-center mb-5 leading-snug">
                    Allow <span className="text-indigo-900">{config.appName}</span> to send you
                    notifications?
                  </p>
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => {
                        setNotifGranted(true);
                        setNotifModalOpen(false);
                        addLog('Notification permission granted', 'system');
                      }}
                      className="w-full py-2.5 rounded-xl bg-indigo-50 text-indigo-900 text-xs font-semibold hover:bg-indigo-100 transition-colors"
                    >
                      Allow
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifGranted(false);
                        setNotifModalOpen(false);
                        addLog('Notification permission denied', 'system');
                      }}
                      className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200 transition-colors"
                    >
                      Don&apos;t allow
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SCREEN 1: MainActivity.kt faithful render */}
            {screen === 'main' && (
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
                <div>
                  <h2 className="text-[20px] font-bold text-[#1A237E] leading-tight">
                    {config.appName}
                  </h2>
                  <p className="text-[11.5px] text-[#546E7A] mt-0.5">
                    {intervalLabel} Foreground App Monitor &amp; Cache Assistant
                  </p>
                </div>

                {/* Step 1 Card */}
                <div className="rounded-2xl bg-white border border-[#E0E6F0] p-3.5 space-y-2.5">
                  <h3 className="text-[13.5px] font-bold text-[#1A237E]">
                    Step 1: Required Permissions
                  </h3>

                  <div>
                    <p
                      className={`text-[12px] font-medium mb-1 ${
                        usageGranted ? 'text-[#2E7D32]' : 'text-[#C62828]'
                      }`}
                    >
                      Usage Access: {usageGranted ? 'Granted' : 'Not Granted'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setScreen('settings_usage')}
                      className="w-full py-2 px-3 rounded-xl bg-[#283593] hover:bg-[#1A237E] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                    >
                      Grant Usage Access
                    </button>
                  </div>

                  <div>
                    <p
                      className={`text-[12px] font-medium mb-1 ${
                        notifGranted ? 'text-[#2E7D32]' : 'text-[#C62828]'
                      }`}
                    >
                      Notifications: {notifGranted ? 'Granted' : 'Not Granted'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setNotifModalOpen(true)}
                      className="w-full py-2 px-3 rounded-xl bg-[#283593] hover:bg-[#1A237E] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                    >
                      Grant Notification Permission
                    </button>
                  </div>

                  <div>
                    <p
                      className={`text-[12px] font-medium mb-1 ${
                        accessibilityEnabled ? 'text-[#2E7D32]' : 'text-[#C62828]'
                      }`}
                    >
                      Accessibility Auto-Click: {accessibilityEnabled ? 'Enabled' : 'Disabled'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setScreen('settings_accessibility')}
                      className="w-full py-2 px-3 rounded-xl bg-[#283593] hover:bg-[#1A237E] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                    >
                      Enable Accessibility Auto-Click
                    </button>
                  </div>
                </div>

                {/* Step 2 Card */}
                <div className="rounded-2xl bg-white border border-[#E0E6F0] p-3.5 space-y-2.5">
                  <h3 className="text-[13.5px] font-bold text-[#1A237E]">
                    Step 2: {intervalLabel} Auto Monitor
                  </h3>

                  <div className="flex items-center justify-between gap-2 py-1">
                    <span className="text-[13px] text-slate-800 font-medium">
                      Run {intervalLabel} Monitor Service
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={monitorRunning}
                      onClick={handleToggleMonitor}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-150 ${
                        monitorRunning ? 'bg-[#283593]' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-150 ${
                          monitorRunning ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="space-y-0.5">
                    <p className="text-[12px] text-[#263238] truncate">
                      Active App: <span className="font-mono">{lastActiveAppDisplay}</span>
                    </p>
                    <p className="text-[11px] text-[#607D8B] tabular-nums">
                      Last Check: {lastCheckDisplay}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleManualSelfClean}
                    className="w-full py-2 px-3 rounded-xl bg-[#283593] hover:bg-[#1A237E] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                  >
                    Clean This App Cache Now ({selfCacheKb} KB)
                  </button>
                </div>

                {/* Step 3 Card */}
                <div className="rounded-2xl bg-white border border-[#E0E6F0] p-3.5 space-y-2.5">
                  <h3 className="text-[13.5px] font-bold text-[#1A237E]">
                    Step 3: Assisted App Cache Clear
                  </h3>

                  <div className="relative">
                    <select
                      aria-label="Select installed Android app"
                      value={selectedPkg}
                      onChange={(e) => setSelectedPkg(e.target.value)}
                      className="w-full appearance-none rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 pr-8 text-[12px] text-slate-800 focus:outline-none focus:border-[#283593]"
                    >
                      {apps.map((app) => (
                        <option key={app.packageName} value={app.packageName}>
                          {app.name} ({formatCacheSize(app.cacheKb)})
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-slate-500 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2" />
                  </div>

                  <button
                    type="button"
                    onClick={handleTriggerAssistedClear}
                    className="w-full py-2 px-3 rounded-xl bg-[#283593] hover:bg-[#1A237E] text-white text-[12px] font-semibold transition-colors cursor-pointer"
                  >
                    Clear Selected App Cache
                  </button>
                </div>

                {/* Step 4 Card: Recent Activity Logs */}
                <div className="rounded-2xl bg-white border border-[#E0E6F0] p-3.5">
                  <h3 className="text-[13.5px] font-bold text-[#1A237E] mb-2">
                    Recent Activity Logs
                  </h3>
                  {logs.length === 0 ? (
                    <p className="text-[11.5px] text-[#37474F]">No logs yet.</p>
                  ) : (
                    <div className="space-y-1.5 max-h-36 overflow-y-auto font-mono text-[10.5px] text-[#37474F] leading-relaxed">
                      {logs.map((entry) => (
                        <div key={entry.id} className="break-words">
                          {entry.message}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SCREEN 2: Android Usage Access Settings */}
            {screen === 'settings_usage' && (
              <div className="flex-1 bg-white flex flex-col">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setScreen('main')}
                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-700 cursor-pointer"
                    aria-label="Back to MainActivity"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold text-slate-900">Usage access</span>
                </div>
                <div className="p-4 space-y-4">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Android Settings &gt; Special app access &gt; Usage access. Allows{' '}
                    <span className="font-medium text-slate-900">{config.appName}</span> to query{' '}
                    <code className="text-[11px] bg-slate-100 px-1 rounded">UsageStatsManager</code>{' '}
                    for the active foreground app.
                  </p>
                  <div className="flex items-center justify-between py-3 border-y border-slate-200">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{config.appName}</p>
                      <p className="text-[11px] font-mono text-slate-500">{config.applicationId}</p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={usageGranted}
                      onClick={() => {
                        const next = !usageGranted;
                        setUsageGranted(next);
                        addLog(
                          next ? 'Usage Access granted in Settings' : 'Usage Access revoked',
                          'system'
                        );
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        usageGranted ? 'bg-indigo-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                          usageGranted ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setScreen('main')}
                    className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Return to {config.appName}
                  </button>
                </div>
              </div>
            )}

            {/* SCREEN 3: Android Accessibility Settings */}
            {screen === 'settings_accessibility' && (
              <div className="flex-1 bg-white flex flex-col">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setScreen('main')}
                    className="p-1.5 rounded-full hover:bg-slate-100 text-slate-700 cursor-pointer"
                    aria-label="Back to MainActivity"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-semibold text-slate-900">
                    Accessibility &gt; Installed apps
                  </span>
                </div>
                <div className="p-4 space-y-4">
                  <div className="flex items-center justify-between py-3 border-b border-slate-200">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        Use {config.appName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        AutoCacheAccessibilityService
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={accessibilityEnabled}
                      onClick={() => {
                        const next = !accessibilityEnabled;
                        setAccessibilityEnabled(next);
                        addLog(
                          next
                            ? 'Accessibility Auto-Click enabled'
                            : 'Accessibility Auto-Click disabled',
                          'system'
                        );
                      }}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                        accessibilityEnabled ? 'bg-indigo-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition ${
                          accessibilityEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Scoped only to Settings packages (
                    <code className="text-[11px] text-slate-800">com.android.settings</code> and OEM
                    variants). Activates strictly when{' '}
                    <code className="text-[11px] text-slate-800">isCleanupArmed = true</code>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setScreen('main')}
                    className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
                  >
                    Return to {config.appName}
                  </button>
                </div>
              </div>
            )}

            {/* SCREEN 4: Android System App Info (Animated Accessibility Click Step 1) */}
            {screen === 'android_app_info' && targetAppForSettings && (
              <div className="flex-1 bg-white flex flex-col">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ArrowLeft className="w-4 h-4 text-slate-700" />
                    <span className="text-sm font-semibold text-slate-900">App info</span>
                  </div>
                  <span className="text-[11px] font-mono text-indigo-700">
                    {isCleanupArmed ? 'Armed' : 'Idle'}
                  </span>
                </div>
                <div className="p-4 space-y-4">
                  <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-900 text-white flex items-center justify-center font-bold text-base">
                      {targetAppForSettings.name.slice(0, 1)}
                    </div>
                    <div>
                      <p className="text-base font-semibold text-slate-900">
                        {targetAppForSettings.name}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">
                        {targetAppForSettings.packageName}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1 text-sm">
                    <div className="px-3 py-2.5 text-slate-500 flex items-center justify-between">
                      <span>Notifications</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                    <div className="px-3 py-2.5 text-slate-500 flex items-center justify-between">
                      <span>Permissions</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                    <div
                      className={`px-3 py-3 rounded-xl flex items-center justify-between transition-all duration-200 ${
                        autoClickTarget === 'storage'
                          ? 'bg-indigo-100 ring-2 ring-indigo-600 text-indigo-950 font-semibold scale-[0.98]'
                          : 'bg-slate-50 text-slate-900'
                      }`}
                    >
                      <div>
                        <p>{storageRowText}</p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          Cache: {formatCacheSize(targetAppForSettings.cacheKb)}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                    <div className="px-3 py-2.5 text-slate-500 flex items-center justify-between">
                      <span>Mobile data &amp; Wi-Fi</span>
                      <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>

                  <p className="text-[11px] text-indigo-700 font-medium pt-2">
                    AutoCacheAccessibilityService scanning window for &ldquo;{storageRowText}&rdquo;...
                  </p>
                </div>
              </div>
            )}

            {/* SCREEN 5: Android Storage & Cache (Animated Accessibility Click Step 2) */}
            {screen === 'android_app_storage' && targetAppForSettings && (
              <div className="flex-1 bg-white flex flex-col">
                <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <ArrowLeft className="w-4 h-4 text-slate-700" />
                    <span className="text-sm font-semibold text-slate-900">{storageRowText}</span>
                  </div>
                  <span className="text-[11px] font-mono text-indigo-700">
                    {isCleanupArmed ? 'Armed' : 'Done'}
                  </span>
                </div>
                <div className="p-4 space-y-5">
                  <div>
                    <p className="text-base font-semibold text-slate-900">
                      {targetAppForSettings.name}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500">
                      {targetAppForSettings.packageName}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="py-3 px-3 rounded-xl border border-slate-200 text-center text-xs font-medium text-slate-500">
                      {clearStorageBtnText}
                    </div>
                    <div
                      className={`py-3 px-3 rounded-xl border text-center text-xs font-semibold transition-all duration-200 ${
                        autoClickTarget === 'clear'
                          ? 'bg-indigo-600 text-white border-indigo-600 ring-4 ring-indigo-200 scale-95'
                          : 'border-indigo-200 bg-indigo-50 text-indigo-900'
                      }`}
                    >
                      {clearCacheBtnText}
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    <div className="py-2.5 flex justify-between">
                      <span className="text-slate-600">App size</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {targetAppForSettings.appSizeMb} MB
                      </span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-slate-600">User data</span>
                      <span className="font-mono tabular-nums text-slate-900">
                        {targetAppForSettings.userDataMb} MB
                      </span>
                    </div>
                    <div className="py-2.5 flex justify-between">
                      <span className="text-slate-900 font-semibold">Cache</span>
                      <span className="font-mono tabular-nums font-semibold text-indigo-700">
                        {formatCacheSize(targetAppForSettings.cacheKb)}
                      </span>
                    </div>
                  </div>

                  <p className="text-[11px] text-indigo-700 font-medium">
                    {isCleanupArmed
                      ? `Matching "${clearCacheBtnText}" node via findAccessibilityNodeInfosByText()...`
                      : 'Disarmed & executing GLOBAL_ACTION_BACK...'}
                  </p>
                </div>
              </div>
            )}

            {/* Android Toast Overlay */}
            {toastMessage && (
              <div className="absolute bottom-5 inset-x-4 z-50 flex justify-center pointer-events-none">
                <div className="bg-slate-900/92 text-white text-xs px-4 py-2 rounded-full shadow-lg text-center">
                  {toastMessage}
                </div>
              </div>
            )}

            {/* Android Gesture Nav Pill */}
            <div className="h-5 bg-[#F4F6FA] flex items-center justify-center shrink-0">
              <div className="w-24 h-1 rounded-full bg-slate-300" />
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-slate-500 text-center">
          Click the dark blue status bar at the top of the phone to inspect the ongoing Android
          notification shade.
        </p>
      </div>

      {/* Right Column: Test Controls, Installed Apps Cache Table & Live State */}
      <div className="lg:col-span-7 space-y-6">
        {/* Simulation Controls Panel */}
        <section className="rounded-xl bg-white border border-slate-200 p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                Device Simulation Controls
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Target SDK {config.targetSdk} · Min SDK {config.minSdk} · Package{' '}
                <span className="font-mono">{config.applicationId}</span>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleGrantAll}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Grant All Permissions
              </button>
              <button
                type="button"
                onClick={handleResetDevice}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5">
            {/* Active Foreground App */}
            <div>
              <label
                htmlFor="sim-foreground-app"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Simulated Foreground App (UsageStatsManager)
              </label>
              <select
                id="sim-foreground-app"
                value={activeForegroundPkg}
                onChange={(e) => setActiveForegroundPkg(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-indigo-600"
              >
                {apps.map((app) => (
                  <option key={app.packageName} value={app.packageName}>
                    {app.name} — {app.packageName}
                  </option>
                ))}
              </select>
            </div>

            {/* Settings UI Language for Accessibility matching */}
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Android System Language (Accessibility Node Match)
              </span>
              <div className="inline-flex p-1 bg-slate-100 rounded-lg w-full">
                <button
                  type="button"
                  onClick={() => setDeviceLocale('en')}
                  className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    deviceLocale === 'en'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  English (Clear cache)
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceLocale('hi')}
                  className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    deviceLocale === 'hi'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  हिन्दी (कैश साफ़ करें)
                </button>
              </div>
            </div>

            {/* Cycle Cadence */}
            <div>
              <span className="block text-xs font-medium text-slate-700 mb-1.5">
                Monitor Cycle Speed
              </span>
              <div className="inline-flex p-1 bg-slate-100 rounded-lg w-full">
                <button
                  type="button"
                  onClick={() => setFastMode(true)}
                  className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    fastMode
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Fast 6s Demo
                </button>
                <button
                  type="button"
                  onClick={() => setFastMode(false)}
                  className={`flex-1 py-1.5 px-3 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    !fastMode
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Real {config.intervalSeconds}s
                </button>
              </div>
            </div>

            {/* Trigger Cycle */}
            <div className="flex flex-col justify-end">
              <button
                type="button"
                disabled={!monitorRunning}
                onClick={() => {
                  executeMonitorCycle();
                  setCountdownSec(effectiveInterval);
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 disabled:opacity-50 disabled:cursor-not-allowed text-xs font-medium text-slate-800 transition-colors cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                {monitorRunning
                  ? `Run Cycle Now (Next in ${countdownSec}s)`
                  : 'Enable Step 2 Switch to Monitor'}
              </button>
            </div>
          </div>

          {/* Live Runtime Values Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5 mt-5 border-t border-slate-100">
            <div>
              <p className="text-xs text-slate-500">Monitor Service</p>
              <p
                className={`text-sm font-semibold mt-0.5 flex items-center gap-1.5 ${
                  monitorRunning ? 'text-emerald-700' : 'text-slate-700'
                }`}
              >
                {monitorRunning && (
                  <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                )}
                {monitorRunning ? 'Running' : 'Stopped'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Cleanup Armed</p>
              <p className="text-sm font-mono font-semibold text-slate-900 mt-0.5">
                {isCleanupArmed ? 'true' : 'false'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Self Cache Pending</p>
              <p className="text-sm font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                {selfCacheKb} KB
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Session Cleared</p>
              <p className="text-sm font-mono tabular-nums font-semibold text-indigo-700 mt-0.5">
                {formatCacheSize(totalClearedKb)}
              </p>
            </div>
          </div>
        </section>

        {/* Installed Apps Cache Inventory Table */}
        <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Simulated Device App Caches
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Populated via Android 11+ &lt;queries&gt; launcher intent visibility
              </p>
            </div>
            <span className="text-xs text-slate-500 tabular-nums">
              {apps.length} launchable apps
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-2.5 px-6">Application</th>
                  <th className="py-2.5 px-4">Package</th>
                  <th className="py-2.5 px-4 text-right">Cache</th>
                  <th className="py-2.5 px-6 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {apps.map((app) => {
                  const isSelected = app.packageName === selectedPkg;
                  return (
                    <tr
                      key={app.packageName}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      <td className="py-2.5 px-6 font-medium text-slate-900 whitespace-nowrap">
                        {app.name}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500">
                        {app.packageName}
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          app.cacheKb === 0 ? 'text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {app.cacheKb === 0 ? (
                          <span className="inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />0 B
                          </span>
                        ) : (
                          formatCacheSize(app.cacheKb)
                        )}
                      </td>
                      <td className="py-2.5 px-6 text-right whitespace-nowrap space-x-3">
                        <button
                          type="button"
                          onClick={() => setSelectedPkg(app.packageName)}
                          className="text-indigo-700 hover:text-indigo-900 font-medium cursor-pointer"
                        >
                          {isSelected ? 'Selected' : 'Select'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSimulateAppGrowth(app.packageName)}
                          className="text-slate-500 hover:text-slate-900 cursor-pointer"
                        >
                          +Cache
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Quick Walkthrough Note */}
        <div className="flex items-start gap-3 px-1 text-xs text-slate-600 leading-relaxed">
          <Smartphone className="w-4 h-4 text-indigo-700 shrink-0 mt-0.5" />
          <p>
            Test the full flow: tap <strong className="text-slate-900">Grant All Permissions</strong>{' '}
            (or grant each step manually inside the phone), toggle{' '}
            <strong className="text-slate-900">Step 2</strong> to watch periodic foreground
            detection, then press{' '}
            <strong className="text-slate-900">Clear Selected App Cache</strong> in Step 3 to watch{' '}
            <code className="font-mono text-slate-800">AutoCacheAccessibilityService</code> automate
            Settings in English or Hindi.
          </p>
        </div>
      </div>
    </div>
  );
};
