import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2, Search, Terminal, Wrench } from 'lucide-react';
import { ENGINEERING_FIXES } from '../data/androidProjectGenerator';
import { ProjectFile } from '../types/project';
import { downloadTextFile } from '../utils/exportProject';

interface SourceCodeStudioProps {
  files: ProjectFile[];
}

const CATEGORY_LABELS: Record<ProjectFile['category'], string> = {
  kotlin: 'Kotlin Source',
  resources: 'Manifest & Resources',
  gradle: 'Gradle & ProGuard',
  ci: 'GitHub Actions CI',
  scripts: 'Setup Script & Docs',
};

export const SourceCodeStudio: React.FC<SourceCodeStudioProps> = ({ files }) => {
  const [activeSubView, setActiveSubView] = useState<'files' | 'fixes'>('files');
  const [selectedPath, setSelectedPath] = useState<string>(files[0]?.path ?? '');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const filteredFiles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return files;
    return files.filter(
      (f) =>
        f.path.toLowerCase().includes(q) ||
        f.name.toLowerCase().includes(q) ||
        f.content.toLowerCase().includes(q)
    );
  }, [files, searchQuery]);

  const activeFile = useMemo(() => {
    return (
      files.find((f) => f.path === selectedPath) ??
      filteredFiles[0] ??
      files[0]
    );
  }, [files, filteredFiles, selectedPath]);

  const groupedFiles = useMemo(() => {
    const groups: Record<ProjectFile['category'], ProjectFile[]> = {
      kotlin: [],
      resources: [],
      gradle: [],
      ci: [],
      scripts: [],
    };
    for (const file of filteredFiles) {
      groups[file.category].push(file);
    }
    return groups;
  }, [filteredFiles]);

  const handleCopy = async (file: ProjectFile) => {
    try {
      await navigator.clipboard.writeText(file.content);
      setCopiedPath(file.path);
      window.setTimeout(() => setCopiedPath(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const setupScriptFile = files.find((f) => f.path === 'setup-project.sh');
  const lines = activeFile ? activeFile.content.split('\n') : [];

  return (
    <div className="space-y-6">
      {/* Sub-navigation bar & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveSubView('files')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeSubView === 'files'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Project Files ({files.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubView('fixes')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              activeSubView === 'fixes'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Wrench className="w-3.5 h-3.5" />
            Completed &amp; Fixed ({ENGINEERING_FIXES.length})
          </button>
        </div>

        {setupScriptFile && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveSubView('files');
                setSelectedPath(setupScriptFile.path);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5" />
              View Fixed setup-project.sh
            </button>
            <button
              type="button"
              onClick={() =>
                downloadTextFile(
                  'setup-project.sh',
                  setupScriptFile.content,
                  'text/x-shellscript;charset=utf-8'
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download setup-project.sh
            </button>
          </div>
        )}
      </div>

      {activeSubView === 'files' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-xl border border-slate-200 bg-white overflow-hidden">
          {/* Left File Explorer */}
          <aside className="lg:col-span-4 xl:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 bg-slate-50/70 flex flex-col">
            <div className="p-3 border-b border-slate-200">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter files or code..."
                  aria-label="Filter files or code"
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="p-3 space-y-4 overflow-y-auto max-h-[640px]">
              {(Object.keys(groupedFiles) as ProjectFile['category'][]).map((category) => {
                const catFiles = groupedFiles[category];
                if (catFiles.length === 0) return null;
                return (
                  <div key={category}>
                    <h3 className="px-2 text-[11px] font-semibold text-slate-500 mb-1.5">
                      {CATEGORY_LABELS[category]}
                    </h3>
                    <div className="space-y-0.5">
                      {catFiles.map((file) => {
                        const isSelected = activeFile?.path === file.path;
                        return (
                          <button
                            key={file.path}
                            type="button"
                            onClick={() => setSelectedPath(file.path)}
                            className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-indigo-700 text-white'
                                : 'text-slate-700 hover:bg-slate-200/70'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium truncate">{file.name}</span>
                              {file.statusNote && (
                                <span
                                  className={`text-[10px] shrink-0 ${
                                    isSelected ? 'text-indigo-200' : 'text-indigo-700'
                                  }`}
                                >
                                  {file.statusNote}
                                </span>
                              )}
                            </div>
                            <p
                              className={`text-[10.5px] font-mono truncate mt-0.5 ${
                                isSelected ? 'text-indigo-200' : 'text-slate-400'
                              }`}
                            >
                              {file.path}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {filteredFiles.length === 0 && (
                <p className="text-xs text-slate-500 px-2 py-4 text-center">
                  No project files match &ldquo;{searchQuery}&rdquo;.
                </p>
              )}
            </div>
          </aside>

          {/* Right Code Viewer */}
          <div className="lg:col-span-8 xl:col-span-9 flex flex-col min-w-0">
            {activeFile && (
              <>
                <div className="px-5 py-3.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-mono font-semibold text-slate-900 truncate">
                      {activeFile.path}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {activeFile.description} ·{' '}
                      <span className="tabular-nums">{lines.length} lines</span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(activeFile)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {copiedPath === activeFile.path ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copy File
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadTextFile(activeFile.name, activeFile.content)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                </div>

                <div className="flex-1 bg-slate-950 text-slate-100 overflow-auto max-h-[600px]">
                  <table className="w-full border-collapse font-mono text-[12px] leading-6">
                    <tbody>
                      {lines.map((line, index) => (
                        <tr key={index} className="hover:bg-slate-900/80">
                          <td className="select-none text-right pr-4 pl-4 text-slate-500 tabular-nums w-12 align-top border-r border-slate-800/80">
                            {index + 1}
                          </td>
                          <td className="pl-4 pr-6 whitespace-pre text-slate-100 align-top">
                            {line || ' '}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        /* Completed & Fixed Items Table */
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">
              Engineering Completions &amp; Bug Fixes Applied
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Your pasted bash script was truncated mid-way through MainActivity.kt and missing
              Android 11+ package visibility and CI build files. All issues below are resolved in the
              generated project.
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {ENGINEERING_FIXES.map((fix, idx) => (
              <div key={fix.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-start gap-4">
                <div className="w-28 shrink-0">
                  <span
                    className={`text-xs font-semibold ${
                      fix.severity === 'Critical'
                        ? 'text-red-700'
                        : fix.severity === 'Compatibility'
                          ? 'text-amber-700'
                          : 'text-indigo-700'
                    }`}
                  >
                    0{idx + 1}. {fix.severity}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <h3 className="text-sm font-semibold text-slate-900">{fix.title}</h3>
                    <span className="text-xs font-mono text-slate-500">{fix.file}</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{fix.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
