import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Access — Event access management",
    template: "%s · Access",
  },
  description:
    "Create events, share public or private invitations, collect RSVPs and verify entry with a single event QR. No guest accounts, no printed tickets.",
  applicationName: "Access",
  openGraph: {
    title: "Access — Event access management",
    description:
      "Create. Invite. Confirm. Verify. Enter. A complete access layer for every event.",
    type: "website",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#FBFAF7",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
