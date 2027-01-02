import { AssistantHeader } from "@/features/assistant/components/assistant-header";
import { ChatSidebar } from "@/features/assistant/components/chat-sidebar";

export default function AssistantLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-dvh flex-col pb-19 lg:pb-0">
      <AssistantHeader />
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-1 lg:grid-cols-[260px_minmax(0,1fr)]">
        <ChatSidebar className="hidden lg:flex" />
        {children}
      </div>
    </div>
  );
}
