export function getRetriever(vectorStore: any, topic: string) {

  const SOURCE_WEIGHTS: Record<string, number> = {
    arxiv: 0.95,
    huggingface: 0.9,
    mittechreview: 0.9,
    nytimes: 0.95,
    skynews: 0.85,
    techcrunch: 0.8,
    theverge: 0.8,
    oilprice: 0.85,
    energygov: 0.9,
    economictimes: 0.85,
    livemint: 0.85,
    inc42: 0.8,
    reuters: 0.95,
    unknown: 0.6,
  };

  return {
    invoke: async (query: string) => {

      console.log(`[Retriever:${topic}] Query => ${query}`);

      // 🔥 USE NORMAL SIMILARITY SEARCH
      const docs = await vectorStore.similaritySearch(
        query,
        30
      );

      console.log(
        `[Retriever:${topic}] Retrieved ${docs.length} raw vector results`
      );

      const now = Date.now();

      const processed = docs.map((doc: any) => {

        const text = doc.pageContent || "";

        if (text.length < 100) return null;

        if (
          /cookie|subscribe|advertisement|newsletter/i.test(text)
        ) {
          return null;
        }

        const sourceName =
          doc.metadata?.sourceName?.toLowerCase() || "unknown";

        const sourceWeight =
          SOURCE_WEIGHTS[sourceName] ||
          SOURCE_WEIGHTS["unknown"];

        const timestamp =
          doc.metadata?.timestamp || now;

        const ageHours =
          (now - timestamp) / (1000 * 60 * 60);

        let recencyBoost = 1;

        if (ageHours < 6) {
          recencyBoost = 1.15;
        } else if (ageHours < 24) {
          recencyBoost = 1.05;
        } else if (ageHours > 72) {
          recencyBoost = 0.85;
        }

        let topicBoost = 1;

        if (doc.metadata?.topic === topic) {
          topicBoost = 1.1;
        }

        // 🔥 SCORE WITHOUT VECTOR SCORE
        const finalScore =
          sourceWeight * 0.7 +
          recencyBoost * 0.2 +
          topicBoost * 0.1;

        return {
          doc,
          finalScore,
        };
      });

      const cleaned = processed.filter(Boolean);

      const sorted = cleaned.sort(
        (a: any, b: any) =>
          b.finalScore - a.finalScore
      );

      // Deduplicate
      const seen = new Set();

      const deduped = sorted.filter((item: any) => {

        const key =
          item.doc.metadata?.url ||
          item.doc.metadata?.title ||
          item.doc.pageContent.slice(0, 100);

        if (seen.has(key)) {
          return false;
        }

        seen.add(key);

        return true;
      });

      const finalResults = deduped
        .slice(0, 6)
        .map((item: any) => item.doc);

      console.log(
        `[Retriever:${topic}] Final selected docs: ${finalResults.length}`
      );

      return finalResults;
    },
  };
}