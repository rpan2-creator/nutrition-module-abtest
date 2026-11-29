import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque/wdth.css";
import "@fontsource-variable/figtree/index.css";
import "@fontsource-variable/bodoni-moda/opsz.css";
import "./globals.css";
import { Analytics } from "@/lib/posthog";

export const metadata: Metadata = {
  title: "What's in your bowl? · A practical nutrition module",
  description:
    "A 40-minute module on reading real meals: what's in them, how much, and what the day calls for.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Analytics />
        {children}
      </body>
    </html>
  );
}
