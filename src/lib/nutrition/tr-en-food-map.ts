/**
 * Turkish query → English terms for USDA / English catalogs.
 * Longest-key wins when multiple match.
 */
const PAIRS: [string, string][] = [
  ["inci kefali", "mullet"],
  ["alabalık", "trout"],
  ["gökkuşağı alabalığı", "rainbow trout"],
  ["levrek", "sea bass"],
  ["çupra", "sea bream"],
  ["çipura", "sea bream"],
  ["somon", "salmon"],
  ["ton balığı", "tuna"],
  ["hamsi", "anchovy"],
  ["istavrit", "mackerel"],
  ["uskumru", "mackerel"],
  ["palamut", "bonito"],
  ["lüfer", "bluefish"],
  ["mezgit", "whiting"],
  ["karides", "shrimp"],
  ["midye", "mussel"],
  ["kalamar", "squid"],
  ["tavuk göğsü", "chicken breast"],
  ["tavuk", "chicken"],
  ["hindi", "turkey"],
  ["kıyma", "ground beef"],
  ["dana", "beef"],
  ["kuzu", "lamb"],
  ["yumurta", "egg"],
  ["pirinç", "rice"],
  ["makarna", "pasta"],
  ["yoğurt", "yogurt"],
  ["süt", "milk"],
  ["peynir", "cheese"],
  ["ekmek", "bread"],
  ["zeytinyağı", "olive oil"],
  ["fındık", "hazelnut"],
  ["badem", "almond"],
  ["ceviz", "walnut"],
  ["muz", "banana"],
  ["elma", "apple"],
  ["domates", "tomato"],
  ["salatalık", "cucumber"],
  ["patates", "potato"],
  ["mercimek", "lentil"],
  ["nohut", "chickpea"],
  ["fasulye", "beans"],
];

export function englishSearchTerms(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = new Set<string>([q]);
  const sorted = [...PAIRS].sort((a, b) => b[0].length - a[0].length);
  for (const [tr, en] of sorted) {
    if (q.includes(tr) || tr.includes(q)) {
      terms.add(en);
      break;
    }
  }
  return [...terms];
}
