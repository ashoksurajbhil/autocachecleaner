import JSZip from 'jszip';
import { AndroidProjectConfig, ProjectFile } from '../types/project';

export async function downloadProjectZip(
  config: AndroidProjectConfig,
  files: ProjectFile[]
): Promise<void> {
  const zip = new JSZip();
  const rootFolder = zip.folder(config.rootProjectName) ?? zip;

  for (const file of files) {
    rootFolder.file(file.path, file.content);
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  triggerBlobDownload(blob, `${config.rootProjectName}-SignedRelease.zip`);
}

export function downloadTextFile(filename: string, content: string, mimeType = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mimeType });
  triggerBlobDownload(blob, filename);
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
