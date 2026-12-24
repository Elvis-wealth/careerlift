import Link from "next/link";
import { Info } from "lucide-react";

export interface AuthCardProps {
  heading: string;
  description: string;
  alternatePrompt: string;
  alternateLabel: string;
  alternateHref: string;
}

function AuthHeader() {
  return (
    <header className="page-shell py-6">
      <Link
        href="/"
        className="focus-ring inline-block rounded-token-sm px-1 py-0.5 text-lg font-bold tracking-tight text-foreground underline-offset-4 decoration-2 hover:underline"
      >
        CareerLift
      </Link>
    </header>
  );
}

export function AuthCard(props: AuthCardProps) {
  return (
    <div className="screen-height flex flex-col bg-background text-foreground">
      <AuthHeader />
      <main className="page-shell mt-12 flex flex-1 flex-col pb-12">
        <div className="w-full max-w-md rounded-token-md border border-border p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">{props.heading}</h1>
          <p className="mt-2 text-sm leading-relaxed text-foreground">{props.description}</p>
          <p
            role="status"
            className="mt-6 flex items-start gap-2 rounded-token-sm border border-border p-3 text-sm text-foreground"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Login is not connected yet.</span>
          </p>
          <p className="mt-6 text-sm text-foreground">
            {props.alternatePrompt}{" "}
            <Link
              href={props.alternateHref}
              className="focus-ring font-medium underline underline-offset-4"
            >
              {props.alternateLabel}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
