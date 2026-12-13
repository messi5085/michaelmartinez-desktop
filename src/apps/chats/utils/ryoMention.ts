import { ASSISTANT_HANDLE } from "@/config/assistant";

export function parseRyoMention(
  input: string,
  nudgeText: string
): { isMention: boolean; messageContent: string } {
  if (input.startsWith(`${ASSISTANT_HANDLE} `)) {
    return {
      isMention: true,
      messageContent: input.substring(ASSISTANT_HANDLE.length).trim(),
    };
  }

  if (input === ASSISTANT_HANDLE) {
    return { isMention: true, messageContent: nudgeText };
  }

  return { isMention: false, messageContent: "" };
}
