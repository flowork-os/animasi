import { useState } from 'react';
import { X } from 'lucide-react';
import { PRO_TABS, type ProStudioModalProps, type ProTab } from './proStudio/types.ts';
import { EduTab } from './proStudio/EduTab.tsx';
import { StoryTab } from './proStudio/StoryTab.tsx';
import { ShortsTab } from './proStudio/ShortsTab.tsx';
import { ChatTab } from './proStudio/ChatTab.tsx';
import { BrandingTab } from './proStudio/BrandingTab.tsx';
import { PluginsTab } from './proStudio/PluginsTab.tsx';

export function ProStudioModal(props: ProStudioModalProps) {
  const [tab, setTab] = useState<ProTab>('edukasi');

  if (!props.open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-3"
      role="dialog"
      aria-label="Pro Studio FLOW-ANIMATION"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-[#0d131c] border border-slate-500/35 shadow-2xl overflow-hidden text-slate-100">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/60 bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-amber-500 text-slate-950 flex items-center justify-center font-extrabold text-xs">
              PRO
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight">Pro Studio — FLOW-ANIMATION</div>
              <div className="text-[11px] text-slate-400">
                Edukasi global, cerita 3 babak, batch shorts, live chat, branding &amp; theme pack
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            aria-label="Tutup Pro Studio"
            className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-700/60 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-1 px-3 py-2 border-b border-slate-700/50 overflow-x-auto bg-[#0a0f17]">
          {PRO_TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                tab === id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {tab === 'edukasi' && (
            <EduTab
              globalLang={props.globalLang}
              onChangeLang={props.onChangeLang}
              phonicsMode={props.phonicsMode}
              onTogglePhonics={props.onTogglePhonics}
              cartoonEyes={props.cartoonEyes}
              onToggleCartoonEyes={props.onToggleCartoonEyes}
              countingDropActive={props.countingDropActive}
              onToggleCountingDrop={props.onToggleCountingDrop}
              onSpawnGarageSet={props.onSpawnGarageSet}
            />
          )}
          {tab === 'cerita' && (
            <StoryTab
              onSpawnPlaygroundSet={props.onSpawnPlaygroundSet}
              rescueModeActive={props.rescueModeActive}
              onToggleRescueMode={props.onToggleRescueMode}
              themeEffect={props.themeEffect}
              onChangeThemeEffect={props.onChangeThemeEffect}
              birthdaySettings={props.birthdaySettings}
              onChangeBirthday={props.onChangeBirthday}
              onPlayBirthdaySong={props.onPlayBirthdaySong}
              onStartBirthdayWithSpell={props.onStartBirthdayWithSpell}
            />
          )}
          {tab === 'shorts' && (
            <ShortsTab
              batchStatus={props.batchStatus}
              onStartBatchShorts={props.onStartBatchShorts}
              onStopBatchShorts={props.onStopBatchShorts}
              onOpenThumbnailStudio={props.onOpenThumbnailStudio}
              directorRecording={props.directorRecording}
              directorPlaying={props.directorPlaying}
              directorKeyframeCount={props.directorKeyframeCount}
              loadedScript={props.loadedScript}
              onToggleDirectorRecord={props.onToggleDirectorRecord}
              onExportDirectorScript={props.onExportDirectorScript}
              onImportDirectorScript={props.onImportDirectorScript}
              onPlayDirectorScript={props.onPlayDirectorScript}
            />
          )}
          {tab === 'chat' && (
            <ChatTab
              chatQueue={props.chatQueue}
              onAddChatCommands={props.onAddChatCommands}
              onPopNextChat={props.onPopNextChat}
              onRemoveChatItem={props.onRemoveChatItem}
              onClearChatQueue={props.onClearChatQueue}
            />
          )}
          {tab === 'branding' && (
            <BrandingTab
              brandingSettings={props.brandingSettings}
              onChangeBranding={props.onChangeBranding}
            />
          )}
          {tab === 'plugins' && (
            <PluginsTab
              onApplyThemePack={props.onApplyThemePack}
              onExportThemePackZip={props.onExportThemePackZip}
              onImportThemePackZip={props.onImportThemePackZip}
              runtimePlugins={props.runtimePlugins}
              onRefreshRuntimePlugins={props.onRefreshRuntimePlugins}
              onLoadRuntimePlugin={props.onLoadRuntimePlugin}
            />
          )}
        </div>
      </div>
    </div>
  );
}
