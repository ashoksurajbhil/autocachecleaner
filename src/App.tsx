import { useMemo, useState } from 'react';
import { Check, Download } from 'lucide-react';
import {
  DEFAULT_PROJECT_CONFIG,
  generateAndroidProjectFiles,
} from './data/androidProjectGenerator';
import { AndroidProjectConfig } from './types/project';
import { downloadProjectZip } from './utils/exportProject';
import { AndroidSimulator } from './components/AndroidSimulator';
import { SourceCodeStudio } from './components/SourceCodeStudio';
import { ProjectConfigurator } from './components/ProjectConfigurator';
import { BuildGuide } from './components/BuildGuide';

type ActiveTab = 'simulator' | 'source' | 'configure' | 'guide';

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'simulator', label: 'Simulator' },
  { id: 'source', label: 'Source Code' },
  { id: 'configure', label: 'Configure' },
  { id: 'guide', label: 'Build Guide' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');
  const [config, setConfig] = useState<AndroidProjectConfig>(DEFAULT_PROJECT_CONFIG);
  const [exportStatus, setExportStatus] = useState<'idle' | 'downloading' | 'done'>('idle');

  const files = useMemo(() => generateAndroidProjectFiles(config), [config]);

  const handleDownloadZip = async () => {
    setExportStatus('downloading');
    try {
      await downloadProjectZip(config, files);
      setExportStatus('done');
      window.setTimeout(() => setExportStatus('idle'), 2000);
    } catch {
      setExportStatus('idle');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('simulator')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Auto Cache Cleaner Studio
          </button>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-indigo-700 border-indigo-700'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single primary action button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handleDownloadZip}
              disabled={exportStatus === 'downloading'}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {exportStatus === 'done' ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  ZIP Downloaded
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" />
                  Download Project ZIP
                </>
              )}
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`text-xs font-medium whitespace-nowrap shrink-0 py-1 border-b-2 ${
                  isActive
                    ? 'text-indigo-700 border-indigo-700'
                    : 'text-slate-600 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Clean Contextual Page Intro */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 text-balance">
              {config.appName} — Android Kotlin Project
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className="font-mono text-slate-700">{config.applicationId}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                SDK {config.minSdk}–{config.targetSdk}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{files.length} complete files</span>
              <span aria-hidden="true">·</span>
              <span>Signed Release APK workflow &amp; Gradle 8.7 ready</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('source')}
              className="font-medium text-indigo-700 hover:text-indigo-900 hover:underline whitespace-nowrap cursor-pointer"
            >
              Inspect Completed Kotlin Code
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('guide')}
              className="font-medium text-slate-600 hover:text-slate-900 hover:underline whitespace-nowrap cursor-pointer"
            >
              APK Build Steps
            </button>
          </div>
        </div>

        {/* Active Workspace View */}
        {activeTab === 'simulator' && <AndroidSimulator config={config} />}
        {activeTab === 'source' && <SourceCodeStudio files={files} />}
        {activeTab === 'configure' && (
          <ProjectConfigurator config={config} onChange={setConfig} />
        )}
        {activeTab === 'guide' && <BuildGuide config={config} files={files} />}
      </main>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            {config.appName} · Kotlin 1.9.24 · Android Gradle Plugin 8.5.2 · JDK 17
          </span>
          <button
            type="button"
            onClick={handleDownloadZip}
            className="text-slate-700 hover:text-indigo-700 font-medium cursor-pointer"
          >
            Export Complete Android Project (.zip)
          </button>
        </div>
      </footer>
    </div>
  );
}
