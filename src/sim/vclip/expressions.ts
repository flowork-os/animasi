export type VClipExpressionId =
  // 12 existing core expressions
  | 'neutral' | 'happy' | 'sad' | 'singing' | 'angry' | 'fear'
  | 'surprise' | 'shy' | 'crying' | 'determined' | 'longing' | 'relieved'
  // 19 Fase 11 expressions from roadmap #44–#62 (total = 31)
  | 'disgust'
  | 'love' | 'awe' | 'hopeful' | 'proud' | 'grateful' | 'excited'
  | 'heartbroken' | 'disappointed' | 'lonely' | 'regretful' | 'empty' | 'nostalgic'
  | 'anxious' | 'jealous' | 'suspicious' | 'confused' | 'frustrated' | 'overwhelmed';

export interface VClipExpressionVisualSpec {
  browTiltRad: number;
  browOffsetY: number;
  eyeScaleY: number;
  mouthScaleX: number;
  mouthScaleY: number;
  leftBrowTiltOffset?: number;
  rightBrowTiltOffset?: number;
  leftBrowOffsetYDelta?: number;
  rightBrowOffsetYDelta?: number;
  leftEyeScaleYMul?: number;
  rightEyeScaleYMul?: number;
  mouthOffsetX?: number;
  mouthTiltRad?: number;
  headPitchOffset?: number;
  blinkRateMul?: number;
}

export const VCLIP_EXPRESSION_LIST: readonly { id: VClipExpressionId; label: string; group: 'core' | 'warm' | 'melancholic' | 'conflict' }[] = [
  { id: 'neutral', label: 'Netral', group: 'core' },
  { id: 'happy', label: 'Senang', group: 'core' },
  { id: 'sad', label: 'Sedih', group: 'core' },
  { id: 'singing', label: 'Bernyanyi', group: 'core' },
  { id: 'angry', label: 'Marah', group: 'core' },
  { id: 'fear', label: 'Takut', group: 'core' },
  { id: 'surprise', label: 'Terkejut', group: 'core' },
  { id: 'shy', label: 'Malu', group: 'core' },
  { id: 'crying', label: 'Menangis', group: 'core' },
  { id: 'determined', label: 'Tekad', group: 'core' },
  { id: 'longing', label: 'Rindu', group: 'core' },
  { id: 'relieved', label: 'Lega', group: 'core' },
  { id: 'disgust', label: 'Jijik / Tidak Suka', group: 'core' },
  { id: 'love', label: 'Cinta', group: 'warm' },
  { id: 'awe', label: 'Kagum / Takjub', group: 'warm' },
  { id: 'hopeful', label: 'Penuh Harap', group: 'warm' },
  { id: 'proud', label: 'Bangga', group: 'warm' },
  { id: 'grateful', label: 'Syukur', group: 'warm' },
  { id: 'excited', label: 'Semangat / Euforia', group: 'warm' },
  { id: 'heartbroken', label: 'Patah Hati', group: 'melancholic' },
  { id: 'disappointed', label: 'Kecewa', group: 'melancholic' },
  { id: 'lonely', label: 'Kesepian', group: 'melancholic' },
  { id: 'regretful', label: 'Menyesal', group: 'melancholic' },
  { id: 'empty', label: 'Hampa / Lelah Batin', group: 'melancholic' },
  { id: 'nostalgic', label: 'Melamun / Nostalgia', group: 'melancholic' },
  { id: 'anxious', label: 'Cemas / Overthinking', group: 'conflict' },
  { id: 'jealous', label: 'Cemburu', group: 'conflict' },
  { id: 'suspicious', label: 'Curiga', group: 'conflict' },
  { id: 'confused', label: 'Bingung', group: 'conflict' },
  { id: 'frustrated', label: 'Frustrasi', group: 'conflict' },
  { id: 'overwhelmed', label: 'Tertekan', group: 'conflict' },
];

