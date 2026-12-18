import { useCallback, useEffect, useRef, useState } from 'react';
import { TRAILER_DURATION_SEC } from './trailerTimeline';

declare global {
  interface Window {
    __TRAILER_DONE__?: boolean;
    __TRAILER_ERROR__?: string;
    __TRAILER_BLOB_SIZE__?: number;
    __TRAILER_FILENAME__?: string;
  }
}

export interface CanvasRecorderState {
  isRecording: boolean;
  isFinished: boolean;
  error: string | null;
  lastFileSizeBytes: number | null;
  startRecording: () => void;
  stopRecording: () => void;
}

function pickSupportedMimeType(): string {
  const candidates = [
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  if (typeof MediaRecorder === 'undefined') return '';
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

export function useCanvasRecorder(autoRecord: boolean): CanvasRecorderState {
  const [isRecording, setIsRecording] = useState(false);
  const [isFinished, setIsFinished] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFileSizeBytes, setLastFileSizeBytes] = useState<number | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const stopTimerRef = useRef<number | null>(null);
  const startedOnceRef = useRef(false);

  const stopRecording = useCallback(() => {
    if (stopTimerRef.current !== null) {
      window.clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
  }, []);

  const startRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      return;
    }

    const canvas = document.querySelector('canvas');
    if (!canvas || typeof canvas.captureStream !== 'function') {
      const msg = 'Canvas captureStream() is not available.';
      setError(msg);
      window.__TRAILER_ERROR__ = msg;
      return;
    }

    const mimeType = pickSupportedMimeType();
    if (!mimeType) {
      const msg = 'MediaRecorder WebM codec is not supported in this browser.';
      setError(msg);
      window.__TRAILER_ERROR__ = msg;
      return;
    }

    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 10_000_000,
      });

      chunksRef.current = [];
      window.__TRAILER_DONE__ = false;
      window.__TRAILER_ERROR__ = undefined;
      setError(null);
      setIsFinished(false);

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        const msg = 'MediaRecorder encountered an encoding error.';
        setError(msg);
        setIsRecording(false);
        window.__TRAILER_ERROR__ = msg;
      };

      recorder.onstop = () => {
        setIsRecording(false);
        setIsFinished(true);
        const blob = new Blob(chunksRef.current, { type: mimeType });
        const filename = 'bibitopia-td-trailer-60s.webm';
        setLastFileSizeBytes(blob.size);
        window.__TRAILER_BLOB_SIZE__ = blob.size;
        window.__TRAILER_FILENAME__ = filename;

        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.setTimeout(() => URL.revokeObjectURL(url), 10_000);

        window.__TRAILER_DONE__ = true;
      };

      recorderRef.current = recorder;
      recorder.start(500);
      setIsRecording(true);

      stopTimerRef.current = window.setTimeout(() => {
        stopRecording();
      }, TRAILER_DURATION_SEC * 1000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(msg);
      window.__TRAILER_ERROR__ = msg;
    }
  }, [stopRecording]);

  useEffect(() => {
    if (!autoRecord || startedOnceRef.current) return;
    let attempts = 0;
    const pollId = window.setInterval(() => {
      attempts += 1;
      const canvas = document.querySelector('canvas');
      if (canvas && canvas.width > 0 && canvas.height > 0) {
        window.clearInterval(pollId);
        startedOnceRef.current = true;
        startRecording();
      } else if (attempts > 120) {
        window.clearInterval(pollId);
        const msg = 'Timed out waiting for 3D WebGL canvas to initialize.';
        setError(msg);
        window.__TRAILER_ERROR__ = msg;
      }
    }, 100);

    return () => window.clearInterval(pollId);
  }, [autoRecord, startRecording]);

  useEffect(() => {
    return () => {
      if (stopTimerRef.current !== null) {
        window.clearTimeout(stopTimerRef.current);
      }
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    };
  }, []);

  return {
    isRecording,
    isFinished,
    error,
    lastFileSizeBytes,
    startRecording,
    stopRecording,
  };
}
