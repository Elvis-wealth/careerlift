import type { Metadata } from "next";
import { Container } from "@/components/container";

export const metadata: Metadata = {
  title: "About",
  description:
    "About CareerLift — an installable web app helping Nigerian graduates aged 18+ prepare clear CVs and cover letters.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <main className="flex-1 py-12">
      <Container className="max-w-3xl space-y-6">
        <h1 className="text-3xl font-bold tracking-tight text-foreground">About CareerLift</h1>
        <p className="text-base leading-relaxed text-foreground">
          CareerLift is an installable web app being built to help Nigerian graduates aged 18 and
          older fix an existing CV, build one from nothing, and write a cover letter matched to a
          specific job advert.
        </p>
        <div className="rounded-token-md border border-border p-6 space-y-2">
          <p className="text-sm text-foreground">
            <strong>Owner:</strong> Elvis Okolo
          </p>
          <p className="text-sm text-foreground">
            <strong>Target launch:</strong> 31 March 2027
          </p>
          <p className="text-sm text-foreground">
            <strong>Current status:</strong> Early scaffold preview. Login, AI coaching, and CV
            tools are not connected yet.
          </p>
        </div>
      </Container>
    </main>
  );
}
