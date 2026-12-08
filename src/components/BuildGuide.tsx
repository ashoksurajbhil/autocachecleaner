import React, { useState } from 'react';
import { Check, Copy, Download, Terminal } from 'lucide-react';
import { AndroidProjectConfig, ProjectFile } from '../types/project';
import { downloadProjectZip, downloadTextFile } from '../utils/exportProject';

interface BuildGuideProps {
  config: AndroidProjectConfig;
  files: ProjectFile[];
}

export const BuildGuide: React.FC<BuildGuideProps> = ({ config, files }) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const setupScript = files.find((f) => f.path === 'setup-project.sh');

  const gitPushCmd = `chmod +x setup-project.sh
./setup-project.sh
git init
git add .
git commit -m "Initial ${config.rootProjectName} Signed Release Android project"
git branch -M main
git remote add origin https://github.com/<your-username>/${config.rootProjectName}.git
git push -u origin main`;

  const localGradleCmd = `cd ${config.rootProjectName}
keytool -genkeypair -v -storetype PKCS12 -keystore app/release-keystore.jks \\
  -alias autocache_release -keyalg RSA -keysize 2048 -validity 10000 \\
  -storepass AutoCacheRelease2026! -keypass AutoCacheRelease2026! \\
  -dname "CN=${config.rootProjectName}, OU=Mobile, O=Ashok, L=India, ST=IN, C=IN"

gradle assembleRelease --stacktrace
# Signed Release APK output:
# app/build/outputs/apk/release/app-release.apk`;

  const handleCopyBlock = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="space-y-8">
      {/* Build Paths Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Path 1: GitHub Actions Zero-Install Signed Release APK Build */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                01. Build Signed Release APK on GitHub Actions
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Recommended if you are building from Termux, Linux, or without local Android Studio.
                The included{' '}
                <code className="font-mono text-slate-900">.github/workflows/build_apk.yml</code>{' '}
                generates a PKCS12 release keystore (or uses your repository secrets), compiles{' '}
                <code className="font-mono text-slate-900">app-release.apk</code> via{' '}
                <code className="font-mono text-slate-900">assembleRelease</code> with JDK 17 and
                Gradle 8.7, and verifies the APK signature.
              </p>
            </div>

            <div className="rounded-lg bg-slate-950 text-slate-100 p-4 font-mono text-xs relative">
              <button
                type="button"
                onClick={() => handleCopyBlock('git', gitPushCmd)}
                className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-sans cursor-pointer"
              >
                {copiedKey === 'git' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copy
                  </>
                )}
              </button>
              <pre className="overflow-x-auto pr-16 leading-relaxed">{gitPushCmd}</pre>
            </div>

            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 leading-relaxed">
              <li>Download the Signed Release project ZIP or setup-project.sh below.</li>
              <li>Push the generated directory to a GitHub repository.</li>
              <li>
                Open the repository&apos;s <strong className="text-slate-900">Actions</strong> tab
                and download{' '}
                <code className="font-mono">{config.rootProjectName}-signed-release-apk</code>.
              </li>
              <li>Install the signed release APK on Android 8.0+ (API {config.minSdk}–{config.targetSdk}).</li>
            </ol>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={() => downloadProjectZip(config, files)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download {config.rootProjectName}-SignedRelease.zip
            </button>
            {setupScript && (
              <button
                type="button"
                onClick={() =>
                  downloadTextFile(
                    'setup-project.sh',
                    setupScript.content,
                    'text/x-shellscript;charset=utf-8'
                  )
                }
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
              >
                <Terminal className="w-3.5 h-3.5" />
                Download setup-project.sh
              </button>
            )}
          </div>
        </section>

        {/* Path 2: Local Android Studio / Gradle Signed Release Build */}
        <section className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                02. Build Signed Release Locally with Gradle 8.7
              </h2>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Unzip{' '}
                <code className="font-mono text-slate-900">
                  {config.rootProjectName}-SignedRelease.zip
                </code>{' '}
                and open in Android Studio Koala+ (AGP 8.5.2, Kotlin 1.9.24, JDK 17), or generate
                the keystore and run <code className="font-mono text-slate-900">assembleRelease</code>{' '}
                locally:
              </p>
            </div>

            <div className="rounded-lg bg-slate-950 text-slate-100 p-4 font-mono text-xs relative">
              <button
                type="button"
                onClick={() => handleCopyBlock('gradle', localGradleCmd)}
                className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-sans cursor-pointer"
              >
                {copiedKey === 'gradle' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    Copy
                  </>
                )}
              </button>
              <pre className="overflow-x-auto pr-16 leading-relaxed">{localGradleCmd}</pre>
            </div>

            <div className="space-y-2 pt-1">
              <h3 className="text-xs font-semibold text-slate-900">
                Android 13–15 Sideloaded Accessibility Note
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                When sideloading a debug APK on Android 13, 14, or 15, Android may gray out the
                Accessibility Service toggle with &ldquo;Restricted setting&rdquo;. Open{' '}
                <strong className="text-slate-900">
                  Settings &gt; Apps &gt; {config.appName} &gt; ⋮ (top-right menu) &gt; Allow
                  restricted settings
                </strong>
                , then enable Accessibility Auto-Click.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1 tabular-nums">
            <span>AGP 8.5.2</span>
            <span>·</span>
            <span>Kotlin 1.9.24</span>
            <span>·</span>
            <span>JDK 17</span>
            <span>·</span>
            <span>compileSdk {config.compileSdk}</span>
          </div>
        </section>
      </div>

      {/* Android Architecture & Permissions Matrix */}
      <section className="rounded-xl bg-white border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            03. Android Component &amp; Permission Architecture
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Exact mapping between declared permissions in AndroidManifest.xml and Kotlin runtime
            classes.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                <th className="py-2.5 px-6">Component</th>
                <th className="py-2.5 px-4">Permission / Manifest Hook</th>
                <th className="py-2.5 px-6">Runtime Behavior</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              <tr>
                <td className="py-3 px-6 font-mono font-medium text-slate-900 whitespace-nowrap">
                  MainActivity.kt
                </td>
                <td className="py-3 px-4 font-mono text-slate-600">
                  &lt;queries&gt; ACTION_MAIN / LAUNCHER
                </td>
                <td className="py-3 px-6 text-slate-600">
                  Renders the 3-step dashboard, verifies Usage/Notification/Accessibility states,
                  queries launchable apps on Android 11+, and logs broadcast cycle updates.
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-mono font-medium text-slate-900 whitespace-nowrap">
                  CacheMonitorService.kt
                </td>
                <td className="py-3 px-4 font-mono text-slate-600">
                  FOREGROUND_SERVICE_SPECIAL_USE · PACKAGE_USAGE_STATS · POST_NOTIFICATIONS
                </td>
                <td className="py-3 px-6 text-slate-600">
                  Runs every {config.intervalSeconds} seconds, reads the latest{' '}
                  <code className="font-mono">ACTIVITY_RESUMED</code> event via{' '}
                  <code className="font-mono">UsageStatsManager</code>, clears own{' '}
                  <code className="font-mono">cacheDir</code>, updates ongoing notification, and
                  sends a scoped package broadcast.
                </td>
              </tr>
              <tr>
                <td className="py-3 px-6 font-mono font-medium text-slate-900 whitespace-nowrap">
                  AutoCacheAccessibilityService.kt
                </td>
                <td className="py-3 px-4 font-mono text-slate-600">
                  BIND_ACCESSIBILITY_SERVICE · accessibility_service_config.xml
                </td>
                <td className="py-3 px-6 text-slate-600">
                  Stays dormant unless <code className="font-mono">isCleanupArmed == true</code>.
                  Matches {config.storageLabels.length} storage labels and{' '}
                  {config.clearCacheLabels.length} clear-cache labels across{' '}
                  {config.targetSettingsPackages.length} Settings packages, then disarms and invokes{' '}
                  <code className="font-mono">GLOBAL_ACTION_BACK</code>.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
