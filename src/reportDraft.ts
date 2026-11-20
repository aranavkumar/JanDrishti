import { categories } from "./data";

export async function photoCanvas(photo: string) {
  const image = new Image();
  image.src = photo;
  await image.decode();
  const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image preparation failed");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas;
}

export async function draftPhoto(photo: string, signal: AbortSignal) {
  const canvas = await photoCanvas(photo);
  const body = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Image preparation failed")), "image/jpeg", 0.85)
  );
  const response = await fetch("/api/report-draft", { method: "POST", body, signal });
  if (!response.ok) throw new Error("Draft unavailable");
  const draft = await response.json();
  if (draft.identified === false) return null;
  if (draft.identified !== true || typeof draft.title !== "string" ||
      typeof draft.description !== "string" || !categories.includes(draft.category)) throw new Error("Invalid draft");
  return { title: draft.title as string, description: draft.description as string, category: draft.category as string };
}
