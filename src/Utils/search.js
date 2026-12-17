/**
 * Scores how well an item matches a user search query across primary titles,
 * tags/categories, and body/description fields. Returns 0 if there is no match.
 */
export function scoreSearchMatch(rawQuery, primaryTexts = [], tagTexts = [], bodyTexts = []) {
  const q = String(rawQuery || '').trim().toLowerCase();
  if (!q) return 0;
  const tokens = q.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 0;

  const primary = primaryTexts.filter(Boolean).join(' ').toLowerCase();
  const tags = tagTexts.filter(Boolean).join(' ').toLowerCase();
  const body = bodyTexts.filter(Boolean).join(' ').toLowerCase();
  const combined = `${primary} ${tags} ${body}`;

  let score = 0;
  if (primary === q) score += 140;
  else if (primary.startsWith(q)) score += 90;
  else if (primary.includes(q)) score += 65;

  if (tags.includes(q)) score += 45;
  if (body.includes(q)) score += 20;

  let matchedTokens = 0;
  for (const tok of tokens) {
    let tokMatched = false;
    if (primary.includes(tok)) {
      score += 35;
      tokMatched = true;
    }
    if (tags.includes(tok)) {
      score += 24;
      tokMatched = true;
    }
    if (body.includes(tok)) {
      score += 10;
      tokMatched = true;
    }
    if (tokMatched) matchedTokens += 1;
  }

  if (matchedTokens === 0) return 0;
  if (tokens.length > 1) {
    score += Math.round((matchedTokens / tokens.length) * 40);
    if (matchedTokens < tokens.length && !combined.includes(q)) {
      score = Math.max(1, Math.round(score * 0.55));
    }
  }
  return score;
}
