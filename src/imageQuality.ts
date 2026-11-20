import { assessQuality, type QualityResult } from "./quality";

export async function checkImageQuality(url: string): Promise<QualityResult> {
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      image.src = "";
      reject(new Error("Image decoding timed out"));
    }, 10000);
    image.onload = () => { clearTimeout(timeout); resolve(); };
    image.onerror = () => { clearTimeout(timeout); reject(new Error("Cannot decode image")); };
    image.src = url;
  });
  // Yield so the checking state is painted before processing the pixels.
  await new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)));
  const scale = Math.min(1, 768 / Math.max(image.naturalWidth, image.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(3, Math.round(image.naturalWidth * scale));
  canvas.height = Math.max(3, Math.round(image.naturalHeight * scale));
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Image analysis is unavailable");
  context.fillStyle = "white";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return assessQuality(
    context.getImageData(0, 0, canvas.width, canvas.height).data,
    canvas.width, canvas.height, image.naturalWidth, image.naturalHeight,
  );
}
