// import { researchAgent } from "./researchAgent";
// import { writerAgent } from "./writerAgent";
// import { editorAgent } from "./editorAgent";
// import { NewsletterState } from "./types";

// const TOPICS = [
//   "ai_research",
//   "energy",
//   "geopolitics",
//   "india_ai",
//   "india_impact_synthesis",
// ]; 
// const processed = new Set()

// export async function runMultiAgentNewsletter(): Promise<{
//   newsletter: string;
//   evaluation: {
//     score: number;
//     label: string;
//     flaggedClaims: string[];
//   };
// }> {
//   console.log("[Orchestrator] Starting multi-agent pipeline...");

//   const agentResults = await Promise.all(
//     TOPICS.map(async (topic) => {  
//         if (processed.has(topic)) return null;
//     processed.add(topic);
//       let state: NewsletterState = {
//         topic,
//         docs: [],
//         draft: "",
//         hallucinationScore: 0,
//         approved: false,
//       };

//       state = { ...state, ...(await researchAgent(state)) };
//       state = { ...state, ...(await writerAgent(state)) };

//       console.log(`[Orchestrator] Topic "${topic}" completed`);
//       return state;
//     })
//   );

//   const validResults = agentResults.filter((r): r is NewsletterState => r !== null);
//   const drafts = validResults.map(r => r.draft).filter(Boolean) as string[];
//   const allDocs = validResults.flatMap(r => r.docs);

//   const result = await editorAgent(drafts, allDocs);

//   console.log(`[Orchestrator] Grounded score: ${result.score}`);

//   return {
//     newsletter: result.newsletter,
//     evaluation: {
//       score: result.score,
//       label: result.label,
//       flaggedClaims: result.flaggedClaims,
//     },
//   };
// }  


// import { researchAgent } from "./researchAgent";
// import { writerAgent } from "./writerAgent";
// import { editorAgent } from "./editorAgent";
// import { NewsletterState } from "./types";

// const TOPICS = [
//   "ai_research",
//   "energy",
//   "geopolitics",
//   "india_ai",
//   "india_impact_synthesis",
// ];

// const processed = new Set<string>();

// export async function runMultiAgentNewsletter(): Promise<{
//   newsletter: string;
//   evaluation: {
//     score: number;
//     label: string;
//     flaggedClaims: string[];
//   };
// }> {
//   console.log("[Orchestrator] Starting multi-agent pipeline...");

//   const agentResults = await Promise.all(
//     TOPICS.map(async (topic) => {
//       if (processed.has(topic)) return null;
//       processed.add(topic);

//       let state: NewsletterState = {
//         topic,
//         docs: [],
//         draft: "",
//         hallucinationScore: 0,
//         approved: false,
//       };

//       state = { ...state, ...(await researchAgent(state)) };
//       state = { ...state, ...(await writerAgent(state)) };

//       console.log(`[Orchestrator] Topic "${topic}" completed`);
//       return state;
//     })
//   );

//   const validResults = agentResults.filter(
//     (r): r is NewsletterState => r !== null
//   );

//   const drafts = validResults.map((r) => r.draft).filter(Boolean) as string[];

//   // 🔥 QUALITY FILTER (ADDED HERE)
//   const highQualityDrafts = drafts.filter((d) => {
//     return (
//       d.length > 120 &&
//       !/could|might|may|generally|often|typically/i.test(d) &&
//       d.split(".").length >= 2
//     );
//   });

//   console.log(
//     `[Orchestrator] Filtered ${highQualityDrafts.length} high-quality drafts from ${drafts.length}`
//   );

//   const allDocs = validResults.flatMap((r) => r.docs);

//   const result = await editorAgent(highQualityDrafts, allDocs);

//   console.log(`[Orchestrator] Grounded score: ${result.score}`);

//   return {
//     newsletter: result.newsletter,
//     evaluation: {
//       score: result.score,
//       label: result.label,
//       flaggedClaims: result.flaggedClaims,
//     },
//   };
// }  



// import { researchAgent } from "./researchAgent";
// import { writerAgent } from "./writerAgent";
// import { editorAgent } from "./editorAgent";
// import { NewsletterState } from "./types";

// const TOPICS = [
//   "ai_research",
//   "energy",
//   "geopolitics",
//   "india_ai",
//   "india_impact_synthesis",
// ];

// export async function runMultiAgentNewsletter(forceRefresh = false): Promise<{
//   newsletter: string;
//   evaluation: {
//     score: number;
//     label: string;
//     flaggedClaims: string[];
//     confidence: number; // 🔥 added
//   };
// }> {
//   console.log("[Orchestrator] Starting multi-agent pipeline...");

//   // ✅ FIX: scoped per request
//   const processed = new Set<string>();

