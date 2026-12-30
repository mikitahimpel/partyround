import * as m from "$lib/paraglide/messages";

/** Where the page lives; the app's offers and the landing link here. */
export const CLAUDE_PAGE_PATH = "/claude";

// The web app proxies `/api` to the API Worker, so the MCP server shares the site's origin.
const MCP_PATH = "/api/mcp";
const CLAUDE_CODE_SERVER_NAME = "partyround";

export const mcpUrlFor = (origin: string): string => `${origin}${MCP_PATH}`;

export const claudeCodeCommand = (mcpUrl: string): string =>
  `claude mcp add --transport http ${CLAUDE_CODE_SERVER_NAME} ${mcpUrl}`;

export const webConnectSteps = (): ReadonlyArray<string> => [
  m.claude_connect_web_step_1(),
  m.claude_connect_web_step_2(),
  m.claude_connect_web_step_3(),
];

export const examplePrompts = (): ReadonlyArray<string> => [
  m.claude_ask_1(),
  m.claude_ask_topic_grid(),
  m.claude_ask_2(),
  m.claude_ask_3(),
  m.claude_ask_4(),
  m.claude_ask_5(),
  m.claude_ask_6(),
];

export const claudeFaq = (): ReadonlyArray<{ question: string; answer: string }> => [
  { question: m.claude_faq_q1(), answer: m.claude_faq_a1() },
  { question: m.claude_faq_q2(), answer: m.claude_faq_a2() },
  { question: m.claude_faq_q3(), answer: m.claude_faq_a3() },
  { question: m.claude_faq_q4(), answer: m.claude_faq_a4() },
  { question: m.claude_faq_q5(), answer: m.claude_faq_a5() },
];

/** Puts `text` on the clipboard; false when the browser refuses, which it explains itself. */
export const copyText = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};
