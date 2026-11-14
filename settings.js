const PRESETS = {
  none: { filterSaturation: 100, filterContrast: 100, filterBrightness: 100, filterBlur: 0, filterGrayscale: 0 },
  mild: { filterSaturation: 75, filterContrast: 92, filterBrightness: 95, filterBlur: 0, filterGrayscale: 0 },
  mono: { filterSaturation: 0, filterContrast: 85, filterBrightness: 90, filterBlur: 0, filterGrayscale: 100 }
};

const DEFAULTS = { enabled: true, frameNumber: 1, filterPreset: 'none', ...PRESETS.none };

function normalizeFrame(value) {
  const frame = Number(value);
  return frame === 2 || frame === 3 ? frame : 1;
}
