"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as faceapi from "face-api.js";
import { useApp } from "@/context/AppContext";
import { loadFaceModels } from "@/lib/faceAi";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const FACE_API_BASE = process.env.NEXT_PUBLIC_FACE_API_BASE ?? `${API_ORIGIN}/api/v1/visage`;

const COPY = {
  fr: {
    introTitle: "Configuration de votre profil",
    introSubtitle: "Enregistrez votre visage pour activer le pointage intelligent.",
    instructionsTitle: "Instructions importantes",
    steps: [
      "Assurez-vous d’être dans un endroit bien éclairé",
      "Regardez directement la caméra",
      "Centrez votre visage dans le cadre",
      "Retirez lunettes de soleil et masque",
    ],
    autoNotice: "La capture se fera automatiquement dès que votre visage sera bien centré.",
    waitingFace: "En attente d’un visage détecté...",
    centeredFace: "Visage bien positionné. Capture automatique imminente.",
    saving: "Enregistrement automatique en cours...",
    loadingAi: "Chargement de l’IA...",
    cameraError: "Impossible d’accéder à la caméra.",
    faceError: "Aucun visage détecté. Réessayez.",
    saveError: "L’enregistrement automatique a échoué. La caméra redémarre.",
  },
  en: {
    introTitle: "Set up your profile",
    introSubtitle: "Register your face to activate smart attendance.",
    instructionsTitle: "Important instructions",
    steps: [
      "Stay in a well-lit place",
      "Look straight at the camera",
      "Center your face in the frame",
      "Remove sunglasses and masks",
    ],
    autoNotice: "Capture happens automatically as soon as your face is well centered.",
    waitingFace: "Waiting for a detected face...",
    centeredFace: "Face positioned correctly. Automatic capture is about to start.",
    saving: "Saving automatically...",
    loadingAi: "Loading AI...",
    cameraError: "Unable to access the camera.",
    faceError: "No face detected. Try again.",
    saveError: "Automatic save failed. The camera is restarting.",
  },
  ar: {
    introTitle: "إعداد ملفك الشخصي",
    introSubtitle: "سجّل وجهك لتفعيل الحضور الذكي.",
    instructionsTitle: "تعليمات مهمة",
    steps: [
      "تأكد أنك في مكان مضاء جيداً",
      "انظر مباشرة إلى الكاميرا",
      "ضع وجهك داخل الإطار",
      "انزع النظارات الشمسية والكمامات",
    ],
    autoNotice: "سيتم الالتقاط تلقائياً بمجرد أن يصبح وجهك في الوضع الصحيح.",
    waitingFace: "بانتظار اكتشاف الوجه...",
    centeredFace: "تم وضع الوجه بشكل صحيح. سيتم الالتقاط تلقائياً الآن.",
    saving: "جارٍ الحفظ تلقائياً...",
    loadingAi: "جارٍ تحميل الذكاء الاصطناعي...",
    cameraError: "لا يمكن الوصول إلى الكاميرا.",
    faceError: "لم يتم اكتشاف وجه. حاول مرة أخرى.",
    saveError: "فشل الحفظ التلقائي. يتم إعادة تشغيل الكاميرا.",
  },
} as const;

