/**
 * CameraCapture — live-stream-only evidence capture.
 *
 * THE integrity rule (CLAUDE.md): there is NO <input type="file"> in this
 * component or anywhere else in the app. Every frame comes from one live
 * MediaStream, so the photo gallery is physically unreachable and a
 * downloaded image cannot enter the pipeline. Do not add a gallery fallback
 * for convenience — that would delete the whole guarantee.
 *
 * Analysis is on-device; we store only the perceptual hash (a fingerprint),
 * never the photo itself.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { PAIRED_CAPTURE } from '../config/balance';
import { Sprite } from '../ui/art';
import { correlation, dHash, toGrey } from './verification';

export interface CaptureResult {
  hash: string;
  paired?: boolean;
}

interface Frame {
  hash: string;
  grey32: Float64Array;
  at: number;
  thumb: string;
}

export function CameraCapture({
  mode,
  title,
  onDone,
}: {
  mode: 'single' | 'paired';
  title: string;
  onDone: (result: CaptureResult | null) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [first, setFirst] = useState<Frame | null>(null);
  const [verdict, setVerdict] = useState<'match' | 'mismatch' | null>(null);
  const [remaining, setRemaining] = useState(Math.round(PAIRED_CAPTURE.windowMs / 1000));

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) videoRef.current.srcObject = stream;
      } catch {
        setError('Camera unavailable. You can still complete the quest as Declared — evidence raises the reward, it never gates it.');
      }
    })();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Paired mode: countdown between the two shots.
  useEffect(() => {
    if (mode !== 'paired' || !first) return;
    const iv = setInterval(() => {
      const left = Math.max(0, Math.round((first.at + PAIRED_CAPTURE.windowMs - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) {
        setFirst(null); // window expired — start over
        setRemaining(Math.round(PAIRED_CAPTURE.windowMs / 1000));
      }
    }, 250);
    return () => clearInterval(iv);
  }, [mode, first]);

  const grabFrame = useCallback((): Frame | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0) return null;
    const w = 160;
    const h = Math.max(1, Math.round((video.videoHeight / video.videoWidth) * w));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(video, 0, 0, w, h);
    const rgba = ctx.getImageData(0, 0, w, h).data;
    return {
      hash: dHash(Array.from(toGrey(rgba, w, h, 9, 8))),
      grey32: toGrey(rgba, w, h, 32, 32),
      at: Date.now(),
      thumb: canvas.toDataURL('image/jpeg', 0.6),
    };
  }, []);

  const capture = () => {
    const frame = grabFrame();
    if (!frame) return;
    if (mode === 'single') {
      onDone({ hash: frame.hash });
      return;
    }
    if (!first) {
      setFirst(frame);
      return;
    }
    // Second shot: same scene? (Deliberately lenient — see balance.ts.)
    const corr = correlation(first.grey32, frame.grey32);
    if (corr >= PAIRED_CAPTURE.minCorrelation) {
      setVerdict('match');
      setTimeout(() => onDone({ hash: first.hash, paired: true }), 900);
    } else {
      setVerdict('mismatch');
      setTimeout(() => {
        setVerdict(null);
        setFirst(null);
      }, 1600);
    }
  };

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="anim-pop w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 font-bold">
            <Sprite id="icon_camera" size={24} /> {title}
          </h2>
          <button className="rounded-full bg-stone-200 px-3 py-1 text-sm font-bold hover:bg-stone-300" onClick={() => onDone(null)}>
            ✕
          </button>
        </div>

        {error ? (
          <p className="mt-4 rounded-xl bg-orange-50 p-3 text-sm text-orange-600 ring-1 ring-orange-200">{error}</p>
        ) : (
          <>
            <div className="relative mt-3 overflow-hidden rounded-2xl bg-black">
              <video ref={videoRef} autoPlay playsInline muted className="h-64 w-full object-cover" />
              {first && mode === 'paired' && (
                <img
                  src={first.thumb}
                  className="absolute top-2 left-2 h-16 w-24 rounded-lg object-cover ring-2 ring-white"
                  alt="first shot"
                />
              )}
              {verdict === 'match' && (
                <div className="absolute inset-0 flex items-center justify-center bg-leaf/70 text-lg font-bold text-white">
                  ✓ Same scene — verified
                </div>
              )}
              {verdict === 'mismatch' && (
                <div className="absolute inset-0 flex items-center justify-center bg-orange-500/70 p-4 text-center text-sm font-bold text-white">
                  Scenes don't match — hold the camera steady and try the pair again
                </div>
              )}
            </div>
            {mode === 'paired' && (
              <p className="mt-2 text-xs opacity-70">
                {first
                  ? `Now the second shot, from the same position — ${remaining}s left.`
                  : 'Two shots from the same position within 60 seconds. First one now.'}
              </p>
            )}
            <button
              className="bg-pond mt-3 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 font-bold text-white shadow hover:brightness-105"
              onClick={capture}
            >
              <Sprite id="icon_camera" size={20} />
              {mode === 'paired' && first ? 'Second shot' : 'Capture'}
            </button>
          </>
        )}
        <p className="mt-2 text-[10px] opacity-50">
          Live camera only — there is no upload button in this app. Analysed on this device; only a
          fingerprint is stored, never the photo.
        </p>
      </div>
    </div>
  );
}
