import type { VClipSetpieceId } from './setpieceCatalog.ts';

export type VClipVisualStyleId =
  | 'cinematic_clean'
  | 'film_35mm'
  | 'vhs_90s'
  | 'anime_soft'
  | 'watercolor_pastel'
  | 'noir_film';

export type VClipTypographyStyleId =
  | 'cinema_serif'
  | 'editorial_mag'
  | 'jp_vertical'
  | 'bold_chorus'
  | 'film_yellow'
  | 'neon_outline'
  | 'typewriter'
  | 'karaoke_minimal';

export type VClipTransitionStyleId =
  | 'dip_black'
  | 'light_leak'
  | 'shutter_flash'
  | 'whip_blur'
  | 'cross_dissolve'
  | 'zoom_blur'
  | 'film_burn'
  | 'glitch_soft';

export type VClipFabricPatternId =
  | 'solid'
  | 'pinstripe'
  | 'gradient'
  | 'colorblock'
  | 'plaid'
  | 'polkadot'
  | 'sakura_floral'
  | 'tiedye_sunset'
  | 'batik_geo'
  | 'herringbone';

export const VCLIP_VISUAL_STYLES: readonly { id: VClipVisualStyleId; label: string }[] = [
  { id: 'cinematic_clean', label: 'Sinematik Bersih' },
  { id: 'film_35mm', label: 'Film Analog 35mm' },
  { id: 'vhs_90s', label: 'VHS Nostalgia 90an' },
  { id: 'anime_soft', label: 'Anime Lembut' },
  { id: 'watercolor_pastel', label: 'Watercolor Pastel' },
  { id: 'noir_film', label: 'Noir Kontras Tinggi' },
];

export const VCLIP_TYPOGRAPHY_STYLES: readonly { id: VClipTypographyStyleId; label: string }[] = [
  { id: 'cinema_serif', label: 'Bioskop Serif' },
  { id: 'editorial_mag', label: 'Editorial Majalah' },
  { id: 'jp_vertical', label: 'Vertikal MV Jepang' },
  { id: 'bold_chorus', label: 'Display Chorus Besar' },
  { id: 'film_yellow', label: 'Subtitle Film Kuning' },
  { id: 'neon_outline', label: 'Neon Outline' },
  { id: 'typewriter', label: 'Mesin Ketik Retro' },
  { id: 'karaoke_minimal', label: 'Karaoke Minimalis' },
];

export const VCLIP_TRANSITION_STYLES: readonly { id: VClipTransitionStyleId; label: string }[] = [
  { id: 'dip_black', label: 'Dip to Black' },
  { id: 'light_leak', label: 'Light Leak Hangat' },
  { id: 'shutter_flash', label: 'Shutter Flash' },
  { id: 'whip_blur', label: 'Whip Pan Soft' },
  { id: 'cross_dissolve', label: 'Cross Dissolve Halus' },
  { id: 'zoom_blur', label: 'Zoom Blur' },
  { id: 'film_burn', label: 'Film Burn Hangat' },
  { id: 'glitch_soft', label: 'Glitch Halus' },
];

export const VCLIP_FABRIC_PATTERNS: readonly { id: VClipFabricPatternId; label: string }[] = [
  { id: 'solid', label: 'Polos Halus' },
  { id: 'pinstripe', label: 'Garis Tipis' },
  { id: 'gradient', label: 'Gradasi Warna' },
  { id: 'colorblock', label: 'Blok Kerah' },
  { id: 'plaid', label: 'Kotak Lembut' },
  { id: 'polkadot', label: 'Polkadot Retro' },
  { id: 'sakura_floral', label: 'Motif Sakura' },
  { id: 'tiedye_sunset', label: 'Tie-Dye Senja' },
  { id: 'batik_geo', label: 'Batik Geometris' },
  { id: 'herringbone', label: 'Tenun Herringbone' },
];

export const VCLIP_FLASHBACK_POOL: readonly VClipSetpieceId[] = [
  'night_cafe', 'train_sunset', 'bedroom_window', 'wooden_pier', 'acoustic_stage',
  'rooftop_rain', 'bus_stop_rain', 'night_park', 'sunset_pier', 'apartment_balcony',
];
