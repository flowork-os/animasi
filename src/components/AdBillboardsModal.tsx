import { useEffect, useRef, useState } from 'react';
import { Megaphone, Plus, X } from 'lucide-react';
import {
  DEFAULT_EMPTY_WASH_AD_EMAIL,
  MAX_TOTAL_AD_BILLBOARDS,
  countTotalAdInstances,
  type AdBillboardsConfig,
} from '../sim/adBillboards.ts';
import type { AdValidationReport } from '../sim/adPlatform.ts';
import { loadProofOfPlayEntries, type ProofOfPlayEntry } from '../sim/adProofOfPlay.ts';
import { PolicyTab } from './adBillboards/PolicyTab.tsx';
import { ProofTab } from './adBillboards/ProofTab.tsx';
import { AdsControlsBar } from './adBillboards/AdsControlsBar.tsx';
import { AdsAddToolbar } from './adBillboards/AdsAddToolbar.tsx';
import { AdItemCard } from './adBillboards/AdItemCard.tsx';
import { useAdBillboardsActions } from './adBillboards/useAdBillboardsActions.ts';
import type { ModalTab } from './adBillboards/utils.ts';

interface AdBillboardsModalProps {
  open: boolean;
  config: AdBillboardsConfig;
  validationReport?: AdValidationReport | null;
  onChange: (next: AdBillboardsConfig) => void;
  onResetFallen: () => void;
  onClose: () => void;
  onNotify?: (msg: string) => void;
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
  const importJsonRef = useRef<HTMLInputElement | null>(null);
  const [activeTab, setActiveTab] = useState<ModalTab>('ads');
  const [proofEntries, setProofEntries] = useState<Record<string, ProofOfPlayEntry>>({});

  useEffect(() => {
    if (open && activeTab === 'proof') {
      setProofEntries(loadProofOfPlayEntries());
    }
  }, [open, activeTab]);

  const totalInstances = countTotalAdInstances(config);
  const remainingSlots = Math.max(0, MAX_TOTAL_AD_BILLBOARDS - totalInstances);
  const {
    busy,
    replaceInputRef,
    updateItem,
    handleAddText,
    handleUploadNew,
    handleReplaceMedia,
    handleDuplicate,
    handleDelete,
    requestReplace,
  } = useAdBillboardsActions({ config, remainingSlots, onChange, onNotify });

  if (!open) return null;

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
                    activeTab === tabKey ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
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
          <PolicyTab config={config} validationReport={validationReport} onChange={onChange} />
        )}

        {activeTab === 'proof' && (
          <ProofTab proofEntries={proofEntries} onReset={() => setProofEntries({})} onNotify={onNotify} />
        )}

        {activeTab === 'ads' && (
          <>
            <AdsControlsBar config={config} onChange={onChange} onResetFallen={onResetFallen} onNotify={onNotify} />
            <AdsAddToolbar
              config={config}
              busy={busy}
              remainingSlots={remainingSlots}
              imageInputRef={imageInputRef}
              videoInputRef={videoInputRef}
              replaceInputRef={replaceInputRef}
              importJsonRef={importJsonRef}
              onAddText={handleAddText}
              onUploadNew={(f, k) => void handleUploadNew(f, k)}
              onReplaceMedia={(f) => void handleReplaceMedia(f)}
              onChange={onChange}
              onNotify={onNotify}
            />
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
                  <AdItemCard
                    key={item.id}
                    item={item}
                    index={idx}
                    onUpdate={(patch) => updateItem(item.id, patch)}
                    onDuplicate={() => handleDuplicate(item)}
                    onDelete={() => void handleDelete(item)}
                    onRequestReplace={() => requestReplace(item.id)}
                  />
                ))
              )}
            </div>
          </>
        )}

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
