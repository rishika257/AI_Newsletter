
import { llm } from "../llm";
import { NewsletterState } from "./types";

// 🔥 Better context compression
function compressContext(docs: any[], maxChars = 1200): string {
  const seen = new Set<string>();
  let result = "";

  for (const doc of docs) {
    const text = doc.pageContent.trim();
    if (!text || text.length < 80) continue;

    const key = text.slice(0, 80);
    if (seen.has(key)) continue;
    seen.add(key);

    const snippet = text.slice(0, 200);

    if (result.length + snippet.length > maxChars) break;
    result += snippet + "\n\n";
  }

  return result.trim();
}

export async function writerAgent(
  state: NewsletterState
): Promise<Partial<NewsletterState>> {
  console.log(`[WriterAgent:${state.topic}] Generating section...`);

  const context = compressContext(state.docs);

  if (!context || context.length < 100) {
    console.log(`[WriterAgent:${state.topic}] Weak context — skipping`);
    return { draft: "" };
  }

  const response = await llm.invoke([
    {
      role: "user",
      content: `Write a factual newsletter section about ${state.topic.replace("_", " ").toUpperCase()}.

RULES:
- Use ONLY facts from context
- Do NOT invent or assume
- If data is limited → write whatever is available (DO NOT return empty)

STYLE:
- 2 short paragraphs
- Clear, factual, concise
- No markdown
- No fluff or opinions

FOCUS:
- Extract key developments
- Mention specific events, policies, companies, or changes
- Avoid repetition

Context:
${context}

Write section now:`
    },
  ]);

  const draft = (response.content as string).trim();

  // 🔥 Relaxed filtering (IMPORTANT FIX)
  if (
    draft.length < 50 ||
    /no information/i.test(draft) ||
    /not available/i.test(draft)
  ) {
    console.log(`[WriterAgent:${state.topic}] Weak draft — skipping`);
    return { draft: "" };
  }

  console.log(`[WriterAgent:${state.topic}] Done — ${draft.length} chars`);

  return { draft };
}