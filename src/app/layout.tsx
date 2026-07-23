import type { Metadata } from "next";
import { AuthProvider } from "@/components/AuthProvider";
import { AuroraBackground } from "@/components/effects/AuroraBackground";
import "./globals.css";

export const metadata: Metadata = {
  title: "ROSTR — Smart Attendance System",
  description: "AI-powered face-recognition attendance for classrooms."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{document.documentElement.setAttribute('data-theme', localStorage.getItem('rostr-theme') || 'dark');}catch(e){}`
          }}
        />
      </head>
      <body>
        <AuroraBackground />
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
