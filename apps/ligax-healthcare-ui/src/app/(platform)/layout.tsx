import { TopBar } from "@/components/shell/top-bar";
import { AppShell } from "@/components/shell/app-shell";
import { CopilotProvider } from "@/components/shell/copilot-context";
import { AIChatPanel } from "@/components/shell/ai-chat-panel";

export default function PlatformLayout({ children }: { children: React.ReactNode }) {
  return (
    <CopilotProvider>
      <div className="flex h-screen flex-col overflow-hidden bg-background">
        <TopBar />
        <AppShell>{children}</AppShell>
        <AIChatPanel />
      </div>
    </CopilotProvider>
  );
}
