import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareerLift",
  description:
    "CareerLift helps Nigerian graduates turn real experience into clear CVs and job-specific cover letters.",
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
