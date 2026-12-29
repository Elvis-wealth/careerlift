import { Suspense } from "react";
import { DashboardWorkspace } from "@/components/dashboard-workspace";

export default function DashboardHomePage() {
  return (
    <Suspense fallback={<main className="flex flex-1" />}>
      <DashboardWorkspace />
    </Suspense>
  );
}
