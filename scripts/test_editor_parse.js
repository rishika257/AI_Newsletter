const sample = `AI Newsletter – May 26, 2026

Headline: Major AI Breakthrough

Details: A new model achieved state-of-the-art results on benchmark X.

What this means: Faster progress in research.

EVAL: {"score":0.92,"label":"grounded","flaggedClaims":[]}
`;

const full = sample.trim();

let newsletter = full;
let score = 0.75;
let label = 'partial';
let flaggedClaims = [];

let evaluationObj = null;
let cleaned = full;

// Try to parse trailing JSON by searching for last '{'
for (let i = full.lastIndexOf('{'); i >= 0; i = full.lastIndexOf('{', i - 1)) {
  const candidate = full.slice(i).trim();
  try {
    const parsed = JSON.parse(candidate);
    evaluationObj = parsed;
      cleaned = full.slice(0, i).trim();
      // remove any trailing labels like 'EVAL:' that precede the JSON
      cleaned = cleaned.replace(/(?:EVAL(?:UATION)?|EVALUATION|ANALYSIS|EVAL):?\s*$/i, '').trim();
    break;
  } catch (e) {
    // continue
  }
}

if (!evaluationObj) {
  const evalRegex = /(EVAL(?:UATION)?|EVALUATION|ANALYSIS|EVAL):?\s*([\s\S]*)$/i;
  const m = full.match(evalRegex);
  if (m) {
    cleaned = full.slice(0, m.index).trim();
    // strip any trailing evaluation label tokens that might remain
    cleaned = cleaned.replace(/(?:EVAL(?:UATION)?|EVALUATION|ANALYSIS|EVAL):?\s*$/i, '').trim();
    
    const maybeJson = m[2].trim();
    try {
      evaluationObj = JSON.parse(maybeJson);
    } catch (e) {
      evaluationObj = null;
    }
  }
}

newsletter = cleaned.replace(/[\r\n]+$/g, '').trim();

if (evaluationObj) {
  try {
    if (typeof evaluationObj.score === 'number') {
      score = Math.max(0, Math.min(1, Number(evaluationObj.score)));
    }
    if (evaluationObj.label) label = evaluationObj.label;
    if (Array.isArray(evaluationObj.flaggedClaims)) flaggedClaims = evaluationObj.flaggedClaims;
  } catch (e) {
    console.warn('parse eval failed', e);
  }
  console.log('EXTRACTED METADATA:', { score, label, flaggedClaimsCount: flaggedClaims.length });
} else {
  console.log('No structured evaluation found; trailing commentary stripped if present');
}

console.log('\n--- CLEANED NEWSLETTER ---\n');
console.log(newsletter);
