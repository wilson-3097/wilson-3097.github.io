import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { PROFILE } from "@/lib/data";

const inter = localFont({
  src: "../fonts/InterTight-Variable.woff2",
  weight: "100 900",
  variable: "--f-inter",
  display: "swap",
});
const mono = localFont({
  src: "../fonts/JetBrainsMono-Variable.woff2",
  weight: "100 800",
  variable: "--f-mono",
  display: "swap",
});

const title = `${PROFILE.name}, ${PROFILE.role}`;
const description = PROFILE.introLine + " " + PROFILE.location + ".";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3010"),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: { title, description, type: "website", images: [{ url: "/og.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", title, description, images: ["/og.jpg"] },
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }] },
};
export const viewport: Viewport = { themeColor: "#edeff3", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body>
        <noscript>
          <style>{".rv,.rv-mask>span,.path>li{opacity:1!important;transform:none!important}"}</style>
        </noscript>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: PROFILE.name,
              jobTitle: PROFILE.role,
              worksFor: { "@type": "Organization", name: PROFILE.employer },
              address: { "@type": "PostalAddress", addressLocality: "Bengaluru", addressCountry: "IN" },
              email: PROFILE.email,
              sameAs: [PROFILE.github, PROFILE.linkedin],
            }),
          }}
        />
        {children}
      </body>
    </html>
  );
}
