import { llm } from "../llm";

export async function editorAgent(
  drafts: string[],
  allDocs: any[]
): Promise<{
  newsletter: string;
  score: number;
  label: string;
  flaggedClaims: string[];
  shouldSend: boolean;
  readTime: number;
  analysis: string;
}> {

  const validDrafts = drafts.filter((d) => {
    if (!d || d.trim().length < 50) return false;
    if (/no information available/i.test(d)) return false;
    return true;
  });

  console.log(
    `[EditorAgent] ${validDrafts.length} valid drafts from ${drafts.length} total`
  );

  const date = new Date().toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  // 🔥 FALLBACK
  if (validDrafts.length === 0) {
    return {
      newsletter: `AI Newsletter – ${date}\n\nLimited data available today.`,
      score: 0.6,
      label: "partial",
      flaggedClaims: ["Low data coverage"],
      shouldSend: false,
      readTime: 1,
      analysis: "Coverage: Low | Clarity: Medium | Depth: Low | Gap: Insufficient data",
    };
  }

  const cleanedDrafts = validDrafts.map((d) =>
    d
      .replace(
        /^#\s*(AI_RESEARCH|ENERGY|GEOPOLITICS|INDIA_AI|INDIA_IMPACT_SYNTHESIS)\s*\n?/gim,
        ""
      )
      .trim()
  );

  // 🔥 INCREASE CONTEXT SIZE (800 → 2000)
  const truncatedDrafts = cleanedDrafts.map((d) => d.slice(0, 2000));
  const combined = truncatedDrafts.join("\n\n---\n\n");

  // 🖼️ EXTRACT LEGITIMATE IMAGE URLS PROGRAMMATICALLY (Zero token cost)
  const extractedImages: string[] = [];
  if (Array.isArray(allDocs)) {
    allDocs.forEach((doc) => {
      const meta = doc.metadata || {};
      const imgUrl = meta.image || meta.urlToImage || meta.thumbnail;
      if (imgUrl && typeof imgUrl === "string" && /^https?:\/\//i.test(imgUrl)) {
        if (!extractedImages.includes(imgUrl)) {
          extractedImages.push(imgUrl);
        }
      }
    });
  }

  // Format the image list for the prompt context window safely
  const imageContextBlock = extractedImages.length > 0
    ? `AVAILABLE LEGITIMATE IMAGE URLS:\n${extractedImages.map(url => `- ${url}`).join("\n")}`
    : "AVAILABLE LEGITIMATE IMAGE URLS: None available.";

  // 🔥 IMPROVED PROMPT (NO TRENDS + MORE NEWS + DYNAMIC IMAGE MAPPING)
  const response = await llm.invoke([
    {
      role: "user",
      content: `You are a professional newsletter editor.

TASK:
Rewrite the drafts into a structured, high-quality newsletter.

RULES:
- Start with: AI Newsletter – ${date}
- DO NOT include a "Key Trends" section
- Create clear section headings
- Each section MUST contain 2–3 distinct news items
- Do NOT overly summarize — preserve important details
- You may use bullet points inside sections for clarity
- ONLY use the provided drafts

IMAGE LAYOUT RULE:
- You have been provided a list of verified, legitimate image URLs below.
- For each main section heading, select up to ONE highly contextually matching image URL from the list.
- Embed it on its own line immediately underneath that section heading using standard markdown image syntax: ![News Illustration](IMAGE_URL)
- CRITICAL: Never make up or hallucinate an image URL. If no URL naturally matches, or the list is empty, omit the image tag entirely.

INSIGHT:
At the end of EACH section, add:
"What this means:" followed by a one-line implication

SCORING:
- 0.9–1.0 → fully grounded
- 0.75–0.89 → mostly grounded
- 0.5–0.74 → partial
- <0.5 → hallucinated

DRAFTS:
${combined}

${imageContextBlock}

Generate newsletter and evaluation.`,
    },
  ]);

  const full = (response.content as string).trim();

  let newsletter = full;
  let score = 0.75;
  let label = "partial";
  let flaggedClaims: string[] = [];

  // Robust extraction of trailing evaluation JSON or plain-text evaluation blocks.
  // 1) Attempt to find a trailing JSON object (scan for last '{' and try to parse to EOF).
  // 2) If not found, strip common evaluation labels and any following commentary.
  let evaluationObj: any = null;
  let cleaned = full;

  for (let i = full.lastIndexOf("{"); i >= 0; i = full.lastIndexOf("{", i - 1)) {
    const candidate = full.slice(i).trim();
    try {
      const parsed = JSON.parse(candidate);
      evaluationObj = parsed;
      cleaned = full.slice(0, i).trim();
      break;
    } catch {
      // continue searching earlier '{'
    }
  }

  if (!evaluationObj) {
    const evalRegex = /(EVAL(?:UATION)?|EVALUATION|ANALYSIS|EVAL):?\s*([\s\S]*)$/i;
    const m = full.match(evalRegex);
    if (m && m.index !== undefined) {
      // Remove the labelled evaluation/commentary block from the end
      cleaned = full.slice(0, m.index).trim();
      // Attempt to parse any JSON inside the captured block
      const maybeJson = m[2].trim();
      try {
        evaluationObj = JSON.parse(maybeJson);
      } catch {
        // keep evaluationObj null — we still strip the commentary from output
        evaluationObj = null;
      }
    }
  }

  // Final newsletter content (without evaluation blocks)
  newsletter = cleaned.replace(/[\r\n]+$/g, "").trim();

  if (evaluationObj) {
    try {
      if (typeof evaluationObj.score === "number") {
        score = Math.min(Math.max(evaluationObj.score, 0), 1);
      }
      if (evaluationObj.label) label = evaluationObj.label;
      if (Array.isArray(evaluationObj.flaggedClaims)) {
        flaggedClaims = evaluationObj.flaggedClaims;
      }
    } catch (err) {
      console.warn("[EditorAgent] parsing evaluation object failed", err);
    }
    console.log("[EditorAgent] extracted evaluation metadata", {
      score,
      label,
      flaggedClaimsCount: flaggedClaims.length,
    });
  } else {
    // If no structured evaluation found, we still removed trailing human commentary above.
    console.log("[EditorAgent] no structured evaluation metadata found; stripped trailing commentary if present");
  }

  // 🔥 CLEAN FLAGS (Ensure image assets are not penalized by your internal patterns)
  flaggedClaims = flaggedClaims.filter(
    (c) =>
      c &&
      !/AI Newsletter/i.test(c) &&
      !/^https?:\/\//i.test(c.trim()) &&
      !/!\[.*\]\(.*\)/i.test(c) // Avoid false positive flags on markdown images
  );

  // 🔥 SMART SEND SIGNAL
  const shouldSend = score >= 0.85 && validDrafts.length >= 2;

  // 🔥 READ TIME CALCULATION
  const wordCount = newsletter.split(/\s+/).length;
  const readTime = Math.max(1, Math.round(wordCount / 170));

  // 🔥 SELF ANALYSIS
  let analysis = "";

  try {
    const analysisRes = await llm.invoke([
      {
        role: "user",
        content: `Analyze this newsletter briefly.

Give:
- Coverage (High / Medium / Low)
- Clarity (High / Medium / Low)
- Depth (High / Medium / Low)
- Any gap or weakness

Keep it under 60 words.

Newsletter:
${newsletter}`,
      },
    ]);

    analysis = (analysisRes.content as string).trim();
  } catch {
    console.warn("[EditorAgent] Analysis failed");
    analysis = "Coverage: Medium | Clarity: Medium | Depth: Medium";
  }

  console.log(
    `[EditorAgent] Score: ${score} | Label: ${label} | ReadTime: ${readTime} min | Send: ${shouldSend}`
  );

  return {
    newsletter,
    score,
    label,
    flaggedClaims,
    shouldSend,
    readTime,
    analysis,
  };
}