import type { Metadata } from "next";
import "./globals.css";
import { WorkspaceProvider } from "@/context/WorkspaceContext";

export const metadata: Metadata = {
  title: "CreatorOS AI — AI Content Workspace for Indian Creators",
  description:
    "Plan, script, caption, and schedule content across Instagram, YouTube, Facebook, and more with CreatorOS AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-[#0B0B12] text-white font-sans antialiased selection:bg-[#7957F5]/30 selection:text-white">
        <WorkspaceProvider>{children}</WorkspaceProvider>
      </body>
    </html>
  );
}
