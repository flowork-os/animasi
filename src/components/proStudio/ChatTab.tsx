import { useState } from 'react';
import { Play, Plus, Trash2 } from 'lucide-react';
import type { ChatQueueItem } from '../../sim/studioPro.ts';

export function ChatTab({
  chatQueue,
  onAddChatCommands,
  onPopNextChat,
  onRemoveChatItem,
  onClearChatQueue,
}: {
  chatQueue: ChatQueueItem[];
  onAddChatCommands: (rawText: string) => void;
  onPopNextChat: () => void;
  onRemoveChatItem: (id: string) => void;
  onClearChatQueue: () => void;
}) {
  const [chatInput, setChatInput] = useState('@budi: !nama ARKA\n@sari: !nama LINA');

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2.5">
        <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
          Antrean Komentar Live (!nama ARKA)
        </div>
        <textarea
          rows={3}
          value={chatInput}
          onChange={(e) => setChatInput(e.target.value)}
          placeholder="@viewer: !nama ARKA"
          className="w-full px-3 py-2 rounded-md bg-slate-800 border border-slate-600 text-xs font-mono text-slate-100"
        />
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              onAddChatCommands(chatInput);
              setChatInput('');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Masukkan ke Antrean</span>
          </button>
          <button
            type="button"
            onClick={onPopNextChat}
            disabled={chatQueue.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-40"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Eja Berikutnya ({chatQueue.length})</span>
          </button>
          {chatQueue.length > 0 && (
            <button
              type="button"
              onClick={onClearChatQueue}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 text-rose-300 hover:bg-rose-500/20 text-xs font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Kosongkan</span>
            </button>
          )}
        </div>
      </div>

      <div className="space-y-1.5">
        {chatQueue.length === 0 ? (
          <div className="text-xs text-slate-400 p-4 text-center rounded-lg border border-dashed border-slate-700">
            Belum ada antrean. Paste komentar berformat <code>@nama: !nama KATA</code> di atas.
          </div>
        ) : (
          chatQueue.map((item, idx) => (
            <div
              key={item.id}
              className="flex items-center justify-between px-3 py-2 rounded-md bg-slate-900 border border-slate-700/50 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-slate-400">#{idx + 1}</span>
                <span className="font-bold text-amber-300">{item.word}</span>
                <span className="text-slate-400">@{item.viewer}</span>
              </div>
              <button
                type="button"
                onClick={() => onRemoveChatItem(item.id)}
                className="text-slate-400 hover:text-rose-400 cursor-pointer"
                aria-label="Hapus item"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
