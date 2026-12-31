export interface VClipWeatherPointSpec {
  color: string;
  size: number;
  opacity: number;
  fallSpeed: number;
  drift: number;
}

export const VCLIP_WEATHER_SPECS: Readonly<Record<string, VClipWeatherPointSpec>> = {
  sakura_petals: { color: '#f7b2c9', size: 0.19, opacity: 0.88, fallSpeed: 1.05, drift: 1.1 },
  snow_drift: { color: '#eef6ff', size: 0.16, opacity: 0.85, fallSpeed: 0.85, drift: 0.7 },
  dust_golden: { color: '#fcd996', size: 0.13, opacity: 0.65, fallSpeed: -0.18, drift: 0.45 },
  lantern_rise: { color: '#ffba5a', size: 0.34, opacity: 0.92, fallSpeed: -0.75, drift: 0.35 },
};
