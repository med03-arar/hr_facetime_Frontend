import type { Metadata } from "next";
import "./globals.css";
import { AppProvider } from "@/context/AppContext";

export const metadata: Metadata = {
  title: "HR FaceTime - Système RH Intelligent",
  description:
    "Optimisez la gestion des présences et des ressources humaines avec une solution intelligente, sécurisée et facile à utiliser.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
