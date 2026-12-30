import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Copy,
  Download,
  Image as ImageIcon,
  Megaphone,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Shield,
  Shuffle,
  Trash2,
  Type,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  AD_MEDIA_FORMAT_TIP,
  AD_STYLE_DIMS,
  DEFAULT_EMPTY_WASH_AD_EMAIL,
  MAX_COPIES_PER_AD,
  MAX_TOTAL_AD_BILLBOARDS,
  countTotalAdInstances,
  createDefaultAdItem,
  evaluateMediaFit,
  exportAdCampaignsJson,
  importAdCampaignsJson,
  type AdBillboardItem,
  type AdBillboardsConfig,
  type AdFrameStyle,
  type AdMediaFit,
  type AdSpreadPattern,
} from '../sim/adBillboards.ts';
import {
  AD_MODE_ORDER,
  AD_MODE_POLICY_TABLE,
  MRC_MIN_SCREEN_COVERAGE,
  MRC_MIN_VIEWABLE_SEC,
  type AdModeKey,
  type AdValidationReport,
  type AdVideoFormat,
} from '../sim/adPlatform.ts';
import {
  clearProofOfPlayEntries,
  exportProofOfPlayCsv,
  loadProofOfPlayEntries,
  summarizeProofOfPlay,
  type ProofOfPlayEntry,
} from '../sim/adProofOfPlay.ts';
import { deleteAdMediaBlob, resolveAdMediaUrl, saveAdMediaBlob } from '../engine/adMediaStore.ts';

function readMediaDimensions(file: File, kind: 'image' | 'video'): Promise<{ width?: number; height?: number }> {
  return new Promise((resolve) => {
    if (typeof URL === 'undefined') {
      resolve({});
      return;
    }
    const tmpUrl = URL.createObjectURL(file);
    const done = (w?: number, h?: number) => {
      URL.revokeObjectURL(tmpUrl);
      resolve({ width: w && w > 0 ? Math.round(w) : undefined, height: h && h > 0 ? Math.round(h) : undefined });
    };
    if (kind === 'image') {
      const img = new Image();
      img.onload = () => done(img.naturalWidth, img.naturalHeight);
      img.onerror = () => done();
      img.src = tmpUrl;
    } else {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => done(v.videoWidth, v.videoHeight);
      v.onerror = () => done();
      v.src = tmpUrl;
    }
  });
}

interface AdBillboardsModalProps {
  open: boolean;
  config: AdBillboardsConfig;
  validationReport?: AdValidationReport | null;
  onChange: (next: AdBillboardsConfig) => void;
  onResetFallen: () => void;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}

const FRAME_SWATCHES = ['#f59e0b', '#38bdf8', '#a855f7', '#ef4444', '#10b981', '#ec4899', '#f8fafc'];

function AdPreviewBox({ item }: { item: AdBillboardItem }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    if (item.kind === 'text' || !item.mediaId) {
      setUrl(null);
      return;
    }
    resolveAdMediaUrl(item.mediaId).then((resolved) => {
      if (alive) setUrl(resolved);
    });
    return () => {
      alive = false;
    };
  }, [item.kind, item.mediaId]);

  const isPortrait = item.style === 'totem';
  const boxCls = isPortrait ? 'w-20 h-28' : 'w-32 h-20';
  const fitCls = item.fitMode === 'contain' ? 'object-contain' : 'object-cover';

  if (item.kind === 'image' && url) {
    return (
      <div
        className={`${boxCls} rounded-md overflow-hidden shrink-0 border-2`}
        style={{ borderColor: item.frameColor, backgroundColor: item.bgColor }}
      >
        <img src={url} alt={item.text || 'Preview gambar reklame'} className={`w-full h-full ${fitCls}`} />
      </div>
    );
  }

  if (item.kind === 'video' && url) {
    return (
      <div
        className={`${boxCls} rounded-md overflow-hidden shrink-0 border-2 relative`}
        style={{ borderColor: item.frameColor, backgroundColor: item.bgColor }}
      >
        <video
          src={url}
          muted
          loop
          autoPlay
          playsInline
          className={`w-full h-full ${fitCls}`}
        />
        <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/75 text-[9px] font-bold text-white uppercase">
          VID
        </span>
      </div>
    );
  }

  return (
    <div
      className={`${boxCls} rounded-md overflow-hidden shrink-0 border-2 flex flex-col items-center justify-center px-2 text-center select-none`}
      style={{
        borderColor: item.frameColor,
        backgroundColor: item.bgColor,
        color: item.textColor,
      }}
    >
      <div className="text-[10px] font-extrabold leading-tight line-clamp-2 uppercase tracking-tight">
        {item.text || 'PROMO BISNIS'}
      </div>
      {item.subtext && (
        <div
          className="text-[8px] font-semibold leading-tight mt-0.5 line-clamp-1"
          style={{ color: item.frameColor }}
        >
          {item.subtext}
        </div>
      )}
    </div>
  );
}

