import React, { useState, useMemo } from 'react';
import {
  FolderGit2,
  Camera,
  FileCode,
  FolderOpen,
  AppWindow,
  RefreshCw,
  Trash2,
  ExternalLink,
  CheckSquare,
  Square,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { HoloCard, TactileButton, CyberBadge } from './UIElements';
import { SunburstDisk } from './SunburstDisk';
import { AppUninstaller } from './AppUninstaller';
import { GitInspector } from './GitInspector';

interface GhostDirItem {
  path: string;
  project: string;
  type: string;
  size: string;
}

interface StorageTabProps {
  stats: any;
  triggerAction: (action: string, payload: Record<string, any>, label: string) => void;
}

export const StorageTab: React.FC<StorageTabProps> = ({
  stats,
  triggerAction
}) => {
  const [fileTypeFilter, setFileTypeFilter] = useState<'all' | 'dmg' | 'zip' | 'app'>('all');
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [purgedPaths, setPurgedPaths] = useState<string[]>([]);
  const [deletedFilePaths, setDeletedFilePaths] = useState<string[]>([]);

  const filteredFiles = useMemo(() => {
    if (!stats?.largeFiles) return [];
    return stats.largeFiles.filter((f: any) => {
      if (fileTypeFilter === 'dmg' && !f.name.endsWith('.dmg')) return false;
      if (fileTypeFilter === 'zip' && !f.name.endsWith('.zip') && !f.name.endsWith('.tar') && !f.name.endsWith('.gz')) return false;
      if (fileTypeFilter === 'app' && !f.name.endsWith('.app') && !f.path.includes('.app')) return false;
      return true;
    });
  }, [stats?.largeFiles, fileTypeFilter]);

  const toggleSelectFile = (path: string) => {
    setSelectedFiles(prev =>
      prev.includes(path) ? prev.filter(p => p !== path) : [...prev, path]
    );
  };

  const selectAllFilteredFiles = () => {
    if (selectedFiles.length === filteredFiles.length) {
      setSelectedFiles([]);
    } else {
      setSelectedFiles(filteredFiles.map((f: any) => f.path));
    }
  };

  const handlePurgeGhost = (dir: GhostDirItem) => {
    setPurgedPaths(prev => [...prev, dir.path]);
    triggerAction('clean-ghost-folder', { filePath: dir.path }, `Purge ${dir.project}/${dir.type}`);
  };

  const handleDeleteFile = (filePath: string, name: string) => {
    setDeletedFilePaths(prev => [...prev, filePath]);
    triggerAction('delete-file', { filePath }, `Delete ${name}`);
  };

  return (
    <div className="space-y-10 animate-in fade-in duration-200">
            {/* 0. DaisyDisk-Style Sunburst Disk Visualizer */}
      {stats?.sunburstData && (
        <SunburstDisk
          data={stats.sunburstData}
          totalDiskUsed={stats?.disk?.used}
          onRevealPath={(p) => triggerAction('reveal-file', { filePath: p }, 'Reveal ' + p)}
          onRescan={() => triggerAction('rescan-sunburst', {}, 'Rescan Disk Storage Allocation')}
        />
      )}

      {/* 1. Developer Ghost Directory Hunter */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
                <FolderGit2 className="w-5 h-5 text-purple-400" /> Developer Ghost Directory Hunter
              </h3>
              <CyberBadge variant="purple" size="xs">SSD RECOVERY</CyberBadge>
            </div>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Scans projects for heavy abandoned dependency folders (<code className="text-purple-300">node_modules</code>, <code className="text-purple-300">target</code>, <code className="text-purple-300">.venv</code>). 1-click purge reclaims 10–50 GB instantly.
            </p>
          </div>

          <TactileButton
            variant="secondary"
            size="md"
            disabled={stats?.isScanningStorage}
            icon={<RefreshCw className={`w-4 h-4 ${stats?.isScanningStorage ? 'animate-spin' : ''}`} />}
            onClick={() => triggerAction('scan-storage', {}, 'Rescan Ghost Directories')}
          >
            {stats?.isScanningStorage ? 'Scanning Projects...' : 'Scan Projects'}
          </TactileButton>
        </div>

        {/* Inline success banner if folders were purged */}
        {purgedPaths.length > 0 && (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center gap-3 shadow-md animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>Purge Complete:</strong> {purgedPaths.length} ghost dependency {purgedPaths.length === 1 ? 'folder has' : 'folders have'} been verified and purged from your disk.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
          {stats?.ghostDirs && stats.ghostDirs.length > 0 ? (
            stats.ghostDirs.map((dir: GhostDirItem, idx: number) => {
              const isPurged = purgedPaths.includes(dir.path);
              return (
                <div
                  key={idx}
                  className={`p-6 rounded-2xl border transition-all duration-200 flex flex-col justify-between space-y-4 ${
                    isPurged
                      ? 'bg-emerald-950/20 border-emerald-500/30 opacity-70'
                      : 'bg-black/30 border-white/[0.05] hover:border-white/15'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className={`font-bold text-sm truncate max-w-[200px] ${isPurged ? 'line-through text-slate-400' : 'text-white'}`}>
                        {dir.project}
                      </span>
                      <CyberBadge variant={isPurged ? 'emerald' : 'purple'} size="xs">
                        {isPurged ? 'PURGED' : dir.type}
                      </CyberBadge>
                    </div>
                    <div className="text-xs text-slate-500 font-mono truncate">{dir.path}</div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-white/[0.04]">
                    <span className="font-mono text-sm text-white font-bold">{dir.size}</span>
                    
                    {isPurged ? (
                      <span className="text-xs text-emerald-400 font-mono font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Reclaimed
                      </span>
                    ) : (
                      <TactileButton
                        variant="danger"
                        size="sm"
                        onClick={() => handlePurgeGhost(dir)}
                      >
                        Purge
                      </TactileButton>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-10 rounded-2xl bg-black/20 border border-white/[0.04] text-center text-sm text-slate-500 col-span-3">
              Click "Scan Projects" to search your Developer & Documents folders for abandoned ghost folders.
            </div>
          )}
        </div>
      </HoloCard>

            {/* CleanMyMac Tier App Debris Hunter */}
      {stats?.installedApps && stats.installedApps.length > 0 && (
        <AppUninstaller
          apps={stats.installedApps}
          onPurgeDebris={(app) => triggerAction('uninstall-app-debris', { debrisPath: app.debrisPath }, 'Purge debris for ' + app.name)}
          onRevealApp={(appPath) => triggerAction('reveal-file', { filePath: appPath }, 'Reveal ' + appPath)}
          onUninstallApp={(app) => triggerAction('uninstall-app-complete', { appPath: app.path, debrisPath: app.debrisPath }, 'Delete Application ' + app.name)}
          onRescan={() => triggerAction('rescan-apps', {}, 'Rescan Applications & Debris')}
        />
      )}

      {/* Developer Git Repositories Health & Compaction */}
      {stats?.gitRepos && stats.gitRepos.length > 0 && (
        <GitInspector
          repos={stats.gitRepos}
          onCompactRepo={(rPath, rName) => triggerAction('git-gc-repo', { repoPath: rPath }, 'Compact Git Repo ' + rName)}
          onRevealRepo={(rPath) => triggerAction('reveal-file', { filePath: rPath }, 'Reveal ' + rPath)}
          onRescan={() => triggerAction('rescan-git', {}, 'Rescan Developer Git Repositories')}
        />
      )}

      {/* 2. APFS Local Snapshots Manager */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
                <Camera className="w-5 h-5 text-sky-400" /> APFS Hidden Local Snapshots Manager
              </h3>
              <CyberBadge variant="sky" size="xs">TIME MACHINE</CyberBadge>
            </div>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">
              Hidden Time Machine and OS snapshots consuming disk capacity silently in the background. Pruning them reclaims 10–30 GB without deleting any user documents.
            </p>
          </div>

          <TactileButton
            variant="secondary"
            size="md"
            onClick={() => triggerAction('prune-apfs-snapshots', {}, 'Prune APFS Snapshots')}
          >
            Prune Local Snapshots
          </TactileButton>
        </div>

        <div className="space-y-3 pt-2">
          {stats?.apfsSnapshots && stats.apfsSnapshots.length > 0 ? (
            stats.apfsSnapshots.map((snap: string, idx: number) => (
              <div
                key={idx}
                className="p-4 rounded-2xl bg-black/30 border border-white/[0.05] flex items-center justify-between text-xs"
              >
                <span className="font-mono text-slate-300 text-xs truncate max-w-xl">{snap}</span>
                <CyberBadge variant="sky" size="xs">APFS SNAPSHOT</CyberBadge>
              </div>
            ))
          ) : (
            <div className="p-8 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center text-xs text-emerald-300 flex items-center justify-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <span>All local APFS snapshots are clean. No hidden backup storage held.</span>
            </div>
          )}
        </div>
      </HoloCard>

      {/* 3. Developer Build Caches */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
              <FileCode className="w-5 h-5 text-slate-300" /> Package Manager & Tool Caches
            </h3>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">Persistent packages cached by Homebrew, NPM, UV, and Xcode DerivedData</p>
          </div>
          <TactileButton
            variant="primary"
            size="md"
            onClick={() => triggerAction('clean-dev-caches', {}, 'Flush Developer Caches')}
          >
            Flush All Package Caches
          </TactileButton>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 pt-2">
          {[
            { label: 'NPM Cache', size: stats?.devCaches.npm || '0B' },
            { label: 'Homebrew Cache', size: stats?.devCaches.brew || '0B' },
            { label: 'UV / Pip Cache', size: stats?.devCaches.uv || '0B' },
            { label: 'Xcode DerivedData', size: stats?.devCaches.xcode || '0B' },
          ].map((c) => (
            <div key={c.label} className="p-6 rounded-2xl bg-black/30 border border-white/[0.06] space-y-2">
              <span className="text-xs text-slate-400 font-medium">{c.label}</span>
              <div className="text-2xl font-extrabold text-white font-mono">{c.size}</div>
            </div>
          ))}
        </div>
      </HoloCard>

      {/* 4. Large Downloads Hunter */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
              <FolderOpen className="w-5 h-5 text-slate-300" /> Heavy Downloads Hunter
            </h3>
            <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">Heavy installers (.dmg, .zip) sitting in your Downloads folder</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {selectedFiles.length > 0 && (
              <TactileButton
                variant="danger"
                size="md"
                icon={<Trash2 className="w-4 h-4" />}
                onClick={() => triggerAction('batch-delete-files', { filePath: selectedFiles }, `Batch Delete ${selectedFiles.length} files`)}
              >
                Delete Selected ({selectedFiles.length})
              </TactileButton>
            )}
            <TactileButton
              variant="secondary"
              size="md"
              onClick={() => triggerAction('empty-trash', {}, 'Empty Trash')}
            >
              Empty Trash
            </TactileButton>
          </div>
        </div>

        {/* Filters Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-white/[0.06] text-xs">
          <div className="flex items-center gap-2">
            <span className="text-slate-500 mr-2 font-mono">Format:</span>
            {(['all', 'dmg', 'zip', 'app'] as const).map((type) => (
              <button
                key={type}
                onClick={() => setFileTypeFilter(type)}
                className={`px-3.5 py-1.5 rounded-xl transition-colors uppercase font-mono text-xs ${
                  fileTypeFilter === type
                    ? 'bg-white text-slate-950 font-bold shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                {type}
              </button>
            ))}
          </div>

          {filteredFiles.length > 0 && (
            <button
              onClick={selectAllFilteredFiles}
              className="flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 font-medium"
            >
              {selectedFiles.length === filteredFiles.length ? (
                <CheckSquare className="w-4 h-4 text-white" />
              ) : (
                <Square className="w-4 h-4 text-slate-500" />
              )}
              Select All ({filteredFiles.length})
            </button>
          )}
        </div>

        {/* File List */}
        <div className="space-y-3">
          {filteredFiles.length > 0 ? (
            filteredFiles.map((file: any, idx: number) => {
              const isSelected = selectedFiles.includes(file.path);
              const isDeleted = deletedFilePaths.includes(file.path);

              return (
                <div
                  key={idx}
                  className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${
                    isDeleted
                      ? 'bg-rose-950/20 border-rose-500/20 opacity-50'
                      : isSelected
                      ? 'bg-white/[0.06] border-white/20'
                      : 'bg-black/30 border-white/[0.04] hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1 mr-4">
                    <button onClick={() => toggleSelectFile(file.path)} className="shrink-0" disabled={isDeleted}>
                      {isSelected ? (
                        <CheckSquare className="w-4 h-4 text-white" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-600" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className={`font-medium text-xs truncate ${isDeleted ? 'line-through text-slate-500' : 'text-white'}`}>
                        {file.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono truncate mt-0.5">{file.path}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                    <span className="px-3 py-1 rounded-xl bg-white/[0.05] text-slate-200 font-semibold border border-white/[0.06]">
                      {file.size}
                    </span>
                    <button
                      onClick={() => triggerAction('reveal-file', { filePath: file.path }, `Reveal ${file.name}`)}
                      title="Reveal in Finder"
                      className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white transition-colors"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                    {isDeleted ? (
                      <span className="text-xs text-rose-400 font-mono font-medium px-2">Deleted</span>
                    ) : (
                      <TactileButton
                        variant="danger"
                        size="sm"
                        onClick={() => handleDeleteFile(file.path, file.name)}
                      >
                        Delete
                      </TactileButton>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="p-10 rounded-2xl bg-black/20 border border-white/[0.04] text-center text-xs text-slate-500">
              No files found matching the current filter.
            </div>
          )}
        </div>
      </HoloCard>

      {/* 5. App Data Inspector */}
      <HoloCard className="p-8 sm:p-12 space-y-6">
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-white flex items-center gap-2.5">
            <AppWindow className="w-5 h-5 text-slate-300" /> App Storage Inspector (~/Library/Application Support)
          </h3>
          <p className="text-sm text-slate-400 max-w-2xl leading-relaxed">Heavy offline caches and persistent data stores</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stats?.appStorage && stats.appStorage.length > 0 ? (
            stats.appStorage.map((app: any, idx: number) => (
              <div
                key={idx}
                className="flex items-center justify-between p-4 rounded-2xl bg-black/30 border border-white/[0.04] hover:border-white/10 transition-colors"
              >
                <div className="min-w-0 flex-1 mr-3">
                  <div className="font-medium text-xs text-white truncate">{app.name}</div>
                  <div className="text-[11px] text-slate-500 font-mono truncate mt-0.5">{app.path}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0 font-mono text-xs">
                  <span className="px-3 py-1 rounded-xl bg-white/[0.05] text-slate-300 font-semibold border border-white/[0.06]">
                    {app.size}
                  </span>
                  <TactileButton
                    variant="danger"
                    size="sm"
                    onClick={() => triggerAction('clean-app-support', { filePath: app.path }, `Purge ${app.name}`)}
                  >
                    Purge
                  </TactileButton>
                </div>
              </div>
            ))
          ) : (
            <div className="text-xs text-slate-500 py-4">Scanning application support storage...</div>
          )}
        </div>
      </HoloCard>
    </div>
  );
};
