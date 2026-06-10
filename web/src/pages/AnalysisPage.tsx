import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Camera, ImagePlus, QrCode, Upload, Video } from 'lucide-react';
import { api, type AnalysisResult, type QRData, type Session } from '@/lib/api';
import { useWebSocket } from '@/hooks/useWebSocket';
import { AnalysisResults } from '@/components/AnalysisResults';
import { Disclaimer } from '@/components/Disclaimer';
import { FaceOverlay } from '@/components/FaceOverlay';
import { QRDisplay } from '@/components/QRDisplay';

type Tab = 'photo' | 'upload' | 'qr' | 'live';

export function AnalysisPage() {
  const [params] = useSearchParams();
  const initialTab = params.get('mode') === 'qr' ? 'qr' : 'photo';
  const [tab, setTab] = useState<Tab>(initialTab);
  const [session, setSession] = useState<Session | null>(null);
  const [qrData, setQrData] = useState<QRData | null>(null);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const liveInterval = useRef<number | null>(null);

  const { connected, lastMessage } = useWebSocket(session?.id ?? null);

  useEffect(() => {
    if (lastMessage?.type === 'analysis_complete') {
      const data = lastMessage.data as { results: AnalysisResult };
      setResult(data.results);
    } else if (lastMessage?.type === 'live_frame_result') {
      setResult(lastMessage.data as unknown as AnalysisResult);
    } else if (lastMessage?.type === 'device_joined') {
      setSession((s) => (s ? { ...s, status: 'paired' } : s));
    }
  }, [lastMessage]);

  const startSession = async (mode: string) => {
    const s = await api.createSession(mode);
    setSession(s);
    const qr = await api.getQRData(s.id);
    setQrData(qr);
    return s;
  };

  const stopWebcam = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraReady(false);
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (liveInterval.current) {
      clearInterval(liveInterval.current);
      liveInterval.current = null;
    }
  }, []);

  const startWebcam = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        'Camera is not available. Use Chrome or Edge on http://localhost and allow camera permission.',
      );
    }
    stopWebcam();
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    streamRef.current = stream;
    const video = videoRef.current;
    if (video) {
      video.srcObject = stream;
      await video.play();
      setCameraReady(true);
    }
  }, [stopWebcam]);

  useEffect(() => () => stopWebcam(), [stopWebcam]);

  const capturePhoto = async () => {
    if (!videoRef.current) return;
    if (!videoRef.current.videoWidth) {
      setError('Camera is still starting. Wait a moment and try again.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      canvas.getContext('2d')!.drawImage(videoRef.current, 0, 0);
      const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', 0.9));
      setPreview(canvas.toDataURL('image/jpeg'));
      const file = new File([blob], 'capture.jpg', { type: 'image/jpeg' });
      const res = await api.analyzePhoto(file, session?.id);
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Capture failed');
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (file: File) => {
    setLoading(true);
    setError('');
    setPreview(URL.createObjectURL(file));
    try {
      const res = await api.analyzePhoto(file, session?.id);
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  const startLive = async () => {
    let activeSession = session;
    if (!activeSession) {
      activeSession = await startSession('live');
    }
    await startWebcam();
    if (liveInterval.current) clearInterval(liveInterval.current);
    const sessionId = activeSession.id;
    liveInterval.current = window.setInterval(async () => {
      if (!videoRef.current?.videoWidth) return;
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      canvas.getContext('2d')!.drawImage(videoRef.current, 0, 0);
      const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/jpeg', 0.7));
      try {
        const res = await api.analyzeFrame(blob, sessionId);
        setResult(res);
      } catch {
        /* skip frame errors */
      }
    }, 3000);
  };

  useEffect(() => {
    if (tab === 'qr' && !session) {
      startSession('photo').catch((e) => setError(e instanceof Error ? e.message : 'Session failed'));
      return;
    }
    if (tab === 'photo' || tab === 'live') {
      startWebcam().catch((e) =>
        setError(e instanceof Error ? e.message : 'Could not access camera. Check browser permissions.'),
      );
    } else {
      stopWebcam();
    }
  }, [tab, session, startWebcam, stopWebcam]);

  const tabs: { id: Tab; label: string; icon: typeof Camera }[] = [
    { id: 'photo', label: 'Webcam', icon: Camera },
    { id: 'upload', label: 'Upload', icon: Upload },
    { id: 'qr', label: 'Mobile QR', icon: QrCode },
    { id: 'live', label: 'Live', icon: Video },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Facial Analysis</h1>
        <p className="text-slate-500">Analyze photos, video, or live feed for vitamin deficiency indicators</p>
      </div>

      <Disclaimer />

      <div className="flex flex-wrap gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => {
              setError('');
              setTab(id);
            }}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              tab === id ? 'bg-brand-600 text-white' : 'btn-secondary'
            }`}
          >
            <Icon className="h-4 w-4" />
            {label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card p-4 space-y-4">
          {(tab === 'photo' || tab === 'live') && (
            <>
              <div className="relative">
                <video
                  ref={videoRef}
                  className="w-full rounded-lg bg-slate-900 aspect-video object-cover"
                  muted
                  playsInline
                  autoPlay
                />
                {!cameraReady && !error && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-slate-900/80 text-sm text-slate-300">
                    Starting camera…
                  </div>
                )}
              </div>
              {tab === 'photo' && (
                <button onClick={capturePhoto} className="btn-primary w-full" disabled={loading || !cameraReady}>
                  {loading ? 'Analyzing…' : 'Capture & Analyze'}
                </button>
              )}
              {tab === 'live' && (
                <button onClick={startLive} className="btn-primary w-full" disabled={!cameraReady}>
                  Start Live Analysis
                </button>
              )}
              <button type="button" onClick={() => startWebcam().catch((e) => setError(e.message))} className="btn-secondary w-full text-sm">
                Retry camera
              </button>
            </>
          )}

          {tab === 'upload' && (
            <label className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-dashed border-slate-300 p-12 cursor-pointer hover:border-brand-400 transition-colors dark:border-slate-600">
              <ImagePlus className="h-10 w-10 text-slate-400" />
              <span className="text-sm text-slate-500">Click to upload photo (JPEG/PNG, max 10MB)</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleUpload(e.target.files[0])}
              />
            </label>
          )}

          {tab === 'qr' && qrData && (
            <div className="space-y-4">
              <QRDisplay data={qrData} />
              <div className="text-center text-sm">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs ${
                    connected ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {connected ? '● Connected' : '○ Waiting for mobile'}
                </span>
                {session?.status === 'paired' && (
                  <p className="mt-2 text-emerald-600 text-xs">Mobile device paired!</p>
                )}
              </div>
            </div>
          )}

          {preview && tab !== 'qr' && (
            <FaceOverlay imageUrl={preview} landmarks={result?.landmarks} width={400} height={300} />
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}
        </div>

        <div className="card p-4">
          {result ? (
            <AnalysisResults result={result} />
          ) : (
            <div className="flex h-full min-h-[300px] items-center justify-center text-slate-400 text-sm">
              Results will appear here after analysis
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
