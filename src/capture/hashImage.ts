/**
 * hashImage.ts — perceptual fingerprint of an UPLOADED image file.
 *
 * Used only by the bill quests (water/electricity), which accept a photo of a
 * PUB/SP bill as optional supporting evidence. As everywhere else in the app,
 * the image itself is never stored — only its dHash fingerprint, so a bill
 * can't be silently resubmitted. Camera-verified quests still use the live
 * stream in CameraCapture and never touch this path.
 */
import { dHash, toGrey } from './verification';

/** Load an image File, downscale on a canvas, and return its dHash. */
export function hashImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const w = 160;
        const h = Math.max(1, Math.round((img.naturalHeight / img.naturalWidth) * w));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, w, h);
        const rgba = ctx.getImageData(0, 0, w, h).data;
        resolve(dHash(Array.from(toGrey(rgba, w, h, 9, 8))));
      } catch (e) {
        reject(e);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read that image.'));
    };
    img.src = url;
  });
}
