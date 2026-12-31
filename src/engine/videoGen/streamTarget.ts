type SavePickerFn = (options?: {
  suggestedName?: string;
  types?: Array<{ description?: string; accept: Record<string, string[]> }>;
}) => Promise<FileSystemFileHandle>;

type DirectoryPickerFn = (options?: {
  mode?: 'read' | 'readwrite';
}) => Promise<FileSystemDirectoryHandle>;

export function supportsFileSystemStreaming(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as { showSaveFilePicker?: SavePickerFn };
  return typeof win.showSaveFilePicker === 'function';
}

export function supportsDirectoryStreaming(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as { showDirectoryPicker?: DirectoryPickerFn };
  return typeof win.showDirectoryPicker === 'function';
}

export interface OpenedStreamFile {
  writable: FileSystemWritableFileStream;
  getFileSizeMb: () => Promise<number>;
  cleanup?: () => Promise<void>;
}

/**
 * Prompts the user for a single MP4 destination file so WebCodecs + mp4-muxer can
 * stream chunks straight to disk with flat RAM usage (safe for 1080p/2K/4K/8K long renders).
 * Returns `null` if unsupported, blocked by iframe policy, or cancelled by user.
 */
export async function openSingleMp4WritableStream(
  suggestedName: string,
): Promise<{ result: OpenedStreamFile | null; cancelled: boolean }> {
  if (!supportsFileSystemStreaming()) return { result: null, cancelled: false };
  const win = window as unknown as { showSaveFilePicker: SavePickerFn };
  try {
    const handle = await win.showSaveFilePicker({
      suggestedName,
      types: [{ description: 'MP4 Video', accept: { 'video/mp4': ['.mp4'] } }],
    });
    const writable = await handle.createWritable();
    return {
      cancelled: false,
      result: {
        writable,
        getFileSizeMb: async () => {
          try {
            const file = await handle.getFile();
            return Math.round((file.size / (1024 * 1024)) * 10) / 10;
          } catch {
            return 0;
          }
        },
      },
    };
  } catch (err) {
    const name = err instanceof DOMException ? err.name : '';
    if (name === 'AbortError') return { result: null, cancelled: true };
    return { result: null, cancelled: false };
  }
}

/**
 * Prompts the user once for an output folder to stream all batch MP4 episodes directly to disk.
 */
export async function openBatchOutputDirectory(): Promise<{
  dirHandle: FileSystemDirectoryHandle | null;
  cancelled: boolean;
}> {
  if (!supportsDirectoryStreaming()) return { dirHandle: null, cancelled: false };
  const win = window as unknown as { showDirectoryPicker: DirectoryPickerFn };
  try {
    const dirHandle = await win.showDirectoryPicker({ mode: 'readwrite' });
    return { dirHandle, cancelled: false };
  } catch (err) {
    const name = err instanceof DOMException ? err.name : '';
    if (name === 'AbortError') return { dirHandle: null, cancelled: true };
    return { dirHandle: null, cancelled: false };
  }
}

export async function openDirectoryMp4WritableStream(
  dirHandle: FileSystemDirectoryHandle,
  fileName: string,
): Promise<OpenedStreamFile> {
  const handle = await dirHandle.getFileHandle(fileName, { create: true });
  const writable = await handle.createWritable();
  return {
    writable,
    getFileSizeMb: async () => {
      try {
        const file = await handle.getFile();
        return Math.round((file.size / (1024 * 1024)) * 10) / 10;
      } catch {
        return 0;
      }
    },
  };
}
