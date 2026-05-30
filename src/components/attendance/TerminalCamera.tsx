"use client";

import { useEffect, useRef, useState } from "react";
import { extractFaceDescriptor, loadFaceModels } from "@/lib/faceAi";

const API_ORIGIN = process.env.NEXT_PUBLIC_API_ORIGIN ?? "http://localhost:8088";
const ATTENDANCE_API_BASE = process.env.NEXT_PUBLIC_ATTENDANCE_API_BASE ?? `${API_ORIGIN}/api/v1/attendance`;

export default function TerminalCamera({ action }: { action: "IN" | "OUT" }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("Chargement IA...");
  const [busy, setBusy] = useState(false);

  const storageKey = action === "IN" ? "attendance_camera_in" : "attendance_camera_out";

  const startCamera = async () => {
    const deviceId = localStorage.getItem(storageKey);

    const stream = await navigator.mediaDevices.getUserMedia({
      video: deviceId ? { deviceId: { exact: deviceId } } : true,
      audio: false,
    });

    streamRef.current = stream;
    if (videoRef.current) videoRef.current.srcObject = stream;
  };

  useEffect(() => {
    loadFaceModels()
      .then(() => startCamera())
      .then(() => {
        setReady(true);
        setMessage(action === "IN" ? "Terminal entrée prêt" : "Terminal sortie prêt");
      })
      .catch(() => setMessage("Erreur caméra ou modèles IA"));

    return () => streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const scan = async () => {
    if (!videoRef.current || busy) return;

    setBusy(true);
    setMessage("Scan visage...");

    try {
      const descriptor = await extractFaceDescriptor(videoRef.current);

      const res = await fetch(`${ATTENDANCE_API_BASE}/terminal/recognize`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ descriptor, action, source: action === "IN" ? "ENTRY_CAMERA" : "EXIT_CAMERA" }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setMessage(data.error || "Visage non reconnu");
      } else {
        setMessage(`${data.employee_name || "Employé"} - ${action} enregistré`);
      }
    } catch {
      setMessage("Aucun visage détecté");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#07111f] p-6 text-white">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 rounded-3xl border border-white/10 bg-white/10 p-6">
          <h1 className="text-4xl font-black">
            {action === "IN" ? "Caméra Entrée - IN" : "Caméra Sortie - OUT"}
          </h1>
          <p className="mt-2 text-white/70">{message}</p>
        </div>

        <div className="overflow-hidden rounded-[36px] border border-white/10 bg-black shadow-2xl">
          <video ref={videoRef} autoPlay muted playsInline className="aspect-video w-full object-cover" />
        </div>

        <div className="mt-6 flex justify-center">
          <button type="button" disabled={!ready || busy} onClick={scan} className="rounded-2xl bg-gradient-to-r from-blue-600 to-violet-600 px-10 py-4 text-lg font-black text-white disabled:opacity-50">
            {busy ? "Scanning..." : action === "IN" ? "Confirmer Entrée" : "Confirmer Sortie"}
          </button>
        </div>
      </div>
    </main>
  );
}
