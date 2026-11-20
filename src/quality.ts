export const qualityLabels = {
  resolution: "Resolution",
  blur: "Sharpness (blur)",
  dark: "Lighting",
  exposure: "Exposure / glare estimate",
  uneven: "Illumination balance",
};

export type QualityCode = keyof typeof qualityLabels;
export type QualityMetric = {
  code: QualityCode;
  score: number;
  passed: boolean;
  measurement: string;
  requirement: string;
};
export type QualityResult = {
  accepted: boolean;
  issues: { code: QualityCode; advice: string }[];
  metrics: QualityMetric[];
};

// Risk 1 is the existing rejection boundary. Scores express distance from that
// boundary, not a probability or a scientifically calibrated quality rating.
// Clamp after rounding so a failed metric can never display a passing score.
function qualityScore(risk: number, passed: boolean): number {
  const value = Math.round(risk <= 1 ? 100 - 40 * risk : 60 - 60 * (risk - 1));
  return passed ? Math.max(60, Math.min(100, value)) : Math.max(0, Math.min(59, value));
}

// Conservative starting thresholds, not a learned image-quality model. Calibrate
// against labelled civic photos before using these as a production intake policy.
export function assessQuality(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  originalWidth = width,
  originalHeight = height,
): QualityResult {
  if (width < 3 || height < 3 || pixels.length !== width * height * 4) {
    throw new Error("Invalid image pixels");
  }
  const gray = new Float32Array(width * height);
  let total = 0, dark = 0, clipped = 0, bright = 0;
  for (let i = 0; i < gray.length; i++) {
    // Composite transparency onto white, matching the analysis canvas.
    const alpha = pixels[i * 4 + 3] / 255;
    const value = alpha * (0.299 * pixels[i * 4] + 0.587 * pixels[i * 4 + 1] + 0.114 * pixels[i * 4 + 2]) + (1 - alpha) * 255;
    gray[i] = value;
    total += value;
    if (value < 40) dark++;
    if (value > 245) clipped++;
    if (value > 220) bright++;
  }
  let sum = 0, squares = 0, count = 0;
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x;
      const lap = gray[i - 1] + gray[i + 1] + gray[i - width] + gray[i + width] - 4 * gray[i];
      sum += lap;
      squares += lap * lap;
      count++;
    }
  }
  const variance = squares / count - (sum / count) ** 2;
  const mean = total / gray.length;
  const darkFraction = dark / gray.length;
  const clippedFraction = clipped / gray.length;
  const issues: QualityResult["issues"] = [];
  if (Math.min(originalWidth, originalHeight) < 300 || Math.max(originalWidth, originalHeight) < 600) {
    issues.push({ code: "resolution", advice: "Upload the original photo at a higher resolution (at least 600 × 300 pixels, in either orientation)." });
  }
  if (mean < 48 || darkFraction > 0.72) {
    issues.push({ code: "dark", advice: "Retake the photo in better light so the issue and its surroundings are visible." });
  }
  if (mean > 228 || clippedFraction > 0.28) {
    issues.push({ code: "exposure", advice: "The photo looks washed out or may have glare. Move away from direct light or reflections and lower the exposure." });
  }
  if (darkFraction > 0.45 && bright / gray.length > 0.15) {
    issues.push({ code: "uneven", advice: "Strong light and shadow may hide details. Change your angle or use softer, more even lighting." });
  }
  if (variance < 45) {
    issues.push({ code: "blur", advice: "Details are too soft or indistinct. Hold the camera steady, tap the issue to focus, and take a fresh photo." });
  }
  const percent = (fraction: number) => `${(fraction * 100).toFixed(1)}%`;
  const metric = (code: QualityCode, risk: number, measurement: string, requirement: string): QualityMetric => {
    const passed = !issues.some((issue) => issue.code === code);
    return { code, passed, score: qualityScore(risk, passed), measurement, requirement };
  };
  const metrics = [
    metric("blur", 45 / Math.max(variance, 0.001),
      `Detail strength: ${variance.toFixed(1)}`,
      "Detail strength must be at least 45 (Laplacian variance)."),
    metric("dark", Math.max(48 / Math.max(mean, 0.001), darkFraction / 0.72),
      `Brightness: ${mean.toFixed(1)} / 255 · Dark pixels: ${percent(darkFraction)}`,
      "Mean brightness must be at least 48 / 255, with no more than 72% dark pixels."),
    metric("exposure", Math.max(mean / 228, clippedFraction / 0.28),
      `Brightness: ${mean.toFixed(1)} / 255 · Clipped highlights: ${percent(clippedFraction)}`,
      "Mean brightness must be at most 228 / 255, with no more than 28% clipped highlights. Reflections are not identified directly."),
    metric("uneven", Math.min(darkFraction / 0.45, (bright / gray.length) / 0.15),
      `Dark pixels: ${percent(darkFraction)} · Bright pixels: ${percent(bright / gray.length)}`,
      "Fails when more than 45% of pixels are dark and more than 15% are bright."),
    metric("resolution", Math.max(300 / Math.min(originalWidth, originalHeight), 600 / Math.max(originalWidth, originalHeight)),
      `Original image: ${originalWidth} × ${originalHeight} px`,
      "Short side must be at least 300 px and long side at least 600 px."),
  ];
  return { accepted: issues.length === 0, issues, metrics };
}
