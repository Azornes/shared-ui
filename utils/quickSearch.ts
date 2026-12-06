export interface QuickSearchItem<TTarget extends string = string> {
  /** Unique identifier for this searchable entry */
  id: string;
  /** Target tab, section, or route ID to activate on selection */
  targetId: TTarget;
  /** Primary display title */
  title: string;
  /** Optional secondary description line */
  description?: string;
  /** Optional fallback/multilingual keywords for forgiving matching */
  keywords?: readonly string[];
}

export interface QuickSearchMatch<TItem extends QuickSearchItem<string>> {
  item: TItem;
  score: number;
}

/**
 * Normalizes text for diacritic-insensitive, case-insensitive token search
 * (e.g. Polish "skróty" -> "skroty", "Tłumaczenie" -> "tlumaczenie", German "Übersetzung" -> "ubersetzung").
 * Explicitly folds Polish ł/Ł since Unicode NFD does not decompose them, and collapses internal whitespace.
 */
export function normalizeSearchText(input: string): string {
  return input
    .replace(/ł/g, 'l')
    .replace(/Ł/g, 'l')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Ranks searchable items against a space-separated query using multi-token AND
 * matching across title, targetId, keywords, and description.
 */
export function rankQuickSearchItems<
  TTarget extends string,
  TItem extends QuickSearchItem<TTarget>,
>(query: string, items: readonly TItem[]): QuickSearchMatch<TItem>[] {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [];

  const tokens = normalized.split(/\s+/).filter(Boolean);
  const matches: QuickSearchMatch<TItem>[] = [];

  for (const item of items) {
    const title = normalizeSearchText(item.title);
    const description = item.description ? normalizeSearchText(item.description) : '';
    const targetId = normalizeSearchText(item.targetId);
    const keywordsNorm = item.keywords ? item.keywords.map(normalizeSearchText) : [];

    let score = 0;
    let allTokensMatched = true;

    for (const token of tokens) {
      let tokenScore = 0;
      if (title === token) tokenScore = 100;
      else if (title.startsWith(token)) tokenScore = 70;
      else if (title.includes(token)) tokenScore = 50;
      else if (targetId.includes(token)) tokenScore = 45;
      else if (keywordsNorm.some((kw) => kw === token)) tokenScore = 40;
      else if (keywordsNorm.some((kw) => kw.includes(token))) tokenScore = 25;
      else if (description.includes(token)) tokenScore = 15;

      if (tokenScore === 0) {
        allTokensMatched = false;
        break;
      }
      score += tokenScore;
    }

    if (allTokensMatched && score > 0) {
      matches.push({ item, score });
    }
  }

  return matches.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id));
}
