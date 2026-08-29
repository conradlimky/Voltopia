/**
 * ocr.ts — on-device digit OCR via Tesseract.js.
 *
 * Everything is self-hosted from /public/tess (worker, WASM core, model), so
 * nothing leaves the phone — the "analysed on-device, only a fingerprint
 * stored" promise holds. A single lazily-created worker is reused. OCR
 * UPGRADES a photo mission to auto-verified; a failure never gates — the
 * caller falls back to a declared photo.
 */
import type { Worker } from 'tesseract.js';
import { OCR, OCR_RULES, type OcrRule } from '../config/balance';

// tesseract.js is loaded lazily (only when OCR actually runs) so it never
// blocks app boot and a load failure degrades gracefully to declared photo.
let workerPromise: Promise<Worker> | null = null;

async function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = import('tesseract.js').then(async (mod) => {
      const createWorker = (mod as { createWorker: typeof import('tesseract.js').createWorker }).createWorker
        ?? (mod as { default: { createWorker: typeof import('tesseract.js').createWorker } }).default.createWorker;
      const w = await createWorker(OCR.lang, 1, {
        workerPath: OCR.workerPath,
        corePath: OCR.corePath,
        langPath: OCR.langPath,
      });
      await w.setParameters({ tessedit_char_whitelist: OCR.charWhitelist });
      return w;
    });
  }
  return workerPromise;
}

export interface OcrResult {
  ran: boolean;
  passed: boolean;
  text: string;
  value: number | null;
  hint?: string;
}

/** Does this mission have an OCR rule (i.e. is OCR verification available)? */
export function hasOcrRule(missionId: string): boolean {
  return !!OCR_RULES[missionId];
}

export function ocrHint(missionId: string): string | undefined {
  return OCR_RULES[missionId]?.hint;
}

/**
 * Run OCR on a canvas crop (the aim box) and evaluate the mission's rule.
 * Never throws — on any failure it returns { ran:false } so the caller can
 * still accept the photo as declared.
 */
export async function runOcr(missionId: string, canvas: HTMLCanvasElement): Promise<OcrResult> {
  const rule: OcrRule | null | undefined = OCR_RULES[missionId];
  if (!rule) return { ran: false, passed: false, text: '', value: null };
  try {
    const worker = await getWorker();
    const { data } = await worker.recognize(canvas);
    const text = (data.text || '').replace(/\s+/g, ' ').trim();
    const m = rule.extract.exec(text);
    const value = m ? parseFloat(m[1]) : null;
    const passed = value !== null && rule.ok(value);
    return { ran: true, passed, text, value, hint: rule.hint };
  } catch {
    return { ran: false, passed: false, text: '', value: null, hint: rule.hint };
  }
}

/** Free the worker (e.g. on unmount of the last capture). */
export async function disposeOcr() {
  if (workerPromise) {
    const w = await workerPromise;
    await w.terminate();
    workerPromise = null;
  }
}
