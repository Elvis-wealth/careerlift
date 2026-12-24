import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about CareerLift for Nigerian graduates preparing CVs and cover letters.",
  alternates: { canonical: "/faq" },
};

const FAQ_ITEMS = [
  {
    question: "Who is CareerLift for?",
    answer: "Job-hunting Nigerian graduates aged 18 and older.",
  },
  {
    question: "Which CV formats will version 1 support?",
    answer:
      "PDF files, Word (.docx) files, pasted text, photos of a printed CV, and a guided form with typed or spoken answers.",
  },
  {
    question: "How will sign-in work?",
    answer: "With a 6-digit code sent to your email address. There is no password to remember.",
  },
  {
    question: "What will CareerLift not do?",
    answer:
      "It will never invent experience, grades, or numbers, never submit applications for you, never list or recommend jobs, never write generic cover letters, and take no payments in version 1.",
  },
  {
    question: "Are login and AI working right now?",
    answer: "Not connected yet. This preview shows the page structure and navigation only.",
  },
] as const;

export default function FaqPage() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="page-shell mt-16 pb-12">
        <div className="max-w-3xl space-y-6">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">FAQ</h1>
          <div className="divide-y divide-border rounded-token-md border border-border">
            {FAQ_ITEMS.map((item) => (
              <section key={item.question} className="p-6">
                <h2 className="text-lg font-semibold text-foreground">{item.question}</h2>
                <p className="mt-2 text-base leading-relaxed text-foreground">{item.answer}</p>
              </section>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
