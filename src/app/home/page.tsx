import { ChatInput } from "@/components/chat-input";

export default function DashboardHomePage() {
  return (
    <main className="flex flex-1 flex-col justify-between">
      <div className="space-y-2 p-4 sm:p-6">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Home</h1>
        <p className="text-sm text-foreground">No CV yet. This workspace is a preview.</p>
      </div>
      <ChatInput />
    </main>
  );
}
