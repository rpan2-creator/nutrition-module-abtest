import type { Metadata } from "next";
import "@fontsource-variable/bricolage-grotesque/wdth.css";
import "@fontsource-variable/figtree/index.css";
import "@fontsource-variable/bodoni-moda/opsz.css";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "./globals.css";
import { Analytics } from "@/lib/posthog";

export const metadata: Metadata = {
  title: "What's in your bowl? · A practical nutrition module",
  description:
    "A 50-minute interactive module: how food becomes energy, what your body keeps, absorption partners, calories vs nutrients, and real-life choices.",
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
