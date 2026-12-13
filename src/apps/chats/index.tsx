import { BaseApp } from "../base/types";
import { ChatsAppComponent } from "./components/chats-app/ChatsAppComponent";

// Re-export metadata from separate file to avoid eager loading of components
export { appMetadata, helpItems } from "./metadata";

// Import for local use
import { appMetadata, helpItems } from "./metadata";

import { ASSISTANT_NAME } from "@/config/assistant";
export const ChatsApp: BaseApp = {
  id: "chats",
  name: "Chats",
  icon: { type: "image", src: appMetadata.icon },
  description: `Chat with ${ASSISTANT_NAME}, your personal AI assistant`,
  component: ChatsAppComponent,
  helpItems,
  metadata: appMetadata,
};