type ModalTab = 'ads' | 'policy' | 'proof';

const MODE_SHORT_LABEL: Record<AdModeKey, string> = {
  colors: 'Warna',
  spell: 'Eja',
  az: 'A→Z',
  shapes: 'Shape',
  quiz: 'Quiz',
  manual: 'Manual',
};

function triggerTextDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function AdBillboardsModal({
  open,
  config,
  validationReport,
  onChange,
  onResetFallen,
  onClose,
  onNotify,
}: AdBillboardsModalProps) {
  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const importJsonRef = useRef<HTMLInputElement | null>(null);
  const replaceTargetRef = useRef<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<ModalTab>('ads');
  const [proofEntries, setProofEntries] = useState<Record<string, ProofOfPlayEntry>>({});

  useEffect(() => {
    if (open && activeTab === 'proof') {
      setProofEntries(loadProofOfPlayEntries());
    }
  }, [open, activeTab]);

  if (!open) return null;

  const totalInstances = countTotalAdInstances(config);
  const remainingSlots = Math.max(0, MAX_TOTAL_AD_BILLBOARDS - totalInstances);

  const updateItem = (id: string, patch: Partial<AdBillboardItem>) => {
    onChange({
      ...config,
      items: config.items.map((it) => (it.id === id ? { ...it, ...patch } : it)),
    });
  };

  const handleAddText = () => {
    if (remainingSlots <= 0) {
      onNotify?.(`Maksimal ${MAX_TOTAL_AD_BILLBOARDS} plang reklame di peta.`);
      return;
    }
    const nextItem = createDefaultAdItem('text', {
      text: `BRAND ANDA #${config.items.length + 1}`,
      subtext: 'Kunjungi Toko Kami',
      frameColor: FRAME_SWATCHES[config.items.length % FRAME_SWATCHES.length],
    });
    onChange({ ...config, enabled: true, items: [...config.items, nextItem] });
  };

  const handleUploadNew = async (file: File | null, kind: 'image' | 'video') => {
    if (!file) return;
    if (remainingSlots <= 0) {
      onNotify?.(`Maksimal ${MAX_TOTAL_AD_BILLBOARDS} plang reklame di peta.`);
      return;
    }
    setBusy(true);
    try {
      const mediaId = `admedia_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5).toString(36)}`;
      const dims = await readMediaDimensions(file, kind);
      await saveAdMediaBlob(mediaId, file);
      const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 40) || (kind === 'video' ? 'Video Iklan' : 'Gambar Iklan');
      // Auto-pick ideal frame orientation based on uploaded media aspect ratio!
      const autoStyle: AdFrameStyle =
        dims.width && dims.height
          ? dims.width / dims.height < 0.85
            ? 'totem'
            : dims.width / dims.height >= 2.05
              ? 'billboard'
              : 'videotron'
          : kind === 'video'
            ? 'videotron'
            : 'billboard';
      const nextItem = createDefaultAdItem(kind, {
        text: cleanName,
        mediaId,
        mediaName: file.name,
        mediaMime: file.type || (kind === 'video' ? 'video/mp4' : 'image/png'),
        mediaWidth: dims.width,
        mediaHeight: dims.height,
        style: autoStyle,
        fitMode: 'cover',
        frameColor: kind === 'video' ? '#a855f7' : '#38bdf8',
      });
      onChange({ ...config, enabled: true, items: [...config.items, nextItem] });
      onNotify?.(
        `Reklame ${kind === 'video' ? 'video' : 'gambar'} ditambahkan${dims.width && dims.height ? ` (${dims.width}×${dims.height} px · ${AD_STYLE_DIMS[autoStyle].label})` : ''}.`,
      );
    } catch {
      onNotify?.('Gagal menyimpan file reklame (kapasitas browser penuh?).');
    } finally {
      setBusy(false);
    }
  };

  const handleReplaceMedia = async (file: File | null) => {
    const targetId = replaceTargetRef.current;
    replaceTargetRef.current = null;
    if (!file || !targetId) return;
    const target = config.items.find((it) => it.id === targetId);
    if (!target) return;
    const isVideo = file.type.startsWith('video/');
    setBusy(true);
    try {
      if (target.mediaId) {
        const stillUsed = config.items.some((it) => it.id !== targetId && it.mediaId === target.mediaId);
        if (!stillUsed) await deleteAdMediaBlob(target.mediaId);
      }
      const dims = await readMediaDimensions(file, isVideo ? 'video' : 'image');
      const mediaId = `admedia_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5).toString(36)}`;
      await saveAdMediaBlob(mediaId, file);
      updateItem(targetId, {
        kind: isVideo ? 'video' : 'image',
        mediaId,
        mediaName: file.name,
        mediaMime: file.type || (isVideo ? 'video/mp4' : 'image/png'),
        mediaWidth: dims.width,
        mediaHeight: dims.height,
      });
      onNotify?.(`Media reklame diganti: ${file.name}`);
    } catch {
      onNotify?.('Gagal mengganti file reklame.');
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = (item: AdBillboardItem) => {
    if (remainingSlots <= 0) {
      onNotify?.(`Maksimal ${MAX_TOTAL_AD_BILLBOARDS} plang reklame di peta.`);
      return;
    }
    const copy: AdBillboardItem = {
      ...item,
      id: `ad_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5).toString(36)}`,
      copies: 1,
    };
    onChange({ ...config, items: [...config.items, copy] });
  };

  const handleDelete = async (item: AdBillboardItem) => {
    const nextItems = config.items.filter((it) => it.id !== item.id);
    onChange({ ...config, items: nextItems });
    if (item.mediaId && !nextItems.some((it) => it.mediaId === item.mediaId)) {
      await deleteAdMediaBlob(item.mediaId);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Manajer Reklame Bisnis"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-4xl max-h-[88vh] flex flex-col rounded-xl bg-[#0b111b]/98 border border-slate-600/40 shadow-2xl overflow-hidden text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/60 bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Megaphone className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight flex items-center gap-2">
                Reklame Bisnis
                <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600/50 text-amber-300">
                  {totalInstances}/{MAX_TOTAL_AD_BILLBOARDS} plang
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Bebas area floworkos.com &amp; FLOW KIDS TV · Semua iklan dirotasi bergiliran · Find It!: min target 36m, min billboard 78m, maks 12 plang (1 ya, 2–3 tidak loop)
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-md bg-slate-950/80 border border-slate-700/60 p-0.5 text-[11px]">
              {(
                [
                  ['ads', 'Reklame'],
                  ['policy', 'Policy & Peta'],
                  ['proof', 'Proof of Play'],
                ] as Array<[ModalTab, string]>
              ).map(([tabKey, tabLabel]) => (
                <button
                  key={tabKey}
                  type="button"
                  onClick={() => setActiveTab(tabKey)}
                  className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer ${
                    activeTab === tabKey
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tabLabel}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Reklame"
              className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/60 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {activeTab === 'policy' && (
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-slate-900/75 border border-slate-700/60">
              <div>
                <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-emerald-400" />
                  Proteksi Sponsor Mode Edukasi
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5">
                  Billboard tetap berdiri utuh (hanya goyang ringan) saat tersenggol di semua mode edukasi agar logo sponsor tetap terbaca.
                </div>
              </div>
              <label className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-xs font-semibold text-emerald-200 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={config.protectInEdu !== false}
                  onChange={(e) => onChange({ ...config, protectInEdu: e.target.checked })}
                  className="accent-emerald-400"
                />
                <span>{config.protectInEdu !== false ? 'Aktif' : 'Nonaktif'}</span>
              </label>
            </div>

            <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-700/60 space-y-2">
              <div className="text-xs font-bold text-slate-100">
                Status Validator Peta Aktif
              </div>
              {validationReport ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span
                      className={`px-2 py-0.5 rounded font-bold border ${
                        validationReport.ok
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                          : 'bg-amber-500/15 text-amber-200 border-amber-400/40'
                      }`}
                    >
                      {validationReport.ok ? 'VALID & BEBAS BRANDING' : `${validationReport.issues.length} PERINGATAN`}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono-num">
                      Mode: {AD_MODE_POLICY_TABLE[validationReport.mode].label}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono-num">
                      Slot: {validationReport.placedCount}/{validationReport.maxAllowed}
                    </span>
                    {validationReport.minObservedSpacingM !== null && (
                      <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-300 font-mono-num">
                        Jarak Min: {validationReport.minObservedSpacingM}m
                      </span>
                    )}
                  </div>
                  {validationReport.issues.length > 0 && (
                    <ul className="space-y-1 text-[11px] text-amber-200 list-disc pl-5">
                      {validationReport.issues.slice(0, 6).map((iss, idx) => (
                        <li key={`${iss.instanceId}_${idx}`}>{iss.message}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="text-[11px] text-slate-400">
                  Menunggu laporan validasi dari peta 3D aktif.
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-700/60 overflow-hidden">
              <div className="px-3 py-2 bg-slate-900/90 border-b border-slate-700/60 text-xs font-bold text-slate-100">
                Tabel Aturan Tunggal (Single Source of Truth)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-950/70 text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Mode</th>
                      <th className="px-3 py-2 font-semibold">Aturan Penempatan</th>
                      <th className="px-3 py-2 font-semibold">Maks Slot</th>
                      <th className="px-3 py-2 font-semibold">Proteksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {AD_MODE_ORDER.map((mk) => {
                      const pol = AD_MODE_POLICY_TABLE[mk];
                      return (
                        <tr key={mk} className="bg-slate-900/40">
                          <td className="px-3 py-2 font-bold text-amber-300 whitespace-nowrap">{pol.label}</td>
                          <td className="px-3 py-2 text-slate-300">{pol.description}</td>
                          <td className="px-3 py-2 font-mono-num text-slate-200 whitespace-nowrap">{pol.maxBillboards}</td>
                          <td className="px-3 py-2 whitespace-nowrap">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                pol.protectByDefault
                                  ? 'bg-emerald-500/15 text-emerald-300'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {pol.protectByDefault ? 'Tegak' : 'Bisa Jatuh'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'proof' && (() => {
          const rows = summarizeProofOfPlay(proofEntries);
          const totalImp = rows.reduce((s, r) => s + r.totalImpressions, 0);
          const totalSec = rows.reduce((s, r) => s + r.totalViewableSec, 0);
          return (
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-slate-900/75 border border-slate-700/60">
                <div>
                  <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-sky-400" />
                    Laporan Tayang IAB / MRC (Proof of Play)
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Dihitung sah jika ≥ {Math.round(MRC_MIN_SCREEN_COVERAGE * 100)}% bidang iklan masuk layar selama minimal {MRC_MIN_VIEWABLE_SEC.toFixed(1)} detik terus-menerus.
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={Object.keys(proofEntries).length === 0}
                    onClick={() => {
                      const csv = exportProofOfPlayCsv(proofEntries);
                      triggerTextDownload('proof-of-play-reklame.csv', csv, 'text/csv;charset=utf-8');
                      onNotify?.('Laporan Proof of Play (CSV) diunduh.');
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-40 border border-sky-400/40 text-sky-200 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Ekspor CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      clearProofOfPlayEntries();
                      setProofEntries({});
                      onNotify?.('Data Proof of Play direset.');
                    }}
                    className="px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-slate-300 cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-700/50">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Impresi Sah</div>
                  <div className="text-xl font-black font-mono-num text-amber-300 mt-0.5">{totalImp}</div>
                </div>
                <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-700/50">
                  <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Durasi Tayang</div>
                  <div className="text-xl font-black font-mono-num text-emerald-300 mt-0.5">{totalSec.toFixed(1)} dtk</div>
                </div>
              </div>

              <div className="rounded-lg border border-slate-700/60 overflow-hidden">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-slate-950/70 text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Kampanye / Iklan</th>
                      <th className="px-3 py-2 font-semibold">Impresi Sah</th>
                      <th className="px-3 py-2 font-semibold">Durasi</th>
                      <th className="px-3 py-2 font-semibold">Mode</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/80">
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="px-3 py-8 text-center text-slate-500">
                          Belum ada tayangan tercatat. Putar simulasi 3D saat billboard terlihat di kamera.
                        </td>
                      </tr>
                    ) : (
                      rows.map((r) => (
                        <tr key={r.campaignId} className="bg-slate-900/40">
                          <td className="px-3 py-2 font-semibold text-slate-100">{r.label}</td>
                          <td className="px-3 py-2 font-mono-num text-amber-300 font-bold">{r.totalImpressions}</td>
                          <td className="px-3 py-2 font-mono-num text-emerald-300">{r.totalViewableSec.toFixed(1)} dtk</td>
                          <td className="px-3 py-2 text-slate-400">
                            {r.modes.map((m) => MODE_SHORT_LABEL[m]).join(', ')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          );
        })()}

        {activeTab === 'ads' && (
        <>

        {/* Global Controls */}
        <div className="px-4 py-3 border-b border-slate-700/50 bg-slate-900/40 flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-800/80 border border-slate-600/40 text-xs font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={config.enabled}
              onChange={(e) => onChange({ ...config, enabled: e.target.checked })}
              className="accent-amber-500"
            />
            <span>Aktif</span>
          </label>

          <div className="flex items-center rounded-md border border-slate-600/40 bg-slate-800/60 p-0.5 text-[11px]">
            {(
              [
                ['wash_only', 'Alat Pencucian'],
                ['random_all', 'Acak Merata'],
                ['center_cluster', 'Area Tengah'],
                ['ring', 'Keliling'],
              ] as Array<[AdSpreadPattern, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => onChange({ ...config, pattern: val, modeVersion: 2 })}
                className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
                  config.pattern === val
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div
            className="flex items-center rounded-md border border-rose-500/40 bg-slate-900/80 p-0.5 text-[11px]"
            title="Auto: ikut rasio rekaman. 9:16 Shorts mengubah iklan menjadi Gerbang Tengah (bisa dilewati) + Banner Aspal!"
          >
            {(
              [
                ['auto', 'Auto'],
                ['16:9', '16:9 Panjang'],
                ['9:16', '9:16 Shorts'],
              ] as Array<[AdVideoFormat, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => onChange({ ...config, videoFormat: val })}
                className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
                  (config.videoFormat ?? 'auto') === val
                    ? val === '9:16'
                      ? 'bg-rose-500 text-white'
                      : 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <label
            title="Tampilkan batas aman tombol Like/Komentar & caption di bingkai 9:16 saat preview (tidak ikut terekam)"
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-rose-500/10 border border-rose-400/35 text-[11px] font-medium text-rose-200 cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={config.showShortsSafeZone !== false}
              onChange={(e) => onChange({ ...config, showShortsSafeZone: e.target.checked })}
              className="accent-rose-500"
            />
            <span>Safe Zone</span>
          </label>

          {config.pattern !== 'wash_only' && (
            <label
              title="Di semua mode Edukasi (Eja Kata, A→Z, Shape, Warna, Find It!), reklame otomatis dipasang strategis di pinggir jalur & dekat blok"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-semibold text-emerald-200 cursor-pointer select-none"
            >
              <input
                type="checkbox"
                checked={config.autoEduStrategic}
                onChange={(e) => onChange({ ...config, autoEduStrategic: e.target.checked })}
                className="accent-emerald-400"
              />
              <span>Strategis Edukasi</span>
            </label>
          )}

          <label className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-slate-800/60 border border-slate-600/40 text-[11px] font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={config.doubleSided}
              onChange={(e) => onChange({ ...config, doubleSided: e.target.checked })}
              className="accent-amber-500"
            />
            <span>2 Sisi</span>
          </label>

          <label
            title="Jika mati, reklame yang ditabrak akan tetap tergeletak jatuh di tanah"
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-slate-800/60 border border-slate-600/40 text-[11px] font-medium cursor-pointer select-none"
          >
            <input
              type="checkbox"
              checked={config.respawnOnHit}
              onChange={(e) => onChange({ ...config, respawnOnHit: e.target.checked })}
              className="accent-amber-500"
            />
            <span>Bangkit Lagi</span>
          </label>

          <div className="flex items-center gap-1.5 ml-auto">
            {config.pattern !== 'wash_only' && (
              <button
                type="button"
                onClick={() => {
                  onChange({ ...config, seed: Math.floor(Math.random() * 1e6) + 1 });
                  onResetFallen();
                  onNotify?.('Sebaran reklame diacak ulang!');
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-sky-300 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>Acak Sebaran</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                onResetFallen();
                onNotify?.('Semua reklame yang jatuh didirikan ulang.');
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-emerald-300 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Berdirikan Ulang</span>
            </button>
          </div>
        </div>

        {/* Add Buttons */}
        <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center gap-2 bg-[#0d1420]">
          <button
            type="button"
            disabled={busy || remainingSlots <= 0}
            onClick={handleAddText}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 cursor-pointer"
          >
            <Type className="w-3.5 h-3.5" />
            <span>+ Reklame Teks</span>
          </button>
          <button
            type="button"
            disabled={busy || remainingSlots <= 0}
            onClick={() => imageInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-45 text-sky-200 border border-sky-400/40 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>+ Upload Gambar</span>
          </button>
          <button
            type="button"
            disabled={busy || remainingSlots <= 0}
            onClick={() => videoInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-violet-500/20 hover:bg-violet-500/30 disabled:opacity-45 text-violet-200 border border-violet-400/40 cursor-pointer"
          >
            <Video className="w-3.5 h-3.5" />
            <span>+ Upload Video</span>
          </button>

          <input
            ref={imageInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              e.target.value = '';
              void handleUploadNew(f, 'image');
            }}
          />
          <input
            ref={videoInputRef}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              e.target.value = '';
              void handleUploadNew(f, 'video');
            }}
          />
          <input
            ref={replaceInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              e.target.value = '';
              void handleReplaceMedia(f);
            }}
          />
          <input
            ref={importJsonRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (!f) return;
              f.text().then((txt) => {
                const parsed = importAdCampaignsJson(txt);
                if (!parsed) {
                  onNotify?.('File JSON kampanye tidak valid.');
                  return;
                }
                onChange(parsed);
                onNotify?.(`Kampanye diimpor (${parsed.items.length} iklan).`);
              });
            }}
          />
          <div className="flex items-center gap-1.5 ml-auto">
            {busy && <span className="text-[11px] text-amber-300 mr-1">Menyimpan file...</span>}
            <button
              type="button"
              onClick={() => {
                const json = exportAdCampaignsJson(config);
                triggerTextDownload('kampanye-reklame.json', json, 'application/json');
                onNotify?.('Konfigurasi kampanye (JSON) diekspor.');
              }}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-slate-200 cursor-pointer"
            >
              <Download className="w-3 h-3" />
              <span>Ekspor JSON</span>
            </button>
            <button
              type="button"
              onClick={() => importJsonRef.current?.click()}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-slate-200 cursor-pointer"
            >
              <Upload className="w-3 h-3" />
              <span>Impor JSON</span>
            </button>
          </div>
        </div>

        {/* Recommended Image & Video Size Guide */}
        <div className="px-4 py-2 border-b border-slate-800/90 bg-slate-950/60">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
            {(Object.keys(AD_STYLE_DIMS) as AdFrameStyle[]).map((st) => {
              const info = AD_STYLE_DIMS[st];
              return (
                <div
                  key={st}
                  className="px-2.5 py-1.5 rounded-md bg-slate-900/80 border border-slate-700/60 flex flex-col gap-0.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-bold text-slate-200">{info.label}</span>
                    <span className="font-mono-num text-amber-300">{info.recommendedPx}</span>
                  </div>
                  <div className="text-slate-400">
                    {info.ratioLabel} · HD: {info.altPx}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="text-[10px] text-slate-400 mt-1.5">
            {AD_MEDIA_FORMAT_TIP}
          </div>
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {config.items.length === 0 ? (
            <div className="py-12 flex flex-col items-center justify-center text-center border border-dashed border-slate-700 rounded-xl bg-slate-900/30">
              <Megaphone className="w-9 h-9 text-slate-600 mb-2.5" />
              <div className="text-sm font-semibold text-slate-300">
                {config.pattern === 'wash_only' ? 'Slot Reklame Default Aktif' : 'Belum ada reklame dipasang'}
              </div>
              <div className="text-xs text-slate-400 mt-1 max-w-md">
                {config.pattern === 'wash_only' ? (
                  <>
                    Setiap alat pencucian dan seluruh jalur mode Edukasi (<strong>A→Z, Eja Kata, Shape, Warna, Find It!</strong>) sudah 1 paket dengan plang reklame berjarak anti-spam bertuliskan{' '}
                    <span className="text-amber-300 font-semibold">
                      &ldquo;ADVERTISE HERE — To place an advertisement, contact {DEFAULT_EMPTY_WASH_AD_EMAIL}&rdquo;
                    </span>
                    . Tambahkan iklan teks, gambar, atau video di atas untuk menggantinya!
                  </>
                ) : (
                  'Tambahkan teks promo, upload gambar banner, atau video iklan. Semua reklame dijaga jarak minimal anti-spam otomatis dan jatuh saat ditabrak.'
                )}
              </div>
              <button
                type="button"
                onClick={handleAddText}
                className="mt-4 flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Buat Reklame Pertama</span>
              </button>
            </div>
          ) : (
            config.items.map((item, idx) => (
              <div
                key={item.id}
                className="p-3 rounded-lg bg-slate-900/75 border border-slate-700/60 flex flex-col sm:flex-row gap-3 items-start"
              >
                <AdPreviewBox item={item} />

                <div className="flex-1 min-w-0 w-full space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600/40 shrink-0">
                        #{idx + 1} · {item.kind === 'video' ? 'VIDEO' : item.kind === 'image' ? 'GAMBAR' : 'TEKS'}
                      </span>
                      <span className="text-xs text-slate-400 truncate">
                        {item.kind === 'text' ? 'Iklan Teks Tetap' : item.mediaName || 'File Media'}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDuplicate(item)}
                        title="Duplikat kartu reklame"
                        className="p-1.5 rounded hover:bg-slate-700/70 text-slate-300 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        title="Hapus reklame"
                        className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {item.kind === 'text' ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={item.text}
                        maxLength={80}
                        placeholder="Judul utama reklame"
                        onChange={(e) => updateItem(item.id, { text: e.target.value })}
                        className="px-2.5 py-1.5 rounded-md bg-slate-950/90 border border-slate-600/50 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                      />
                      <input
                        type="text"
                        value={item.subtext}
                        maxLength={100}
                        placeholder="Subjudul / Kontak / Website"
                        onChange={(e) => updateItem(item.id, { subtext: e.target.value })}
                        className="px-2.5 py-1.5 rounded-md bg-slate-950/90 border border-slate-600/50 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  ) : (() => {
                    const fitInfo = evaluateMediaFit(item.mediaWidth, item.mediaHeight, item.style);
                    const badgeCls =
                      fitInfo.status === 'ideal'
                        ? 'text-emerald-300 bg-emerald-500/15 border-emerald-400/35'
                        : fitInfo.status === 'mismatch'
                          ? 'text-amber-200 bg-amber-500/15 border-amber-400/40'
                          : 'text-sky-200 bg-sky-500/15 border-sky-400/30';
                    return (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            replaceTargetRef.current = item.id;
                            replaceInputRef.current?.click();
                          }}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-slate-200 cursor-pointer"
                        >
                          <Upload className="w-3 h-3" />
                          <span>Ganti File</span>
                        </button>
                        <div className="flex items-center rounded-md bg-slate-950/80 border border-slate-700/60 p-0.5 text-[10px]">
                          {(
                            [
                              ['cover', 'Penuh (Crop)'],
                              ['contain', 'Utuh (Pas)'],
                            ] as Array<[AdMediaFit, string]>
                          ).map(([val, lbl]) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => updateItem(item.id, { fitMode: val })}
                              className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                                (item.fitMode ?? 'cover') === val
                                  ? 'bg-sky-500/30 text-sky-200'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {lbl}
                            </button>
                          ))}
                        </div>
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-medium ${badgeCls}`}>
                          {fitInfo.message}
                        </span>
                        {fitInfo.status === 'mismatch' && fitInfo.suggestedStyle !== item.style && (
                          <button
                            type="button"
                            onClick={() => updateItem(item.id, { style: fitInfo.suggestedStyle })}
                            className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 cursor-pointer"
                          >
                            Pakai {AD_STYLE_DIMS[fitInfo.suggestedStyle].label}
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {/* Frame Style, Color, Scale, Copies */}
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <div className="flex items-center rounded-md bg-slate-950/70 border border-slate-700/60 p-0.5 text-[10px]">
                      {(Object.keys(AD_STYLE_DIMS) as AdFrameStyle[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateItem(item.id, { style: st })}
                          className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                            item.style === st
                              ? 'bg-slate-700 text-amber-300'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {st === 'billboard' ? 'Billboard' : st === 'videotron' ? 'Videotron' : 'Totem'}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-1">
                      {FRAME_SWATCHES.map((sw) => (
                        <button
                          key={sw}
                          type="button"
                          aria-label={`Warna bingkai ${sw}`}
                          onClick={() => updateItem(item.id, { frameColor: sw })}
                          className={`w-4 h-4 rounded-full border cursor-pointer ${
                            item.frameColor.toLowerCase() === sw.toLowerCase()
                              ? 'border-white scale-110'
                              : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: sw }}
                        />
                      ))}
                    </div>

                    {item.kind === 'text' && (
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <span>BG</span>
                          <input
                            type="color"
                            value={item.bgColor}
                            onChange={(e) => updateItem(item.id, { bgColor: e.target.value })}
                            className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                          />
                        </label>
                        <label className="flex items-center gap-1 cursor-pointer">
                          <span>Teks</span>
                          <input
                            type="color"
                            value={item.textColor}
                            onChange={(e) => updateItem(item.id, { textColor: e.target.value })}
                            className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                          />
                        </label>
                      </div>
                    )}

                    <label className="flex items-center gap-1.5 text-[10px] text-slate-300 ml-auto">
                      <span>Ukuran {item.scale.toFixed(1)}×</span>
                      <input
                        type="range"
                        min={0.7}
                        max={1.6}
                        step={0.1}
                        value={item.scale}
                        onChange={(e) => updateItem(item.id, { scale: Number(e.target.value) })}
                        className="w-16 accent-amber-500"
                      />
                    </label>

                    <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
                      <span>Jumlah</span>
                      <select
                        value={item.copies}
                        onChange={(e) => updateItem(item.id, { copies: Number(e.target.value) })}
                        className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-600/60 text-amber-300 font-mono-num text-[11px] cursor-pointer"
                      >
                        {Array.from({ length: MAX_COPIES_PER_AD }, (_, i) => i + 1).map((n) => (
                          <option key={n} value={n}>
                            {n}×
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  {/* Commercial Campaign Controls: Active/Pause, Protected Slot, Schedule & Mode Targeting */}
                  <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-800/80 text-[10px]">
                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { paused: !item.paused })}
                      className={`flex items-center gap-1 px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                        item.paused
                          ? 'bg-slate-800 border-slate-600/60 text-slate-400'
                          : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                      }`}
                    >
                      {item.paused ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                      <span>{item.paused ? 'Pause' : 'Tayang'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { protectedSlot: !item.protectedSlot })}
                      title="Jika aktif, reklame selalu berdiri utuh (hanya goyang ringan) di semua mode"
                      className={`flex items-center gap-1 px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                        item.protectedSlot
                          ? 'bg-sky-500/20 border-sky-400/45 text-sky-200'
                          : 'bg-slate-950/70 border-slate-700/60 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Shield className="w-3 h-3" />
                      <span>{item.protectedSlot ? 'Kebal Sponsor' : 'Bisa Jatuh'}</span>
                    </button>

                    <label className="flex items-center gap-1 text-slate-400">
                      <span>Mulai</span>
                      <input
                        type="date"
                        value={item.startAt ?? ''}
                        onChange={(e) => updateItem(item.id, { startAt: e.target.value || undefined })}
                        className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700/70 text-slate-200 font-mono-num"
                      />
                    </label>
                    <label className="flex items-center gap-1 text-slate-400">
                      <span>Sampai</span>
                      <input
                        type="date"
                        value={item.endAt ?? ''}
                        onChange={(e) => updateItem(item.id, { endAt: e.target.value || undefined })}
                        className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700/70 text-slate-200 font-mono-num"
                      />
                    </label>

                    <div className="flex flex-wrap items-center gap-1 ml-auto">
                      {AD_MODE_ORDER.map((mk) => {
                        const selected = Boolean(item.targetModes?.includes(mk));
                        const allModes = !item.targetModes || item.targetModes.length === 0;
                        return (
                          <button
                            key={mk}
                            type="button"
                            onClick={() => {
                              const cur = new Set(item.targetModes ?? []);
                              if (cur.has(mk)) cur.delete(mk);
                              else cur.add(mk);
                              const next = Array.from(cur);
                              updateItem(item.id, { targetModes: next.length > 0 ? next : undefined });
                            }}
                            title={allModes ? 'Kosong = tampil di semua mode' : 'Klik untuk filter mode tayang'}
                            className={`px-1.5 py-0.5 rounded font-semibold cursor-pointer ${
                              selected
                                ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                                : 'bg-slate-950/60 text-slate-500 border border-slate-800 hover:text-slate-300'
                            }`}
                          >
                            {MODE_SHORT_LABEL[mk]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
        </>
        )}

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-slate-700/60 bg-slate-900/70 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            Tersimpan otomatis di browser · Jarak visual psikologis dikunci otomatis agar tidak nyepam.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
