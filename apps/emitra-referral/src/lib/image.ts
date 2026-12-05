/** Client-side document image processing: edge-based auto-crop, rotate, enhance, compress. */
export interface Crop { t: number; r: number; b: number; l: number } // fractions 0..0.45

export async function loadBitmap(file: Blob): Promise<ImageBitmap> {
  return createImageBitmap(file);
}

/**
 * Finds the document's edges by comparing every row/column with the
 * background colour sampled from the image border, then returns crop margins.
 */
export function detectEdges(bmp: ImageBitmap): Crop {
  const S = 200;
  const scale = S / Math.max(bmp.width, bmp.height);
  const w = Math.max(1, Math.round(bmp.width * scale));
  const h = Math.max(1, Math.round(bmp.height * scale));
  const c = new OffscreenCanvas(w, h);
  const ctx = c.getContext("2d")!;
  ctx.drawImage(bmp, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);
  const lum = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
  };
  const border: number[] = [];
  for (let x = 0; x < w; x++) border.push(lum(x, 0), lum(x, h - 1));
  for (let y = 0; y < h; y++) border.push(lum(0, y), lum(w - 1, y));
  border.sort((a, b) => a - b);
  const bg = border[Math.floor(border.length / 2)];
  const diff = (x: number, y: number) => Math.abs(lum(x, y) - bg) > 38;
  const rowHit = (y: number) => { let n = 0; for (let x = 0; x < w; x++) if (diff(x, y)) n++; return n / w > 0.12; };
  const colHit = (x: number) => { let n = 0; for (let y = 0; y < h; y++) if (diff(x, y)) n++; return n / h > 0.12; };
  let t = 0, b = h - 1, l = 0, r = w - 1;
  while (t < h / 2 && !rowHit(t)) t++;
  while (b > h / 2 && !rowHit(b)) b--;
  while (l < w / 2 && !colHit(l)) l++;
  while (r > w / 2 && !colHit(r)) r--;
  const pad = 0.01;
  const clamp = (v: number) => Math.max(0, Math.min(0.45, v));
  return { t: clamp(t / h - pad), b: clamp(1 - (b + 1) / h - pad), l: clamp(l / w - pad), r: clamp(1 - (r + 1) / w - pad) };
}

export function render(bmp: ImageBitmap, o: { rotate: number; crop: Crop; enhance: boolean; maxDim: number }): HTMLCanvasElement {
  const sx = bmp.width * o.crop.l, sy = bmp.height * o.crop.t;
  const sw = bmp.width * (1 - o.crop.l - o.crop.r), sh = bmp.height * (1 - o.crop.t - o.crop.b);
  const k = Math.min(1, o.maxDim / Math.max(sw, sh));
  const dw = Math.round(sw * k), dh = Math.round(sh * k);
  const rot = ((o.rotate % 360) + 360) % 360;
  const c = document.createElement("canvas");
  c.width = rot % 180 ? dh : dw;
  c.height = rot % 180 ? dw : dh;
  const ctx = c.getContext("2d")!;
  ctx.translate(c.width / 2, c.height / 2);
  ctx.rotate((rot * Math.PI) / 180);
  if (o.enhance) ctx.filter = "contrast(1.25) brightness(1.06) saturate(0.9)";
  ctx.drawImage(bmp, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
  return c;
}

export function toJpeg(c: HTMLCanvasElement, quality: number): Promise<Blob> {
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("Compression failed"))), "image/jpeg", quality));
}