export const VCLIP_EXPRESSION_SPECS: Record<VClipExpressionId, VClipExpressionVisualSpec> = {
  // Core 12
  neutral:      { browTiltRad: 0,     browOffsetY: 0.218, eyeScaleY: 1.0,  mouthScaleX: 1.0,  mouthScaleY: 0.30 },
  happy:        { browTiltRad: -0.10, browOffsetY: 0.223, eyeScaleY: 0.88, mouthScaleX: 1.24, mouthScaleY: 0.62 },
  sad:          { browTiltRad: 0.24,  browOffsetY: 0.214, eyeScaleY: 0.90, mouthScaleX: 0.84, mouthScaleY: 0.30 },
  singing:      { browTiltRad: -0.06, browOffsetY: 0.219, eyeScaleY: 0.96, mouthScaleX: 1.02, mouthScaleY: 0.95 },
  angry:        { browTiltRad: -0.32, browOffsetY: 0.210, eyeScaleY: 0.78, mouthScaleX: 1.12, mouthScaleY: 0.50 },
  fear:         { browTiltRad: 0.30,  browOffsetY: 0.226, eyeScaleY: 1.28, mouthScaleX: 0.76, mouthScaleY: 0.92 },
  surprise:     { browTiltRad: -0.04, browOffsetY: 0.230, eyeScaleY: 1.34, mouthScaleX: 0.68, mouthScaleY: 1.18 },
  shy:          { browTiltRad: 0.14,  browOffsetY: 0.219, eyeScaleY: 0.76, mouthScaleX: 0.82, mouthScaleY: 0.42 },
  crying:       { browTiltRad: 0.36,  browOffsetY: 0.212, eyeScaleY: 0.42, mouthScaleX: 0.92, mouthScaleY: 0.78 },
  determined:   { browTiltRad: -0.22, browOffsetY: 0.213, eyeScaleY: 0.86, mouthScaleX: 1.04, mouthScaleY: 0.36 },
  longing:      { browTiltRad: 0.16,  browOffsetY: 0.217, eyeScaleY: 0.84, mouthScaleX: 0.88, mouthScaleY: 0.34 },
  relieved:     { browTiltRad: -0.04, browOffsetY: 0.222, eyeScaleY: 0.66, mouthScaleX: 1.16, mouthScaleY: 0.48 },
  // Fase 11: Core +1
  disgust:      { browTiltRad: -0.28, browOffsetY: 0.211, eyeScaleY: 0.64, mouthScaleX: 0.86, mouthScaleY: 0.34, leftEyeScaleYMul: 0.78, rightEyeScaleYMul: 1.08, mouthOffsetX: 0.006, mouthTiltRad: -0.18 },
  // Fase 11: Romantic & Warm +6
  love:         { browTiltRad: -0.02, browOffsetY: 0.221, eyeScaleY: 0.82, mouthScaleX: 1.18, mouthScaleY: 0.56, headPitchOffset: -0.03 },
  awe:          { browTiltRad: 0.08,  browOffsetY: 0.231, eyeScaleY: 1.32, mouthScaleX: 0.74, mouthScaleY: 0.88, headPitchOffset: -0.06 },
  hopeful:      { browTiltRad: 0.10,  browOffsetY: 0.224, eyeScaleY: 1.08, mouthScaleX: 1.10, mouthScaleY: 0.44, headPitchOffset: -0.05 },
  proud:        { browTiltRad: -0.14, browOffsetY: 0.220, eyeScaleY: 0.88, mouthScaleX: 1.14, mouthScaleY: 0.46, mouthOffsetX: 0.005, mouthTiltRad: 0.14, headPitchOffset: -0.08 },
  grateful:     { browTiltRad: 0.04,  browOffsetY: 0.222, eyeScaleY: 0.34, mouthScaleX: 1.15, mouthScaleY: 0.50, headPitchOffset: 0.03 },
  excited:      { browTiltRad: -0.12, browOffsetY: 0.228, eyeScaleY: 1.24, mouthScaleX: 1.32, mouthScaleY: 0.94, headPitchOffset: -0.04 },
  // Fase 11: Melancholic & Galau +6
  heartbroken:  { browTiltRad: 0.38,  browOffsetY: 0.215, eyeScaleY: 0.62, mouthScaleX: 0.82, mouthScaleY: 0.56, mouthTiltRad: -0.08, headPitchOffset: 0.08 },
  disappointed: { browTiltRad: 0.14,  browOffsetY: 0.212, eyeScaleY: 0.54, mouthScaleX: 0.90, mouthScaleY: 0.24, mouthTiltRad: -0.06, headPitchOffset: 0.06 },
  lonely:       { browTiltRad: 0.18,  browOffsetY: 0.216, eyeScaleY: 0.86, mouthScaleX: 0.78, mouthScaleY: 0.28, blinkRateMul: 0.72 },
  regretful:    { browTiltRad: 0.26,  browOffsetY: 0.216, eyeScaleY: 0.72, mouthScaleX: 0.80, mouthScaleY: 0.32, headPitchOffset: 0.10 },
  empty:        { browTiltRad: 0.02,  browOffsetY: 0.214, eyeScaleY: 0.68, mouthScaleX: 0.86, mouthScaleY: 0.18, blinkRateMul: 0.55 },
  nostalgic:    { browTiltRad: 0.09,  browOffsetY: 0.220, eyeScaleY: 0.78, mouthScaleX: 1.04, mouthScaleY: 0.40, headPitchOffset: -0.02 },
  // Fase 11: Conflict & Tense +6
  anxious:      { browTiltRad: 0.28,  browOffsetY: 0.224, eyeScaleY: 1.12, mouthScaleX: 0.74, mouthScaleY: 0.22, blinkRateMul: 1.85 },
  jealous:      { browTiltRad: -0.26, browOffsetY: 0.211, eyeScaleY: 0.66, mouthScaleX: 0.82, mouthScaleY: 0.24, mouthOffsetX: -0.006, mouthTiltRad: -0.14 },
  suspicious:   { browTiltRad: -0.12, browOffsetY: 0.214, eyeScaleY: 0.62, mouthScaleX: 0.84, mouthScaleY: 0.26, leftBrowOffsetYDelta: -0.005, rightBrowOffsetYDelta: 0.005, leftEyeScaleYMul: 0.82, rightEyeScaleYMul: 1.12, mouthOffsetX: 0.004 },
  confused:     { browTiltRad: 0.04,  browOffsetY: 0.220, eyeScaleY: 1.02, mouthScaleX: 0.78, mouthScaleY: 0.34, leftBrowTiltOffset: 0.22, rightBrowTiltOffset: -0.08, leftBrowOffsetYDelta: 0.006, rightBrowOffsetYDelta: -0.002, mouthTiltRad: 0.16 },
  frustrated:   { browTiltRad: -0.34, browOffsetY: 0.209, eyeScaleY: 0.56, mouthScaleX: 1.08, mouthScaleY: 0.76 },
  overwhelmed:  { browTiltRad: 0.32,  browOffsetY: 0.227, eyeScaleY: 1.18, mouthScaleX: 0.84, mouthScaleY: 0.64, headPitchOffset: 0.05, blinkRateMul: 1.45 },
};
