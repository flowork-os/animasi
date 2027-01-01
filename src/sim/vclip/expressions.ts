export type VClipExpressionId =
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'singing'
  | 'angry'
  | 'fear'
  | 'surprise'
  | 'shy'
  | 'crying'
  | 'determined'
  | 'longing'
  | 'relieved';

export interface VClipExpressionVisualSpec {
  browTiltRad: number;
  browOffsetY: number;
  eyeScaleY: number;
  mouthScaleX: number;
  mouthScaleY: number;
}

export const VCLIP_EXPRESSION_SPECS: Record<VClipExpressionId, VClipExpressionVisualSpec> = {
  neutral:    { browTiltRad: 0,     browOffsetY: 0.218, eyeScaleY: 1.0,  mouthScaleX: 1.0,  mouthScaleY: 0.30 },
  happy:      { browTiltRad: -0.10, browOffsetY: 0.223, eyeScaleY: 0.88, mouthScaleX: 1.24, mouthScaleY: 0.62 },
  sad:        { browTiltRad: 0.24,  browOffsetY: 0.214, eyeScaleY: 0.90, mouthScaleX: 0.84, mouthScaleY: 0.30 },
  singing:    { browTiltRad: -0.06, browOffsetY: 0.219, eyeScaleY: 0.96, mouthScaleX: 1.02, mouthScaleY: 0.95 },
  angry:      { browTiltRad: -0.32, browOffsetY: 0.210, eyeScaleY: 0.78, mouthScaleX: 1.12, mouthScaleY: 0.50 },
  fear:       { browTiltRad: 0.30,  browOffsetY: 0.226, eyeScaleY: 1.28, mouthScaleX: 0.76, mouthScaleY: 0.92 },
  surprise:   { browTiltRad: -0.04, browOffsetY: 0.230, eyeScaleY: 1.34, mouthScaleX: 0.68, mouthScaleY: 1.18 },
  shy:        { browTiltRad: 0.14,  browOffsetY: 0.219, eyeScaleY: 0.76, mouthScaleX: 0.82, mouthScaleY: 0.42 },
  crying:     { browTiltRad: 0.36,  browOffsetY: 0.212, eyeScaleY: 0.42, mouthScaleX: 0.92, mouthScaleY: 0.78 },
  determined: { browTiltRad: -0.22, browOffsetY: 0.213, eyeScaleY: 0.86, mouthScaleX: 1.04, mouthScaleY: 0.36 },
  longing:    { browTiltRad: 0.16,  browOffsetY: 0.217, eyeScaleY: 0.84, mouthScaleX: 0.88, mouthScaleY: 0.34 },
  relieved:   { browTiltRad: -0.04, browOffsetY: 0.222, eyeScaleY: 0.66, mouthScaleX: 1.16, mouthScaleY: 0.48 },
};
