import React, { useState } from 'react';
import { Plus, RotateCcw, X } from 'lucide-react';
import { AndroidProjectConfig } from '../types/project';
import { DEFAULT_PROJECT_CONFIG } from '../data/androidProjectGenerator';

interface ProjectConfiguratorProps {
  config: AndroidProjectConfig;
  onChange: (next: AndroidProjectConfig) => void;
}

export const ProjectConfigurator: React.FC<ProjectConfiguratorProps> = ({
  config,
  onChange,
}) => {
  const [newClearLabel, setNewClearLabel] = useState('');
  const [newStorageLabel, setNewStorageLabel] = useState('');
  const [newSettingsPkg, setNewSettingsPkg] = useState('');

  const updateField = <K extends keyof AndroidProjectConfig>(
    key: K,
    value: AndroidProjectConfig[K]
  ) => {
    onChange({ ...config, [key]: value });
  };

  const addItem = (
    key: 'clearCacheLabels' | 'storageLabels' | 'targetSettingsPackages',
    value: string,
    clearFn: () => void
  ) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (config[key].includes(trimmed)) {
      clearFn();
      return;
    }
    updateField(key, [...config[key], trimmed]);
    clearFn();
  };

  const removeItem = (
    key: 'clearCacheLabels' | 'storageLabels' | 'targetSettingsPackages',
    item: string
  ) => {
    if (config[key].length <= 1) return;
    updateField(
      key,
      config[key].filter((v) => v !== item)
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Android Project Configuration
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Changes update the live simulator, all Kotlin/XML/Gradle files, setup-project.sh, and
            ZIP export immediately.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_PROJECT_CONFIG)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset Defaults
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Identity & SDK */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
          <h3 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
            01. Application Identity &amp; SDK Targets
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="cfg-app-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                App Display Name
              </label>
              <input
                id="cfg-app-name"
                type="text"
                value={config.appName}
                onChange={(e) => updateField('appName', e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label htmlFor="cfg-root-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                Gradle Root Project Name
              </label>
              <input
                id="cfg-root-name"
                type="text"
                value={config.rootProjectName}
                onChange={(e) =>
                  updateField('rootProjectName', e.target.value.replace(/\s+/g, ''))
                }
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cfg-pkg-id" className="block text-xs font-medium text-slate-700 mb-1.5">
              Application ID / Kotlin Package
            </label>
            <input
              id="cfg-pkg-id"
              type="text"
              value={config.applicationId}
              onChange={(e) =>
                updateField(
                  'applicationId',
                  e.target.value.replace(/[^a-zA-Z0-9._]/g, '').toLowerCase()
                )
              }
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label htmlFor="cfg-min-sdk" className="block text-xs font-medium text-slate-700 mb-1.5">
                minSdk
              </label>
              <input
                id="cfg-min-sdk"
                type="number"
                min={24}
                max={34}
                value={config.minSdk}
                onChange={(e) => updateField('minSdk', Number(e.target.value) || 26)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
            <div>
              <label htmlFor="cfg-target-sdk" className="block text-xs font-medium text-slate-700 mb-1.5">
                targetSdk
              </label>
              <input
                id="cfg-target-sdk"
                type="number"
                min={30}
                max={36}
                value={config.targetSdk}
                onChange={(e) => {
                  const val = Number(e.target.value) || 35;
                  onChange({ ...config, targetSdk: val, compileSdk: Math.max(val, config.compileSdk) });
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
            <div>
              <label htmlFor="cfg-ver-code" className="block text-xs font-medium text-slate-700 mb-1.5">
                versionCode
              </label>
              <input
                id="cfg-ver-code"
                type="number"
                min={1}
                value={config.versionCode}
                onChange={(e) => updateField('versionCode', Math.max(1, Number(e.target.value) || 1))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
            <div>
              <label htmlFor="cfg-ver-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                versionName
              </label>
              <input
                id="cfg-ver-name"
                type="text"
                value={config.versionName}
                onChange={(e) => updateField('versionName', e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-100 space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="cfg-interval" className="text-xs font-medium text-slate-700">
                  Foreground Service Poll Interval
                </label>
                <span className="text-xs font-mono tabular-nums font-semibold text-indigo-700">
                  {config.intervalSeconds}s ({(config.intervalSeconds * 1000).toLocaleString()} ms)
                </span>
              </div>
              <input
                id="cfg-interval"
                type="range"
                min={15}
                max={300}
                step={15}
                value={config.intervalSeconds}
                onChange={(e) => updateField('intervalSeconds', Number(e.target.value))}
                className="w-full accent-indigo-700"
              />
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={config.includeQueriesManifestFix}
                onChange={(e) => updateField('includeQueriesManifestFix', e.target.checked)}
                className="mt-0.5 accent-indigo-700"
              />
              <span className="text-xs text-slate-700">
                Include Android 11+ <code className="font-mono text-slate-900">&lt;queries&gt;</code>{' '}
                launcher intent filter in AndroidManifest.xml (recommended for targetSdk 35)
              </span>
            </label>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeGithubActionsWorkflow}
                onChange={(e) => updateField('includeGithubActionsWorkflow', e.target.checked)}
                className="mt-0.5 accent-indigo-700"
              />
              <span className="text-xs text-slate-700">
                Include <code className="font-mono text-slate-900">.github/workflows/build_apk.yml</code>{' '}
                for automated Signed Release APK builds
              </span>
            </label>
          </div>
        </section>

        {/* Accessibility Matching Rules */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 space-y-5">
          <h3 className="text-sm font-semibold text-slate-900 pb-3 border-b border-slate-100">
            02. Accessibility Node Labels &amp; OEM Packages
          </h3>

          {/* Clear Cache Labels */}
          <div>
            <label htmlFor="cfg-clear-label" className="block text-xs font-medium text-slate-700 mb-1.5">
              &ldquo;Clear cache&rdquo; Button Text Matchers
            </label>
            <div className="flex gap-2 mb-2">
              <input
                id="cfg-clear-label"
                type="text"
                value={newClearLabel}
                onChange={(e) => setNewClearLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addItem('clearCacheLabels', newClearLabel, () => setNewClearLabel(''));
                  }
                }}
                placeholder="Add locale label (e.g. Borrar caché)"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
              <button
                type="button"
                onClick={() =>
                  addItem('clearCacheLabels', newClearLabel, () => setNewClearLabel(''))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {config.clearCacheLabels.map((label) => (
                <div
                  key={label}
                  className="px-3 py-1.5 flex items-center justify-between text-xs text-slate-800"
                >
                  <span>{label}</span>
                  <button
                    type="button"
                    onClick={() => removeItem('clearCacheLabels', label)}
                    disabled={config.clearCacheLabels.length <= 1}
                    className="text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    aria-label={`Remove ${label}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Storage Labels */}
          <div>
            <label htmlFor="cfg-storage-label" className="block text-xs font-medium text-slate-700 mb-1.5">
              &ldquo;Storage &amp; cache&rdquo; Row Text Matchers
            </label>
            <div className="flex gap-2 mb-2">
              <input
                id="cfg-storage-label"
                type="text"
                value={newStorageLabel}
                onChange={(e) => setNewStorageLabel(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addItem('storageLabels', newStorageLabel, () => setNewStorageLabel(''));
                  }
                }}
                placeholder="Add storage row label"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-600"
              />
              <button
                type="button"
                onClick={() =>
                  addItem('storageLabels', newStorageLabel, () => setNewStorageLabel(''))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {config.storageLabels.map((label) => (
                <div
                  key={label}
                  className="px-3 py-1.5 flex items-center justify-between text-xs text-slate-800"
                >
                  <span>{label}</span>
                  <button
                    type="button"
                    onClick={() => removeItem('storageLabels', label)}
                    disabled={config.storageLabels.length <= 1}
                    className="text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    aria-label={`Remove ${label}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Target OEM Settings Packages */}
          <div>
            <label htmlFor="cfg-oem-pkg" className="block text-xs font-medium text-slate-700 mb-1.5">
              Scoped Settings Packages (accessibility_service_config.xml)
            </label>
            <div className="flex gap-2 mb-2">
              <input
                id="cfg-oem-pkg"
                type="text"
                value={newSettingsPkg}
                onChange={(e) => setNewSettingsPkg(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addItem('targetSettingsPackages', newSettingsPkg, () => setNewSettingsPkg(''));
                  }
                }}
                placeholder="e.g. com.oplus.safecenter"
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-mono text-slate-900 focus:outline-none focus:border-indigo-600"
              />
              <button
                type="button"
                onClick={() =>
                  addItem('targetSettingsPackages', newSettingsPkg, () => setNewSettingsPkg(''))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-medium hover:bg-slate-800 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add
              </button>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {config.targetSettingsPackages.map((pkg) => (
                <div
                  key={pkg}
                  className="px-3 py-1.5 flex items-center justify-between text-xs font-mono text-slate-700"
                >
                  <span className="truncate">{pkg}</span>
                  <button
                    type="button"
                    onClick={() => removeItem('targetSettingsPackages', pkg)}
                    disabled={config.targetSettingsPackages.length <= 1}
                    className="text-slate-400 hover:text-red-600 disabled:opacity-30 cursor-pointer"
                    aria-label={`Remove ${pkg}`}
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
