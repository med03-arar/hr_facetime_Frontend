"use client";

import SubscriptionLock from "@/components/subscription/SubscriptionLock";
import { useEffect, useRef, useState } from "react";
import { useApp } from "@/context/AppContext";
import { extractFaceDescriptor, loadFaceModels } from "@/lib/faceAi";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";

const ATTENDANCE_API_BASE =
  process.env.NEXT_PUBLIC_ATTENDANCE_API_BASE ?? `${API_ORIGIN}/api/v1/attendance`;

type AttendanceRecord = {
  id: number;
  action: "IN" | "OUT";
  work_mode: string;
  method: string;
  source?: string;
  confidence?: number;
  created_at?: string;
};

type EmployeeStats = {
  work_mode?: "ONSITE" | "TELEWORK" | "HYBRID";
  today_records: number;
  total_records: number;
  today_in?: string | null;
  today_out?: string | null;
  last_action?: string | null;
  last_action_at?: string | null;
  telework_records: number;
  onsite_records: number;
};

const COPY = {
  fr: {
    faceTitle: "Pointage facial",
    faceSubtitle: "Ouvrez votre caméra, placez votre visage dans le cadre, puis choisissez IN ou OUT.",
    onsiteTitle: "Pointage présentiel",
    onsiteSubtitle: "Votre pointage se fait uniquement depuis les caméras configurées par le RH.",
    onsiteBox: "Caméra entrée = IN / Caméra sortie = OUT",
    openInTerminal: "Ouvrir terminal IN",
    openOutTerminal: "Ouvrir terminal OUT",
    openCamera: "Ouvrir caméra",
    loadingAi: "Chargement IA...",
    ready: "Reconnaissance faciale prête.",
    cameraReady: "Caméra prête. Placez votre visage dans le cadre.",
    cameraFailed: "Caméra refusée. Utilisez HTTPS et autorisez la caméra.",
    checkingIn: "Vérification visage pour IN...",
    checkingOut: "Vérification visage pour OUT...",
    successIn: "IN enregistré avec succès.",
    successOut: "OUT enregistré avec succès.",
    noFace: "Aucun visage détecté.",
    checkIn: "Check IN",
    checkOut: "Check OUT",
    stats: "Mes statistiques",
    history: "Historique pointage",
    todayIn: "Entrée aujourd’hui",
    todayOut: "Sortie aujourd’hui",
    total: "Total pointages",
    telework: "Télétravail",
    onsite: "Présentiel",
    lastAction: "Dernière action",
    empty: "Aucun pointage trouvé.",
  },
  en: {
    faceTitle: "Face attendance",
    faceSubtitle: "Open your camera, place your face in the frame, then choose IN or OUT.",
    onsiteTitle: "Onsite attendance",
    onsiteSubtitle: "Your attendance is handled only through HR-configured cameras.",
    onsiteBox: "Entry camera = IN / Exit camera = OUT",
    openInTerminal: "Open IN terminal",
    openOutTerminal: "Open OUT terminal",
    openCamera: "Open camera",
    loadingAi: "Loading AI...",
    ready: "Face recognition ready.",
    cameraReady: "Camera ready. Put your face in the frame.",
    cameraFailed: "Camera access failed. Use HTTPS and allow permission.",
    checkingIn: "Verifying face for IN...",
    checkingOut: "Verifying face for OUT...",
    successIn: "IN saved successfully.",
    successOut: "OUT saved successfully.",
    noFace: "No face detected.",
    checkIn: "Check IN",
    checkOut: "Check OUT",
    stats: "My stats",
    history: "Attendance history",
    todayIn: "Today IN",
    todayOut: "Today OUT",
    total: "Total attendance",
    telework: "Remote",
    onsite: "Onsite",
    lastAction: "Last action",
    empty: "No attendance found.",
  },
  ar: {
    faceTitle: "تسجيل الحضور بالوجه",
    faceSubtitle: "افتح الكاميرا، ضع وجهك داخل الإطار، ثم اختر دخول أو خروج.",
    onsiteTitle: "حضور في الشركة",
    onsiteSubtitle: "تسجيل حضورك يتم فقط عبر الكاميرات التي يضبطها مسؤول الموارد البشرية.",
    onsiteBox: "كاميرا الدخول = دخول / كاميرا الخروج = خروج",
    openInTerminal: "فتح محطة الدخول",
    openOutTerminal: "فتح محطة الخروج",
    openCamera: "فتح الكاميرا",
    loadingAi: "جارٍ تحميل الذكاء الاصطناعي...",
    ready: "التعرف على الوجه جاهز.",
    cameraReady: "الكاميرا جاهزة. ضع وجهك داخل الإطار.",
    cameraFailed: "فشل تشغيل الكاميرا. استخدم HTTPS واسمح بالكاميرا.",
    checkingIn: "جارٍ التحقق من الوجه للدخول...",
    checkingOut: "جارٍ التحقق من الوجه للخروج...",
    successIn: "تم تسجيل الدخول بنجاح.",
    successOut: "تم تسجيل الخروج بنجاح.",
    noFace: "لم يتم اكتشاف وجه.",
    checkIn: "دخول",
    checkOut: "خروج",
    stats: "إحصائياتي",
    history: "سجل الحضور",
    todayIn: "دخول اليوم",
    todayOut: "خروج اليوم",
    total: "إجمالي الحضور",
    telework: "عن بعد",
    onsite: "حضوري",
    lastAction: "آخر حركة",
    empty: "لا توجد سجلات حضور.",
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

export default function EmployeePointagePage() {
  const { lang } = useApp();
  const l = (lang as "fr" | "en" | "ar") || "fr";
  const t = COPY[l];
  const isArabic = l === "ar";

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [aiReady, setAiReady] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>(t.loadingAi);
  const [stats, setStats] = useState<EmployeeStats | null>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [lastConfidence, setLastConfidence] = useState<number | null>(null);

  const workMode = stats?.work_mode || "ONSITE";
  const canUseOwnCamera = workMode === "TELEWORK" || workMode === "HYBRID";

  const loadData = async () => {
    const [statsRes, recordsRes] = await Promise.all([
      fetch(`${ATTENDANCE_API_BASE}/me/stats`, { headers: authHeaders() }),
      fetch(`${ATTENDANCE_API_BASE}/me?limit=50`, { headers: authHeaders() }),
    ]);

    setStats(statsRes.ok ? await statsRes.json() : null);
    setRecords(recordsRes.ok ? await recordsRes.json() : []);
  };

  useEffect(() => {
    loadFaceModels()
      .then(() => {
        setAiReady(true);
        setMessage(t.ready);
      })
      .catch(() => {
        setMessage("AI models failed to load. Check /public/models.");
      });

    void loadData();

    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const openCamera = async () => {
    try {
      streamRef.current?.getTracks().forEach((track) => track.stop());

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }

      setCameraReady(true);
      setMessage(t.cameraReady);
    } catch {
      setMessage(t.cameraFailed);
    }
  };

  const submitAttendance = async (action: "IN" | "OUT") => {
    if (!videoRef.current) {
      setMessage(t.openCamera);
      return;
    }

    setBusy(true);
    setMessage(action === "IN" ? t.checkingIn : t.checkingOut);

    try {
      const descriptor = await extractFaceDescriptor(videoRef.current);

      const res = await fetch(`${ATTENDANCE_API_BASE}/telework/recognize`, {
        method: "POST",
        headers: jsonAuthHeaders(),
        body: JSON.stringify({
          action,
          descriptor,
          threshold: 0.52,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setMessage(data.error || t.noFace);
        setLastConfidence(null);
      } else {
        setMessage(action === "IN" ? t.successIn : t.successOut);
        setLastConfidence(data.record?.confidence ?? null);
        await loadData();
      }
    } catch {
      setMessage(t.noFace);
      setLastConfidence(null);
    } finally {
      setBusy(false);
    }
  };

  const fmt = (v?: string | null) => {
    if (!v) return "—";
    return new Date(v).toLocaleString(l === "ar" ? "ar" : l === "en" ? "en-GB" : "fr-FR");
  };

  if (!canUseOwnCamera) {
    return (
      <main className="min-h-screen bg-[#f6f8fc] px-6 py-8" dir={isArabic ? "rtl" : "ltr"}>
        <div className="mx-auto max-w-5xl space-y-6">
          <section className="rounded-[34px] border border-slate-200 bg-white p-8 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
            <p className="text-xs font-black uppercase tracking-[0.22em] text-blue-600">
              ONSITE
            </p>

            <h1 className="mt-3 text-4xl font-black text-slate-950">
              {t.onsiteTitle}
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
              {t.onsiteSubtitle}
            </p>

            <div className="mt-6 rounded-2xl bg-blue-50 p-5 font-semibold text-blue-700">
              {t.onsiteBox}
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <a href="/pointage-camera/entree" target="_blank" className="rounded-3xl bg-emerald-600 p-6 text-center text-lg font-black text-white">
                {t.openInTerminal}
              </a>

              <a href="/pointage-camera/sortie" target="_blank" className="rounded-3xl bg-rose-600 p-6 text-center text-lg font-black text-white">
                {t.openOutTerminal}
              </a>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-4">
              <Stat label={t.todayIn} value={fmt(stats?.today_in)} />
              <Stat label={t.todayOut} value={fmt(stats?.today_out)} />
              <Stat label={t.total} value={stats?.total_records ?? 0} />
              <Stat label={t.lastAction} value={stats?.last_action || "—"} />
            </div>
          </section>
        </div>
      </main>
    );
  }

  return (
    <SubscriptionLock>
    <main className="min-h-screen bg-[#f6f8fc] px-6 py-8" dir={isArabic ? "rtl" : "ltr"}>
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="overflow-hidden rounded-[34px] border border-slate-200 bg-white shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
          <div className="border-b border-slate-100 p-8">
            <div className="flex flex-wrap items-start justify-between gap-5">
              <div>
                <p className="text-xs font-black uppercase tracking-[0.22em] text-blue-600">
                  FACE ID
                </p>

                <h1 className="mt-3 text-4xl font-black text-slate-950">
                  {t.faceTitle}
                </h1>

                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">
                  {t.faceSubtitle}
                </p>
              </div>

              <button
                type="button"
                disabled={!aiReady}
                onClick={openCamera}
                className="rounded-2xl bg-slate-950 px-6 py-3 text-sm font-black text-white shadow-lg disabled:opacity-50"
              >
                {aiReady ? t.openCamera : t.loadingAi}
              </button>
            </div>

            <div className="mt-5 rounded-2xl border border-blue-100 bg-blue-50 px-5 py-4 text-sm font-semibold text-blue-700">
              {message}
              {lastConfidence !== null ? (
                <span className="ml-2">
                  Confidence: {(lastConfidence * 100).toFixed(1)}%
                </span>
              ) : null}
            </div>
          </div>

          <div className="grid gap-0 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="bg-[#07111f] p-6">
              <div className="relative overflow-hidden rounded-[30px] border border-white/10 bg-black shadow-2xl">
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="aspect-video w-full object-cover"
                />

                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <div className="h-[300px] w-[230px] rounded-[140px] border-[3px] border-dashed border-blue-400/90 shadow-[0_0_40px_rgba(96,165,250,0.55)]" />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap justify-center gap-4">
                <button
                  type="button"
                  disabled={!cameraReady || busy}
                  onClick={() => submitAttendance("IN")}
                  className="rounded-2xl bg-emerald-600 px-8 py-4 text-base font-black text-white shadow-lg disabled:opacity-50"
                >
                  {busy ? "..." : t.checkIn}
                </button>

                <button
                  type="button"
                  disabled={!cameraReady || busy}
                  onClick={() => submitAttendance("OUT")}
                  className="rounded-2xl bg-rose-600 px-8 py-4 text-base font-black text-white shadow-lg disabled:opacity-50"
                >
                  {busy ? "..." : t.checkOut}
                </button>
              </div>
            </div>

            <aside className="bg-white p-6">
              <h2 className="text-xl font-black text-slate-950">{t.stats}</h2>

              <div className="mt-5 grid gap-4">
                <Stat label={t.todayIn} value={fmt(stats?.today_in)} />
                <Stat label={t.todayOut} value={fmt(stats?.today_out)} />
                <Stat label={t.total} value={stats?.total_records ?? 0} />
                <Stat label={t.telework} value={stats?.telework_records ?? 0} />
                <Stat label={t.onsite} value={stats?.onsite_records ?? 0} />
                <Stat label={t.lastAction} value={stats?.last_action || "—"} />
              </div>
            </aside>
          </div>
        </section>

        <section className="rounded-[34px] border border-slate-200 bg-white p-8 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
          <h2 className="text-xl font-black text-slate-950">{t.history}</h2>

          <div className="mt-5 space-y-3">
            {records.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-400">
                {t.empty}
              </div>
            ) : (
              records.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-100 p-4">
                  <div>
                    <p className="font-black text-slate-900">{r.method}</p>
                    <p className="text-xs text-slate-400">{r.work_mode} · {r.source || "—"}</p>
                  </div>

                  <div className="text-right">
                    <span className={`rounded-full px-3 py-1 text-xs font-black ${r.action === "IN" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                      {r.action}
                    </span>

                    <p className="mt-1 text-xs text-slate-400">
                      {fmt(r.created_at)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
    </SubscriptionLock>
  );
}

function Stat({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
      <p className="text-xs font-black uppercase tracking-[0.12em] text-slate-400">
        {label}
      </p>
      <p className="mt-2 text-lg font-black text-slate-950">{value}</p>
    </div>
  );
}