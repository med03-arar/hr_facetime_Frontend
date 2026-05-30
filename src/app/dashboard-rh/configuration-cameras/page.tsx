"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "@/context/AppContext";

const COPY = {
  fr: {
    title: "Configuration des caméras",
    subtitle: "Choisissez quelle caméra sert à l’entrée et quelle caméra sert à la sortie.",
    detect: "Détecter les caméras",
    entry: "Caméra entrée IN",
    exit: "Caméra sortie OUT",
    save: "Enregistrer",
    testEntry: "Tester entrée",
    testExit: "Tester sortie",
    saved: "Configuration sauvegardée.",
    noCamera: "Aucune caméra détectée.",
    entryLink: "Ouvrir terminal entrée",
    exitLink: "Ouvrir terminal sortie",
  },
  en: {
    title: "Camera configuration",
    subtitle: "Choose which camera is used for check-in and which one is used for check-out.",
    detect: "Detect cameras",
    entry: "Entry camera IN",
    exit: "Exit camera OUT",
    save: "Save",
    testEntry: "Test entry",
    testExit: "Test exit",
    saved: "Configuration saved.",
    noCamera: "No camera detected.",
    entryLink: "Open entry terminal",
    exitLink: "Open exit terminal",
  },
  ar: {
    title: "إعداد الكاميرات",
    subtitle: "اختر الكاميرا الخاصة بالدخول والكاميرا الخاصة بالخروج.",
    detect: "اكتشاف الكاميرات",
    entry: "كاميرا الدخول",
    exit: "كاميرا الخروج",
    save: "حفظ",
    testEntry: "اختبار الدخول",
    testExit: "اختبار الخروج",
    saved: "تم حفظ الإعداد.",
    noCamera: "لا توجد كاميرا.",
    entryLink: "فتح محطة الدخول",
    exitLink: "فتح محطة الخروج",
  },
} as const;

export default function CameraConfigurationPage() {
  const { lang } = useApp();
  const l = (lang as "fr" | "en" | "ar") || "fr";
  const t = COPY[l];

  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [entryCamera, setEntryCamera] = useState("");
  const [exitCamera, setExitCamera] = useState("");
  const [message, setMessage] = useState("");

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const detect = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    stream.getTracks().forEach((track) => track.stop());

    const all = await navigator.mediaDevices.enumerateDevices();
    const cams = all.filter((d) => d.kind === "videoinput");

    setDevices(cams);
    setEntryCamera(localStorage.getItem("attendance_camera_in") || cams[0]?.deviceId || "");
    setExitCamera(localStorage.getItem("attendance_camera_out") || cams[1]?.deviceId || cams[0]?.deviceId || "");
  };

  const preview = async (deviceId: string) => {
    if (!deviceId) return;
    streamRef.current?.getTracks().forEach((track) => track.stop());

    const stream = await navigator.mediaDevices.getUserMedia({
      video: { deviceId: { exact: deviceId } },
      audio: false,
    });

    streamRef.current = stream;
    if (videoRef.current) videoRef.current.srcObject = stream;
  };

  const save = () => {
    localStorage.setItem("attendance_camera_in", entryCamera);
    localStorage.setItem("attendance_camera_out", exitCamera);
    setMessage(t.saved);
  };

  useEffect(() => {
    void detect();
    return () => streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  return (
    <main className="min-h-screen bg-[#f6f8fc] px-6 py-8">
      <div className="mx-auto max-w-6xl rounded-[30px] border border-slate-200 bg-white p-8 shadow-lg">
        <h1 className="text-3xl font-extrabold text-slate-900">{t.title}</h1>
        <p className="mt-2 text-sm text-slate-500">{t.subtitle}</p>

        <button type="button" onClick={detect} className="mt-6 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white">
          {t.detect}
        </button>

        {devices.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-200 p-8 text-center text-slate-400">
            {t.noCamera}
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            <CameraBox label={t.entry} value={entryCamera} setValue={setEntryCamera} devices={devices} testLabel={t.testEntry} onTest={() => preview(entryCamera)} />
            <CameraBox label={t.exit} value={exitCamera} setValue={setExitCamera} devices={devices} testLabel={t.testExit} onTest={() => preview(exitCamera)} />
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <button type="button" onClick={save} className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white">
            {t.save}
          </button>

          <a href="/pointage-camera/entree" target="_blank" className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-bold text-white">
            {t.entryLink}
          </a>

          <a href="/pointage-camera/sortie" target="_blank" className="rounded-xl bg-rose-600 px-6 py-3 text-sm font-bold text-white">
            {t.exitLink}
          </a>
        </div>

        {message ? <p className="mt-3 text-sm text-slate-500">{message}</p> : null}

        <div className="mt-8 overflow-hidden rounded-3xl bg-black">
          <video ref={videoRef} autoPlay muted playsInline className="aspect-video w-full object-cover" />
        </div>
      </div>
    </main>
  );
}

function CameraBox({ label, value, setValue, devices, testLabel, onTest }: {
  label: string;
  value: string;
  setValue: (v: string) => void;
  devices: MediaDeviceInfo[];
  testLabel: string;
  onTest: () => void;
}) {
  return (
    <div className="rounded-3xl border border-slate-200 p-6">
      <label className="mb-2 block text-sm font-bold text-slate-700">{label}</label>
      <select value={value} onChange={(e) => setValue(e.target.value)} className="w-full rounded-xl border border-slate-200 px-4 py-3">
        {devices.map((cam, index) => (
          <option key={cam.deviceId} value={cam.deviceId}>
            {cam.label || `Camera ${index + 1}`}
          </option>
        ))}
      </select>

      <button type="button" onClick={onTest} className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-white">
        {testLabel}
      </button>
    </div>
  );
}
