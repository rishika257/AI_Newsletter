// researchAgent.ts

import { getVectorStore } from "../vectorstore";
import { getRetriever } from "../retriever";
import { NewsletterState } from "./types";

const TOPIC_QUERIES: Record<string, string> = {
  ai_research:
    "AI foundation models LLM benchmark multimodal research",

  energy:
    "oil gas renewable electricity grid energy policy",

  geopolitics:
    "US China Russia sanctions war trade NATO geopolitics",

  india_ai:
    "India AI startups government semiconductor policy",

  india_impact_synthesis:
    "India economy AI energy geopolitics impact",
};

// Expand available topic queries to cover additional personalized topics
Object.assign(TOPIC_QUERIES, {
  ai_industry: "AI industry funding startups enterprise applications M&A",
  cybersecurity: "cybersecurity breaches vulnerabilities nation-state ransomware",
  semiconductors: "chips semiconductors fabs foundries supply chain nodes",
  enterprise_software: "SaaS enterprise software cloud platforms productivity tooling",
  developer_tools: "developer tools IDEs SDKs CLIs observability dev experience",
  tech_jobs: "hiring layoffs talent recruitment tech jobs startups",
  open_source_ai: "open source AI models libraries governance community",
  robotics: "robotics automation industrial robots drones autonomy",
});

function isValidDoc(doc: any): boolean {
  if (!doc?.pageContent) return false;

  const text = doc.pageContent.trim();

  if (text.length < 120) return false;
  if (/^\s*$/.test(text)) return false;

  if (
    /cookie|subscribe|advertisement|sign up|newsletter/i.test(text)
  ) {
    return false;
  }

  return true;
}

function dedupeDocs(docs: any[]) {
  const seen = new Set();

  return docs.filter((doc) => {
    const key =
      doc.metadata?.url ||
      doc.metadata?.title ||
      doc.pageContent.slice(0, 80);

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}

export async function researchAgent(
  state: NewsletterState
): Promise<Partial<NewsletterState>> {
  console.log(`[ResearchAgent:${state.topic}] Starting retrieval...`);

  try {
    const vectorStore = await getVectorStore();

    const retriever = getRetriever(vectorStore, state.topic);

    const query = TOPIC_QUERIES[state.topic];

    if (!query) {
      throw new Error(
        `[ResearchAgent] No query defined for topic: ${state.topic}`
      );
    }

    const rawDocs = await retriever.invoke(query);

    console.log(
      `[ResearchAgent:${state.topic}] Raw docs: ${rawDocs.length}`
    );

    let docs = rawDocs.filter(isValidDoc);

    docs = dedupeDocs(docs);

    console.log(
      `[ResearchAgent:${state.topic}] Valid docs after filtering: ${docs.length}`
    );

    // Progressive relaxation
    if (docs.length < 3) {
      console.warn(
        `[ResearchAgent:${state.topic}] Low docs detected — relaxing filters`
      );

      docs = rawDocs.slice(0, 8);
    }

    if (docs.length === 0) {
      console.warn(
        `[ResearchAgent:${state.topic}] No usable documents found`
      );

      return {
        docs: [],
      };
    }

    const limitedDocs = docs.slice(0, 10);

    console.log(
      `[ResearchAgent:${state.topic}] Final docs selected: ${limitedDocs.length}`
    );

    return {
      docs: limitedDocs,
    };

  } catch (err: any) {
    console.error(
      `[ResearchAgent:${state.topic}] Failed:`,
      err.message
    );

    return {
      docs: [],
    };
  }
}