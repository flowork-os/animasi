import { useEffect, useState } from 'react';
import type { AdBillboardItem } from '../../sim/adBillboards.ts';
import { resolveAdMediaUrl } from '../../engine/adMediaStore.ts';

export function AdPreviewBox({ item }: { item: AdBillboardItem }) {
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
