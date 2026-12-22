import { ButtonLink } from "@/components/button";
import { Container } from "@/components/container";

export default function HomePage() {
  return (
    <main className="flex flex-1 items-center py-8">
      <Container className="max-w-3xl">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
          Fix your CV and write cover letters for real jobs.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-foreground sm:text-lg">
          CareerLift is a web app being built to help Nigerian graduates turn their real experience
          into clear CVs and job-specific cover letters.
        </p>
        <div className="mt-8">
          <ButtonLink href="/sign-up" variant="primary" className="px-6 py-3 text-base">
            Get Started
          </ButtonLink>
        </div>
      </Container>
    </main>
  );
}
