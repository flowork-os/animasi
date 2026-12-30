import { Download, Upload } from 'lucide-react';

interface BackupTabProps {
  storageBytes: number;
  onExportBackup: () => void;
  onTriggerImport: () => void;
}

export function BackupTab({ storageBytes, onExportBackup, onTriggerImport }: BackupTabProps) {
  return (
    <div className="flex items-center gap-3 h-full">
      <div className="p-3 rounded-lg bg-slate-800/70 border border-slate-600/40 w-64 shrink-0 space-y-1.5">
        <div className="text-xs font-bold text-slate-100">Cadangan &amp; Pulihkan (.JSON)</div>
        <div className="text-[11px] text-slate-400">
          Penyimpanan lokal: <span className="font-mono-num text-amber-300">{(storageBytes / 1024).toFixed(1)} KB</span>
        </div>
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Ekspor
          </button>
          <button
            type="button"
            onClick={onTriggerImport}
            className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-slate-700 hover:bg-slate-600 text-slate-100 text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" /> Impor
          </button>
        </div>
      </div>
      <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-600/30 w-72 shrink-0 text-[11px] text-slate-300 leading-relaxed">
        <div className="font-semibold text-slate-100 mb-1">Kompatibilitas Linux Desktop</div>
        Semua peta, bentuk bukit, cat tanah, jalur RUN, dan konfigurasi visual disimpan lokal sehingga bisa dibuka kembali di browser Linux maupun aplikasi desktop AppImage/DEB.
      </div>
    </div>
  );
}
