import type { VClipSetpieceId } from './worldCatalog.ts';
import type { VClipDirectorSettings, VClipFabricPatternId } from './director.ts';
import type { VClipStoryArcId } from './storyArc.ts';
import type { VClipHybridMediaConfig } from './visualDna.ts';

export type VClipCastMode = 'girl' | 'boy' | 'duo';

import type { VClipAction } from './actionTypes.ts';
export type { VClipAction };

export type VClipWeather =
  | 'none'
  | 'rain_soft'
  | 'sakura_petals'
  | 'snow_drift'
  | 'dust_golden'
  | 'lantern_rise'
  | 'heavy_storm'
  | 'morning_mist'
  | 'autumn_leaves'
  | 'fireflies_night'
  | 'sunshower';

export type VClipColorGrade =
  | 'sad_rain_blue'
  | 'warm_sunset'
  | 'cyber_neon'
  | 'monochrome_film'
  | 'clean_daylight'
  | 'teal_orange'
  | 'golden_honey'
  | 'pastel_mint'
  | 'emerald_mist'
  | 'sepia_warm';

export type VClipCameraStyle =
  | 'wide_establishing'
  | 'side_track'
  | 'over_shoulder'
  | 'low_hero'
  | 'orbit_chorus'
  | 'car_side_rig'
  | 'dolly_push'
  | 'crane_reveal'
  | 'cockpit_hood'
  | 'diagonal_flyby'
  | 'dolly_zoom'
  | 'pedestal_rise'
  | 'silhouette_backtrack'
  | 'rack_focus_closeup'
  | 'topdown_drone'
  | 'low_wheel_chase'
  | 'foreground_prop_reveal'
  | 'low_chase_side_pan'
  | 'through_object_peek'
  | 'pullback_env_reveal'
  | 'diagonal_leading_track'
  | 'over_shoulder_follow';

export type VClipMoodPresetId =
  | 'galau_hujan'
  | 'senja_nostalgia'
  | 'night_drive_neon'
  | 'ceria_musim_semi'
  | 'fajar_damai'
  | 'midnight_ballad'
  | 'summer_roadtrip'
  | 'city_pop_90s';

export type VClipLyricPosition = 'bottom_center' | 'left_editorial' | 'center_lyric_video';

export type VClipSectionKind = 'intro' | 'verse' | 'pre_chorus' | 'chorus' | 'bridge' | 'outro';

export type VClipMapId =
  | 'lembah_sakura'
  | 'teluk_aurora'
  | 'festival_lampion'
  | 'kota_cyberpunk'
  | 'pesisir'
  | 'salju'
  | 'hutan_kunang'
  | 'kota_terbengkalai'
  | 'darat'
  | 'gunung';

export type VClipOutfitId =
  | 'coat' | 'hoodie' | 'jacket' | 'dress'
  | 'sweater' | 'flannel' | 'blazer' | 'cardigan' | 'varsity' | 'trench';
export type VClipHatId = 'none' | 'cap' | 'beanie' | 'fedora' | 'bucket';
export type VClipShoeId =
  | 'sneakers' | 'boots' | 'loafers' | 'heels'
  | 'oxford_high' | 'sandals' | 'hightop' | 'ankle_boots';
export type VClipPropId = 'none' | 'umbrella' | 'guitar' | 'headphones' | 'scarf';
export type VClipVehicleId =
  | 'sedan' | 'coupe' | 'suv' | 'van'
  | 'convertible' | 'hatchback' | 'pickup_retro' | 'muscle_classic' | 'wagon' | 'campervan' | 'kei_car';

export interface VClipCharacterStyle {
  hairColor: string;
  outfitColor: string;
  accentColor: string;
  skinColor: string;
  outfitId?: VClipOutfitId;
  hatId?: VClipHatId;
  hatColor?: string;
  shoeId?: VClipShoeId;
  shoeColor?: string;
  propId?: VClipPropId;
  propColor?: string;
  pattern?: VClipFabricPatternId;
}

export interface VClipLyricLine {
  id: string;
  startSec: number;
  endSec: number;
  text: string;
}

export interface VClipSegmentOverrides {
  angleClass?: string;
  wallpaperId?: string;
  ambientEnabled?: boolean;
  locked?: boolean;
  actionCategory?: string;
}

export interface VClipSegment {
  id: string;
  index: number;
  label: string;
  sectionKind: VClipSectionKind;
  startSec: number;
  endSec: number;
  energy01: number;
  mapId: VClipMapId;
  worldMapId?: string;
  setpieceId?: VClipSetpieceId;
  action: VClipAction;
  weather: VClipWeather;
  colorGrade: VClipColorGrade;
  camera: VClipCameraStyle;
  spotZone?: 'auto' | 'waterfront' | 'center' | 'corner' | 'edge' | 'scenic_prop' | 'lane';
  spotId?: string;
  spotOffset?: number;
  overrides?: VClipSegmentOverrides;
}

export type VClipVisualizerStyleId = 'none' | 'bars' | 'ring';

export interface VClipMultiBandCurves {
  sampleRateHz: number;
  bass: number[];
  mid: number[];
  treble: number[];
  spectrum16?: number[][];
}

export interface VClipAudioBandsFrame {
  bass: number;
  mid: number;
  treble: number;
  spectrum8?: number[];
  spectrum16?: number[];
}

export interface VClipAudioAnalysis {
  durationSec: number;
  bpm: number;
  beatTimesSec: number[];
  energyCurve: number[]; // normalized 0..1 at 1Hz bins
  peakChorusStartSec: number;
  peakChorusEndSec: number;
  multiBand?: VClipMultiBandCurves;
}

export interface VClipProjectConfig {
  title: string;
  artist: string;
  moodId: VClipMoodPresetId;
  cast: VClipCastMode;
  girlStyle: VClipCharacterStyle;
  boyStyle: VClipCharacterStyle;
  vehicleId?: VClipVehicleId;
  entityVehicleId?: string;
  cameoEntityId?: string;
  carColor: string;
  letterbox: boolean;
  lyricPosition: VClipLyricPosition;
  showTitleCard: boolean;
  lyrics: VClipLyricLine[];
  segments: VClipSegment[];
  durationSec: number;
  bpm: number;
  beatTimesSec: number[];
  multiBand?: VClipMultiBandCurves;
  audioReactive?: boolean;
  kineticLyrics?: boolean;
  visualizerStyle?: VClipVisualizerStyleId;
  storyArcId?: VClipStoryArcId;
  sponsor?: {
    enabled: boolean;
    exclusiveCampaignId: string;
    showLowerThird: boolean;
    showEndSlate: boolean;
  };
  director?: VClipDirectorSettings;
  sceneryOnly?: boolean;
  visualDnaEnabled?: boolean;
  visualDnaKey?: string;
  hybridMedia?: VClipHybridMediaConfig;
  activeShortOverlay?: {
    startSec: number;
    endSec: number;
    teaserText: string;
    ctaText: string;
  };
}

export interface VClipActiveFrameState {
  timeSec: number;
  segment: VClipSegment;
  segmentProgress01: number;
  fadeBlack01: number; // 0 = clear, 1 = full dip-to-black
  beatPulse01: number; // 0..1 exponential kick decay
  audioBands?: VClipAudioBandsFrame;
  activeLyric: { text: string; alpha: number; lineProgress01?: number } | null;
  titleCardAlpha: number;
  sponsorLowerThirdAlpha?: number;
  sponsorEndSlateAlpha?: number;
}
