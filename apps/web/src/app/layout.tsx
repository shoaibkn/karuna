import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Suspense } from "react";

import { ConvexClientProvider } from "@/lib/convex-client";
import "./globals.css";

export const metadata: Metadata = {
  title: "Karuna — neighbours helping animals in distress",
  description:
    "Report an animal in distress, see what is happening nearby, and commit to help. A community platform for individuals, NGOs and shelters.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#F4F1EA] text-[#1A1A18]">
        <Suspense>
          <ConvexClientProvider>{children}</ConvexClientProvider>
        </Suspense>
      </body>
    </html>
  );
}