//   const agentResults = await Promise.all(
//     TOPICS.map(async (topic) => {
//       if (processed.has(topic)) return null;
//       processed.add(topic);

//       let state: NewsletterState = {
//         topic,
//         docs: [],
//         draft: "",
//         hallucinationScore: 0,
//         approved: false,
//       };

//       state = { ...state, ...(await researchAgent(state)) };
//       state = { ...state, ...(await writerAgent(state)) };

//       console.log(`[Orchestrator] Topic "${topic}" completed`);
//       return state;
//     })
//   );

//   const validResults = agentResults.filter(
//     (r): r is NewsletterState => r !== null
//   );

//   const drafts = validResults.map((r) => r.draft).filter(Boolean) as string[];

//   // ✅ BALANCED FILTER (not too aggressive)
//   const highQualityDrafts = drafts.filter((d) => {
//     return (
//       d.length > 100 &&
//       d.split(".").length >= 2 &&
//       !/no information|there is no|context does not/i.test(d)
//     );
//   });

//   // ✅ FALLBACK (critical for stability)
//   const finalDrafts =
//     highQualityDrafts.length > 0 ? highQualityDrafts : drafts;

//   console.log(
//     `[Orchestrator] Using ${finalDrafts.length} drafts (filtered from ${drafts.length})`
//   );

//   const allDocs = validResults.flatMap((r) => r.docs);

//   const result = await editorAgent(finalDrafts, allDocs);

//   // 🔥 CONFIDENCE CALCULATION (NEW)
//   const topicCoverage = finalDrafts.length / TOPICS.length; // how many topics survived
//   const avgDraftLength =
//     finalDrafts.reduce((sum, d) => sum + d.length, 0) /
//     (finalDrafts.length || 1);

//   let confidence = result.score;

//   // Boost if good coverage
//   if (topicCoverage >= 0.8) confidence += 0.03;
//   else if (topicCoverage < 0.5) confidence -= 0.05;

//   // Boost if rich content
//   if (avgDraftLength > 400) confidence += 0.02;
//   else if (avgDraftLength < 200) confidence -= 0.03;

//   // Clamp between 0 and 1
//   confidence = Math.max(0, Math.min(1, confidence));

//   console.log(
//     `[Orchestrator] Score: ${result.score} | Confidence: ${confidence.toFixed(
//       2
//     )} | Coverage: ${(topicCoverage * 100).toFixed(0)}%`
//   );

//   return {
//     newsletter: result.newsletter,
//     evaluation: {
//       score: result.score,
//       label: result.label,
//       flaggedClaims: result.flaggedClaims,
//       confidence: Number(confidence.toFixed(2)),
//     },
//   };
// } 



import { researchAgent } from "./researchAgent";
import { writerAgent } from "./writerAgent";
import { editorAgent } from "./editorAgent";
import { imageAgent } from "./imageAgent";
import { NewsletterState, ImageResult } from "./types";

const TOPICS = [
  "ai_research",
  "ai_industry",
  "cybersecurity",
  "energy",
  "geopolitics",
  "india_ai",
  "semiconductors",
  "enterprise_software",
  "developer_tools",
  "tech_jobs",
  "open_source_ai",
  "robotics",
  "india_impact_synthesis",
];

// Simple in-memory cache keyed by selected topics during a single send run
const resultCache = new Map<string, any>();

// 🔥 TREND DETECTION (NEW)
function detectTrends(drafts: string[]): string[] {
  const trends: string[] = [];

  const combined = drafts.join(" ").toLowerCase();

  const checks = [
    {
      keywords: ["nuclear", "ai"],
      label:
        "AI infrastructure is becoming tightly coupled with energy systems",
    },
    {
      keywords: ["china", "energy"],
      label: "China is expanding influence in regional energy markets",
    },
    {
      keywords: ["talent", "ai"],
      label: "AI talent shortage is becoming a key bottleneck globally",
    },
    {
      keywords: ["benchmark", "ai"],
      label: "AI evaluation benchmarks are rapidly evolving",
    },
  ];

  for (const check of checks) {
    const matchCount = check.keywords.filter((k) =>
      combined.includes(k)
    ).length;

    if (matchCount >= 2) {
      trends.push(check.label);
    }
  }

  return trends.slice(0, 3);
}

