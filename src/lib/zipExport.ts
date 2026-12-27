import JSZip from 'jszip';
import type { WorkspaceFile } from '../types/forge';

export async function downloadWorkspaceZip(files: WorkspaceFile[], projectName = 'forge-studio'): Promise<{ count: number; sizeKb: number }> {
  const zip = new JSZip();
  let totalBytes = 0;

  for (const file of files) {
    zip.file(file.path, file.content);
    totalBytes += new TextEncoder().encode(file.content).length;
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${projectName}.zip`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return {
    count: files.length,
    sizeKb: Number((totalBytes / 1024).toFixed(1)),
  };
}

export function downloadJsonExport(payload: unknown, fileName = 'forge-bundle.json'): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
