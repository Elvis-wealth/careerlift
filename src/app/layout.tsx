import type { Metadata } from "next";
import "./globals.css";

const SITE_URL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const SITE_DESCRIPTION =
  "CareerLift helps Nigerian graduates turn real experience into clear CVs and job-specific cover letters.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "CareerLift",
  title: {
    default: "CareerLift — Fix your CV and write cover letters for real jobs",
    template: "%s | CareerLift",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "CareerLift",
    "Nigerian graduates",
    "CV review",
    "cover letter",
    "NYSC",
    "SIWES",
    "job application coach",
  ],
  openGraph: {
    type: "website",
    locale: "en_NG",
    siteName: "CareerLift",
    title: "CareerLift — Fix your CV and write cover letters for real jobs",
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: {
    card: "summary_large_image",
    title: "CareerLift — Fix your CV and write cover letters for real jobs",
    description: SITE_DESCRIPTION,
  },
  robots: {
    index: true,
    follow: true,
  },
  alternates: {
    canonical: "/",
  },
  icons: {
    icon: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