export async function runMultiAgentNewsletter(
  selectedTopics?: string[] | null,
  forceRefresh = false
): Promise<{
  newsletter: string;
  evaluation: {
    score: number;
    label: string;
    flaggedClaims: string[];
    confidence: number;
    shouldSend: boolean; // 🔥 NEW
  };
}> {
  console.log("[Orchestrator] Starting multi-agent pipeline...");

  const processed = new Set<string>();

  // Determine which topics to run for this invocation
  const topicsToRun = Array.isArray(selectedTopics) && selectedTopics.length > 0
    ? selectedTopics.filter((t) => TOPICS.includes(t))
    : TOPICS.slice();

  const cacheKey = `${topicsToRun.sort().join(",")}|${String(forceRefresh)}`;
  if (!forceRefresh && resultCache.has(cacheKey)) {
    console.log("[Orchestrator] Returning cached result for topics:", topicsToRun);
    return resultCache.get(cacheKey);
  }

  const usedImageUrls = new Set<string>();
  const normalizeUrl = (u?: string | null) => {
    if (!u) return null;
    try {
      const idx = u.indexOf("?");
      return idx === -1 ? u : u.slice(0, idx);
    } catch {
      return u;
    }
  };

  const agentResults = await Promise.all(
    topicsToRun.map(async (topic) => {
      if (processed.has(topic)) return null;
      processed.add(topic);

      let state: NewsletterState = {
        topic,
        docs: [],
        draft: "",
        hallucinationScore: 0,
        approved: false,
      };

      state = { ...state, ...(await researchAgent(state)) };
      state = { ...state, ...(await writerAgent(state)) };

      // Build a compact title + summary for image searching.
      const title = topic.replace(/_/g, " ");
      const summary = (state.draft || "").split("\n")[0]?.slice(0, 300) || "";

      try {
        const img = await imageAgent(title, summary, usedImageUrls);
        state.image = img;
        if (img.imageUrl) {
          const norm = normalizeUrl(img.imageUrl) || img.imageUrl;
          usedImageUrls.add(norm);
          console.log(`[Orchestrator] topic="${topic}" image="${img.imageUrl}" normalized="${norm}"`);
        } else {
          console.log(`[Orchestrator] topic="${topic}" image=none`);
        }
      } catch (err) {
        console.warn("[Orchestrator] imageAgent failed", err);
        state.image = null;
      }

      console.log(`[Orchestrator] Topic "${topic}" completed`);
      return state;
    })
  );

  const validResults = agentResults.filter(
    (r): r is NewsletterState => r !== null
  );

  const drafts = validResults.map((r) => r.draft).filter(Boolean) as string[];

  // 🔥 IMPROVED FILTER (less aggressive)
  const highQualityDrafts = drafts.filter((d) => {
    return (
      d.length > 80 &&
      d.split(".").length >= 2 &&
      !/no information|there is no|context does not/i.test(d)
    );
  });

  // 🔥 FALLBACK
  const finalDrafts =
    highQualityDrafts.length > 0 ? highQualityDrafts : drafts;

  console.log(
    `[Orchestrator] Using ${finalDrafts.length} drafts (filtered from ${drafts.length})`
  );

  // Combine retrieved docs with image metadata docs so editorAgent can pick up images.
  const retrievedDocs = validResults.flatMap((r) => r.docs);

  const imageDocs = validResults
    .map((r) => r.image)
    .filter((img): img is ImageResult => !!img && !!img.imageUrl)
    .map((img) => ({
      metadata: {
        image: img.imageUrl,
        thumbnail: img.thumbnailUrl,
        photographer: img.photographer,
        photographerUrl: img.photographerUrl,
        source: img.source,
      },
      pageContent: "",
    }));

  const allDocs = [...retrievedDocs, ...imageDocs];

  // 🔥 TREND DETECTION
  const trends = detectTrends(finalDrafts);

  console.log(
    `[Orchestrator] Trends detected: ${
      trends.length ? trends.join(" | ") : "None"
    }`
  );

  // 🔥 PASS TRENDS TO EDITOR
  const result = await editorAgent(finalDrafts, allDocs);

  // 🔥 CONFIDENCE CALCULATION
  const topicCoverage = finalDrafts.length / (topicsToRun.length || TOPICS.length);

  const avgDraftLength =
    finalDrafts.reduce((sum, d) => sum + d.length, 0) /
    (finalDrafts.length || 1);

  let confidence = result.score;

  if (topicCoverage >= 0.8) confidence += 0.03;
  else if (topicCoverage < 0.5) confidence -= 0.05;

  if (avgDraftLength > 400) confidence += 0.02;
  else if (avgDraftLength < 200) confidence -= 0.03;

  confidence = Math.max(0, Math.min(1, confidence));

  console.log(
    `[Orchestrator] Score: ${result.score} | Confidence: ${confidence.toFixed(
      2
    )} | Coverage: ${(topicCoverage * 100).toFixed(0)}%`
  );

  const output = {
    newsletter: result.newsletter,
    evaluation: {
      score: result.score,
      label: result.label,
      flaggedClaims: result.flaggedClaims,
      confidence: Number(confidence.toFixed(2)),
      shouldSend: result.shouldSend, 
    },
  };

  // Cache for this process lifetime (helps when sending to many users with same prefs)
  try {
    resultCache.set(cacheKey, output);
  } catch {}

  return output;
}