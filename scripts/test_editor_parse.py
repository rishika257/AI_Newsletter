import json
import re

# Sample LLM output: newsletter content followed by evaluation JSON
sample = """
AI Newsletter – May 26, 2026

Headline: Major AI Breakthrough

Details: A new model achieved state-of-the-art results on benchmark X.

What this means: Faster progress in research.

EVAL: {"score":0.92,"label":"grounded","flaggedClaims":[]}
"""

full = sample.strip()

# Extraction logic similar to editorAgent
newsletter = full
score = 0.75
label = "partial"
flaggedClaims = []

evaluationObj = None
cleaned = full

# Try to parse trailing JSON by searching for last '{'
for i in range(len(full)-1, -1, -1):
    if full[i] == '{':
        candidate = full[i:].strip()
        try:
            parsed = json.loads(candidate)
            evaluationObj = parsed
            cleaned = full[:i].strip()
            break
        except Exception:
            continue

if not evaluationObj:
    m = re.search(r"(EVAL(?:UATION)?|EVALUATION|ANALYSIS|EVAL):?\s*([\s\S]*)$", full, re.IGNORECASE)
    if m:
        cleaned = full[:m.start()].strip()
        maybeJson = m.group(2).strip()
        try:
            evaluationObj = json.loads(maybeJson)
        except Exception:
            evaluationObj = None

newsletter = re.sub(r"[\r\n]+$", "", cleaned).strip()

if evaluationObj:
    try:
        if isinstance(evaluationObj.get('score'), (int, float)):
            score = max(0, min(1, float(evaluationObj['score'])))
        if evaluationObj.get('label'):
            label = evaluationObj['label']
        if isinstance(evaluationObj.get('flaggedClaims'), list):
            flaggedClaims = evaluationObj['flaggedClaims']
    except Exception as e:
        print('parse eval failed', e)
    print('EXTRACTED METADATA:', {'score':score,'label':label,'flaggedClaimsCount':len(flaggedClaims)})
else:
    print('No structured evaluation found; trailing commentary stripped if present')

print('\n--- CLEANED NEWSLETTER ---\n')
print(newsletter)
