import type { Metadata } from "next";
import type { ReactNode } from "react";
import { DashboardSidebar } from "@/components/dashboard-sidebar";

export const metadata: Metadata = {
  title: "Home",
  description: "CareerLift dashboard workspace.",
};

export default function HomeLayout({ children }: { children: ReactNode }) {
  return (
    <div className="screen-height flex flex-col bg-background text-foreground md:flex-row">
      <DashboardSidebar />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
