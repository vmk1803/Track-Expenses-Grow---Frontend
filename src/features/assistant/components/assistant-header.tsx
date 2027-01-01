"use client";

import { Header } from "@/components/ui/header";
import { ChatSidebar } from "@/features/assistant/components/chat-sidebar";

/** The app header, with the chats in its small-screen sidebar. */
export function AssistantHeader() {
  return (
    <Header
      renderSidebarContent={(close) => (
        <ChatSidebar onChatOpen={close} className="flex border-r-0 bg-transparent p-0" />
      )}
    />
  );
}
