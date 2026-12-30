export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type AppMode = 'editor' | 'play';

export type ObjectCategory =
  | 'kendaraan'
  | 'trailer'
  | 'pesawat'
  | 'bangunan'
  | 'alam'
  | 'jalan'
  | 'hewan'
  | 'karakter'
  | 'edukasi'
  | 'dekorasi'
  | 'koleksi'
  | 'tractor'
  | 'animal';

export type InteractionMode =
  | 'static'
  | 'decor'
  | 'dynamic'
  | 'vehicle'
  | 'trailer'
  | 'aircraft'
  | 'character'
  | 'animal'
  | 'destructible'
  | 'surface';

export type DockTab = ObjectCategory | 'peta' | 'lanskap' | 'sketch' | 'simpan' | 'backup' | 'objek';

export type QualityLevel = 'low' | 'medium' | 'high';

export type TimeOfDay = 'siang' | 'sore' | 'senja' | 'malam';

export type CameraMode = 'follow' | 'chase' | 'orbit' | 'top' | 'hood' | 'cockpit' | 'cinematic' | 'free';

export type LightMode = 'off' | 'parking' | 'low' | 'high';

export type TurnSignal = 'none' | 'left' | 'right' | 'hazard';

export type EngineSoundClass = 'truck' | 'sedan' | 'tractor' | 'plane' | 'heli' | 'aircraft' | 'foot' | 'tank';

export type AudioPresetId =
  | 'cinematic'
  | 'arcade'
  | 'kids'
  | 'quiet'
  | 'studio'
  | 'live'
  | 'fokus_ejaan'
  | 'musik_ceria'
  | 'balap_realistis';

export type BrushTool =
  | 'none'
  | 'raise'
  | 'lower'
  | 'flatten'
  | 'smooth'
  | 'paint'
  | 'road'
  | 'water'
  | 'noise';

export type PaintTexture = 'reset' | 'grass' | 'soil' | 'sand' | 'asphalt' | 'gravel' | 'snow' | 'mud';

export type EduLanguage = 'off' | 'id' | 'en' | 'bilingual';

export type RecordFormat = 'mp4' | 'webm';

export type RecordResolution = '720p' | '1080p' | '1440p' | '2k' | '4k';

export type KidsPresetId =
  | 'tanjakan_bola'
  | 'kebun_traktor'
  | 'pantai_pesawat'
  | 'parade_warna'
  | string;

export type MapPresetId =
  | 'padang'
  | 'darat'
  | 'gunung'
  | 'gunung_berapi'
  | 'gurun_ngarai'
  | 'hutan_kunang'
  | 'kota_cyberpunk'
  | 'kota_mini'
  | 'kota_terbengkalai'
  | 'ladang'
  | 'laut'
  | 'lembah_sakura'
  | 'mega_ramp'
  | 'pelabuhan_kontainer'
  | 'pesisir'
  | 'salju'
  | 'sirkuit'
  | 'taman_dino'
  | 'teluk_aurora'
  | 'udara'
  | 'festival_lampion'
  | 'tanjakan_bola'
  | 'kebun_traktor'
  | 'pantai_pesawat'
  | 'parade_warna'
  | string;

export type SpellingCinematicShot =
  | 'auto'
  | 'orbit'
  | 'follow'
  | 'front'
  | 'top'
  | 'side'
  | 'side_sweep'
  | 'low'
  | 'low_hero'
  | 'high_arc'
  | 'hero'
  | 'flyby';