function authHeaders(): HeadersInit {
  const token = typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function jsonAuthHeaders(): HeadersInit {
  const headers = new Headers(authHeaders());
  headers.set("Content-Type", "application/json");
  return headers;
}

export default function EmployeeFaceSetupPage() {
  const { lang } = useApp();
  const l = (lang as "fr" | "en" | "ar") || "fr";
  const t = COPY[l];
  const isArabic = l === "ar";

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [aiReady, setAiReady] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [isAligned, setIsAligned] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const alignmentStreakRef = useRef(0);
  const captureLockRef = useRef(false);
  const router = useRouter();

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraReady(false);
  };

  const startCamera = async () => {
    try {
      const preferred = localStorage.getItem("preferred_camera_id");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: preferred ? { deviceId: { ideal: preferred } } : { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
      setCameraReady(true);
      setError("");
    } catch {
      setError(t.cameraError);
      setCameraReady(false);
    }
  };

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        await loadFaceModels();
        if (!active) return;
        setAiReady(true);
        await startCamera();
      } catch {
        if (!active) return;
        setAiReady(false);
        setError("AI models not loaded");
      }
    };

    void initialize();

    return () => {
      active = false;
      if (scanTimerRef.current) {
        window.clearTimeout(scanTimerRef.current);
        scanTimerRef.current = null;
      }
      stopCamera();
    };
  }, []);

  const isFaceWellPositioned = (
    detection: {
      detection: {
        box: { x: number; y: number; width: number; height: number };
        score: number;
      };
    },
    video: HTMLVideoElement,
  ) => {
    const { box, score } = detection.detection;
    const frameWidth = video.videoWidth || 1;
    const frameHeight = video.videoHeight || 1;
    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;
    const centeredX = Math.abs(centerX - frameWidth / 2) <= frameWidth * 0.12;
    const centeredY = Math.abs(centerY - frameHeight / 2) <= frameHeight * 0.12;
    const widthRatio = box.width / frameWidth;
    const heightRatio = box.height / frameHeight;
    const sizeOk = widthRatio >= 0.22 && widthRatio <= 0.58 && heightRatio >= 0.28 && heightRatio <= 0.78;

    return score >= 0.55 && centeredX && centeredY && sizeOk;
  };

  const captureAndSave = async (detection: { descriptor: number[] }) => {
    if (!videoRef.current || !canvasRef.current) return;

    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      canvas.width = video.videoWidth || 720;
      canvas.height = video.videoHeight || 960;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        throw new Error("CANVAS_CONTEXT_MISSING");
      }

      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const image = canvas.toDataURL("image/jpeg", 0.92);
      const descriptor = Array.from(detection.descriptor);
      setSaving(true);
      stopCamera();

      const res = await fetch(`${FACE_API_BASE}/register`, {
        method: "POST",
        headers: jsonAuthHeaders(),
        body: JSON.stringify({ image, descriptor }),
      });

      if (res.ok) {
        router.push("/dashboard-employees/mon-profil");
        return;
      }

      const data = await res.json().catch(() => ({}));
      setError(data.error || t.saveError);
    } catch {
      setError(t.saveError);
    }

    setSaving(false);
    captureLockRef.current = false;
    alignmentStreakRef.current = 0;
    setIsAligned(false);
    await startCamera();
  };

  useEffect(() => {
    if (!aiReady || !cameraReady || saving) return;

    let cancelled = false;

    const scan = async () => {
      if (cancelled || captureLockRef.current || saving) return;

      const video = videoRef.current;
      if (!video || video.readyState < 2) {
        alignmentStreakRef.current = 0;
        setIsAligned(false);
        scanTimerRef.current = window.setTimeout(scan, 700);
        return;
      }

      try {
        const detection = await faceapi
          .detectSingleFace(
            video,
            new faceapi.TinyFaceDetectorOptions({
              inputSize: 416,
              scoreThreshold: 0.5,
            }),
          )
          .withFaceLandmarks()
          .withFaceDescriptor();

        if (!detection) {
          alignmentStreakRef.current = 0;
          setIsAligned(false);
          setError("");
          scanTimerRef.current = window.setTimeout(scan, 700);
          return;
        }

        const aligned = isFaceWellPositioned(detection, video);
        setIsAligned(aligned);

        if (aligned) {
          alignmentStreakRef.current += 1;
          setError("");

          if (alignmentStreakRef.current >= 2) {
            captureLockRef.current = true;
            void captureAndSave({ descriptor: Array.from(detection.descriptor) });
            return;
          }
        } else {
          alignmentStreakRef.current = 0;
        }
      } catch {
        alignmentStreakRef.current = 0;
        setIsAligned(false);
        setError(t.faceError);
      }

      scanTimerRef.current = window.setTimeout(scan, 700);
    };

    void scan();

    return () => {
      cancelled = true;
      if (scanTimerRef.current) {
        window.clearTimeout(scanTimerRef.current);
        scanTimerRef.current = null;
      }
    };
  }, [aiReady, cameraReady, saving, t.faceError]);

  const bannerText = error || (saving ? t.saving : aiReady ? (isAligned ? t.centeredFace : t.waitingFace) : t.loadingAi);

  return (
    <main className="min-h-screen bg-[#eef2f7] px-4 py-10" dir={isArabic ? "rtl" : "ltr"}>
      <div className="mx-auto flex min-h-[80vh] max-w-6xl items-center justify-center">
        <section className="w-full overflow-hidden rounded-[30px] border border-slate-200 bg-white shadow-xl">
          <div className="grid lg:grid-cols-[1fr_1.15fr]">
            <div className="bg-[#081735] px-6 py-8 text-white md:px-10 md:py-10">
              <div className="inline-flex rounded-full border border-white/10 bg-white/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.24em] text-white/80">
                {bannerText}
              </div>

              <h1 className="mt-6 text-3xl font-black leading-tight md:text-5xl">
                {t.introTitle}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-7 text-slate-300 md:text-lg">
                {t.introSubtitle}
              </p>

              <div className="mt-8 rounded-[22px] border border-white/10 bg-white/6 p-5 md:p-6">
                <h2 className="text-lg font-bold text-white">{t.instructionsTitle}</h2>
                <div className="mt-5 space-y-4">
                  {t.steps.map((item, index) => (
                    <div key={item} className="flex items-start gap-4 text-slate-200">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-sm font-black text-slate-950">
                        {index + 1}
                      </div>
                      <p className="text-sm leading-6 md:text-base">{item}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-8 rounded-[22px] border border-emerald-400/20 bg-emerald-400/10 p-5 text-sm leading-6 text-emerald-50">
                {t.autoNotice}
              </div>

              {error ? (
                <div className="mt-6 rounded-2xl border border-rose-300/20 bg-rose-500/10 px-5 py-4 text-sm text-rose-100">
                  {error}
                </div>
              ) : null}
            </div>

            <div className="bg-slate-50 px-6 py-8 md:px-10 md:py-10">
              <div className="overflow-hidden rounded-[28px] bg-[#081735] p-4 shadow-2xl shadow-slate-900/10">
                <div
                  className={`relative aspect-[4/3] overflow-hidden rounded-[24px] border-2 transition-colors ${
                    isAligned ? "border-emerald-400" : "border-white/10"
                  }`}
                >
                  <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />

                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div
                      className={`h-[320px] w-[250px] rounded-[140px] border-[3px] border-dashed transition-colors ${
                        isAligned ? "border-emerald-400" : "border-blue-500/80"
                      }`}
                    />
                    <div className="absolute top-4 rounded-full bg-black/70 px-5 py-2.5 text-sm font-semibold text-white">
                      {bannerText}
                    </div>
                    {saving ? (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45">
                        <div className="rounded-full bg-white/95 px-5 py-3 text-sm font-bold text-slate-900">
                          {t.saving}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <canvas ref={canvasRef} className="hidden" />
        </section>
      </div>
    </main>
  );
}
