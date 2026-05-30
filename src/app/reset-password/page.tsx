import { Suspense } from "react";
import ResetPasswordClient from "./ResetPasswordClient";

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#f3f6ff] text-sm text-slate-500">
          Loading...
        </main>
      }
    >
      <ResetPasswordClient />
    </Suspense>
  );
}
