/**
 * Local addition (not upstream): the name the desktop's assistant goes by.
 *
 * Upstream calls the assistant Ryo, after its author. Here it takes the site
 * owner's first name from his profile, so Chats, the search box and the
 * Command Prompt all follow one source.
 *
 * Upstream's credits are left as they are: "Ryo Lu" as each program's creator
 * and the name ryOS are attribution, not the assistant.
 */
import profile from "@/data/profile.json";

export const ASSISTANT_NAME: string = profile.person.first;
/** What is typed in the Command Prompt to reach the assistant. */
export const ASSISTANT_COMMAND = ASSISTANT_NAME.toLowerCase();
export const ASSISTANT_HANDLE = `@${ASSISTANT_COMMAND}`;

// "ryo", "Ryo" or "@ryo" as a word of its own. Not ryOS, and not an address
// such as ryo.lu.
const UPSTREAM_NAME = /(^|[^A-Za-z./])(@?)(ryo)(?![A-Za-z]|\.lu)/gi;

// Upstream names the TV's first channel after its author. Here it is the
// channel that plays the Videos library, and the TV labels it by number.
const UPSTREAM_CHANNEL = /Ryo ?TV/g;
const FIRST_CHANNEL = "CH 1";
const NAMES_THE_CHANNEL = ["apps.tv.", "apps.videos."];

// Chats invites visitors to "Sign in to ryOS". This desktop is not upstream's
// service, so the invitation takes each language's plain "Sign in".
const SIGN_IN_TO_UPSTREAM = ["apps", "chats", "status", "loginToRyOS"];
const PLAIN_SIGN_IN = ["apps", "chats", "status", "loginButton"];

function read(messages: unknown, keys: string[]): unknown {
  return keys.reduce<unknown>(
    (at, key) =>
      at && typeof at === "object"
        ? (at as Record<string, unknown>)[key]
        : undefined,
    messages
  );
}

// Wording where "Ryo" is not the assistant: the video channel, the admin
// account and the named voices of the speech service.
const NOT_THE_ASSISTANT = [
  "apps.tv.",
  "apps.videos.",
  "apps.admin.",
  "apps.control-panels.ttsVoices.",
];

/** Upstream's assistant name in a sentence, replaced by this desktop's. */
export function nameAssistant(text: string): string {
  return text.replace(
    UPSTREAM_NAME,
    (_match, before: string, at: string, name: string) =>
      before +
      (at
        ? ASSISTANT_HANDLE
        : name[0] === "R"
          ? ASSISTANT_NAME
          : ASSISTANT_COMMAND)
  );
}

// Three languages spell the name in their own script, in Chats and the
// Command Prompt only.
const OWN_SCRIPT = ["apps.chats.", "apps.terminal."];

function nameAssistantInOwnScript(text: string): string {
  if (text === "료") return ASSISTANT_NAME;
  return text.replace(/Рио|リョウ/g, ASSISTANT_NAME);
}

/** A copy of a language's wording with the assistant renamed throughout. */
export function nameAssistantIn<T>(messages: T, path = ""): T {
  if (typeof messages === "string") {
    if (NAMES_THE_CHANNEL.some((prefix) => path.startsWith(prefix))) {
      return messages.replace(UPSTREAM_CHANNEL, FIRST_CHANNEL) as T;
    }
    if (NOT_THE_ASSISTANT.some((prefix) => path.startsWith(prefix))) {
      return messages;
    }
    const named = nameAssistant(messages);
    return (
      OWN_SCRIPT.some((prefix) => path.startsWith(prefix))
        ? nameAssistantInOwnScript(named)
        : named
    ) as T;
  }
  if (Array.isArray(messages)) {
    return messages.map((item, index) =>
      nameAssistantIn(item, `${path}${index}.`)
    ) as T;
  }
  if (messages && typeof messages === "object") {
    const copy: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(messages)) {
      const next = typeof value === "string" ? path + key : `${path}${key}.`;
      copy[key] = nameAssistantIn(value, next);
    }
    if (path === "") {
      const plain = read(copy, PLAIN_SIGN_IN);
      const status = read(copy, SIGN_IN_TO_UPSTREAM.slice(0, -1));
      if (typeof plain === "string" && status && typeof status === "object") {
        (status as Record<string, unknown>)[SIGN_IN_TO_UPSTREAM[3]] = plain;
      }
    }
    return copy as T;
  }
  return messages;
}
