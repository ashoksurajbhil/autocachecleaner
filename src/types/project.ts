export interface AndroidProjectConfig {
  appName: string;
  applicationId: string;
  rootProjectName: string;
  minSdk: number;
  targetSdk: number;
  compileSdk: number;
  versionCode: number;
  versionName: string;
  intervalSeconds: number;
  clearCacheLabels: string[];
  storageLabels: string[];
  targetSettingsPackages: string[];
  includeQueriesManifestFix: boolean;
  includeGithubActionsWorkflow: boolean;
}

export interface ProjectFile {
  path: string;
  name: string;
  language: 'kotlin' | 'xml' | 'gradle' | 'yaml' | 'properties' | 'proguard' | 'bash' | 'markdown';
  category: 'kotlin' | 'resources' | 'gradle' | 'ci' | 'scripts';
  description: string;
  statusNote?: string;
  content: string;
}

export interface SimulatedApp {
  name: string;
  packageName: string;
  category: string;
  cacheKb: number;
  appSizeMb: number;
  userDataMb: number;
}

export interface SimulatorLogEntry {
  id: string;
  timestamp: string;
  message: string;
  kind: 'cycle' | 'manual' | 'assisted' | 'service' | 'system';
}

export interface EngineeringFix {
  id: string;
  file: string;
  title: string;
  detail: string;
  severity: 'Critical' | 'Compatibility' | 'Build';
}
