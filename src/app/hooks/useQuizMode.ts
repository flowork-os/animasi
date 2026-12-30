import { useCallback, useEffect, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { pickQuizTarget } from '../../sim/edu.ts';
import {
  DEFAULT_BRANDING_EXCLUSION_RADIUS_M,
  QUIZ_MIN_TARGET_SPACING_M,
  QUIZ_TARGETS_PER_BILLBOARD,
  selectQuizBillboardTargets,
  sortQuizTargetsSpatially,
  type AdBillboardsConfig,
} from '../../sim/adBillboards.ts';
import { computeNeonPlanksLayout } from '../../engine/neonPlanks.ts';
import { buildQuizPraiseInfo } from '../../sim/eduVoiceCatalog.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { AutoViewMode } from '../../components/RunPanel.tsx';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { AppMode, CameraMode, QuizState, SceneObject, SpellingSettings, TerrainState } from '../../sim/types.ts';
import { DEFAULT_QUIZ_STATE, type RandomModeKey } from '../defaults.ts';

interface UseQuizModeParams {
  objects: SceneObject[];
  trackTargetObj: SceneObject | null;
  terrain: TerrainState;
  spelling: SpellingSettings;
  setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  setCameraMode: Dispatch<SetStateAction<CameraMode>>;
  setMode: Dispatch<SetStateAction<AppMode>>;
  autoView: AutoViewMode;
  adBillboardsConfig: AdBillboardsConfig;
  audioEngine: StudioAudioEngine;
  quizNextTimerRef: MutableRefObject<number | null>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  prepareRandomMapAndActor: (subMode: RandomModeKey) => { nextObjects: SceneObject[]; pickedActor: SceneObject | null };
  showEduPopup: (tag: string, big: string, label: string, color: string) => void;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useQuizMode(p: UseQuizModeParams) {
  const [quiz, setQuiz] = useState<QuizState>(DEFAULT_QUIZ_STATE);

  useEffect(() => {
    if (!quiz.active && p.quizNextTimerRef.current !== null) {
      window.clearTimeout(p.quizNextTimerRef.current);
      p.quizNextTimerRef.current = null;
      p.audioEngine.stopEduVoice();
    }
  }, [quiz.active, p.audioEngine, p.quizNextTimerRef]);

  const startNextQuizRound = useCallback(
    (excludeId?: string | null, prevScore = 0, prevStreak = 0, overrideObjects?: SceneObject[], overrideAnchor?: { x: number; z: number }) => {
      const sourceObjs = overrideObjects ?? p.objects;
      const anchor = overrideAnchor ?? (p.trackTargetObj ? { x: p.trackTargetObj.position.x, z: p.trackTargetObj.position.z } : { x: 0, z: 0 });
      const rawTargets = sourceObjs
        .filter((o) => o.visible !== false && (o.assetId === 'letter_block' || o.assetId === 'number_block' || o.assetId === 'shape_block' || o.interaction === 'animal'))
        .map((o) => ({ id: o.id, x: o.position.x, z: o.position.z, label: o.decalText ?? o.name }));
      const planks = computeNeonPlanksLayout(p.terrain.size);
      const r = Math.min(DEFAULT_BRANDING_EXCLUSION_RADIUS_M, Math.max(24, p.terrain.size * 0.2));
      const { billboardTargetIds } = p.adBillboardsConfig.enabled
        ? selectQuizBillboardTargets(sortQuizTargetsSpatially(rawTargets), p.terrain.size, [
            { x: planks.leftPlank.x, z: planks.leftPlank.z, radius: r },
            { x: planks.rightPlank.x, z: planks.rightPlank.z, radius: r },
          ])
        : { billboardTargetIds: new Set<string>() };
      const hitAd = p.adBillboardsConfig.enabled && billboardTargetIds.size > 0 && prevScore % QUIZ_TARGETS_PER_BILLBOARD === 0;
      const next = pickQuizTarget(sourceObjs, excludeId, anchor, Math.random, {
        minDistM: QUIZ_MIN_TARGET_SPACING_M,
        maxDistM: 165,
        preferObjectIds: hitAd ? billboardTargetIds : undefined,
        avoidObjectIds: !hitAd && billboardTargetIds.size > 0 ? billboardTargetIds : undefined,
      });
      if (!next) { p.showToast('Tidak ada objek edukasi untuk kuis di peta ini.'); return; }
      setQuiz({
        active: true, score: prevScore, streak: prevStreak, targetObjectId: next.objectId, targetKind: next.kind,
        promptEn: next.promptEn, promptId: next.promptId, targetLabel: next.label, targetColor: next.color, lastResult: null,
      });
      const rawTargetKey =
        next.kind === 'animal'
          ? (sourceObjs.find((o) => o.id === next.objectId)?.assetId ?? next.label).toLowerCase()
          : next.kind === 'shape'
            ? next.label.toLowerCase()
            : next.label;
      p.audioEngine.playQuizPromptVoice(
        next.kind,
        rawTargetKey,
        p.spelling.voiceLang === 'id' ? next.promptId : next.promptEn,
        p.spelling.voiceLang === 'id' ? 'id' : 'en',
      );
    },
    [p],
  );

  const handleToggleQuiz = useCallback(() => {
    p.audioEngine.unlock();
    if (p.quizNextTimerRef.current !== null) { window.clearTimeout(p.quizNextTimerRef.current); p.quizNextTimerRef.current = null; }
    if (quiz.active) {
      p.audioEngine.stopEduVoice();
      setQuiz((q) => ({ ...q, active: false, targetObjectId: null }));
      p.showToast('Kuis "Find It!" dihentikan.');
      return;
    }
    const { nextObjects, pickedActor } = p.prepareRandomMapAndActor('quiz');
    p.deactivateAllModesExcept('edu_quiz');
    p.audioEngine.applyModeAudioPolicy(getModeProfile('edu_quiz').audio);
    if (pickedActor) p.setSpelling((s) => ({ ...s, active: false, tourActorId: pickedActor.id }));
    startNextQuizRound(null, 0, 0, nextObjects, pickedActor ? { x: pickedActor.position.x, z: pickedActor.position.z } : { x: 0, z: 0 });
    p.setCameraMode(p.autoView === 'top' ? 'top' : p.autoView === 'follow' ? 'follow' : 'cinematic');
    p.setMode('play');
    p.showToast('Kuis "Find It!" dimulai! Objek utama berjalan otomatis mencari target.');
  }, [quiz.active, p, startNextQuizRound]);

  const handleQuizHit = useCallback((objectId: string) => {
    if (!quiz.active || quiz.targetObjectId !== objectId) return;
    const nextScore = quiz.score + 1;
    const nextStreak = quiz.streak + 1;
    const lang = p.spelling.voiceLang === 'id' ? 'id' : 'en';
    const targetObj = p.objects.find((o) => o.id === objectId);
    const kind = quiz.targetKind;
    if (kind === 'color') {
      const label = lang === 'id' ? `Hebat! Ini warna ${quiz.targetLabel}!` : `Great job! This is ${quiz.targetLabel}!`;
      p.showEduPopup('LETTER', quiz.targetLabel.toUpperCase(), label.toUpperCase(), '#16a34a');
      p.audioEngine.playQuizPraiseVoice(lang);
    } else {
      const rawTargetKey =
        kind === 'animal'
          ? (targetObj?.assetId ?? quiz.targetLabel).toLowerCase()
          : kind === 'shape'
            ? (targetObj?.decalText ?? quiz.targetLabel).toLowerCase()
            : quiz.targetLabel;
      const praise = buildQuizPraiseInfo(lang, kind, rawTargetKey);
      p.showEduPopup(praise.popupTag, praise.popupBig, praise.popupLabel, '#16a34a');
      p.audioEngine.playQuizPraiseVoice(lang, { kind, key: rawTargetKey });
    }
    setQuiz((q) => ({ ...q, score: nextScore, streak: nextStreak, lastResult: 'correct' }));
    if (p.quizNextTimerRef.current !== null) window.clearTimeout(p.quizNextTimerRef.current);
    p.quizNextTimerRef.current = window.setTimeout(() => {
      p.quizNextTimerRef.current = null;
      startNextQuizRound(objectId, nextScore, nextStreak);
    }, 3100);
  }, [quiz.active, quiz.targetObjectId, quiz.targetKind, quiz.targetLabel, quiz.score, quiz.streak, p, startNextQuizRound]);

  return { quiz, setQuiz, handleToggleQuiz, handleQuizHit };
}
