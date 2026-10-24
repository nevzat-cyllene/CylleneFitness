import { englishSearchTerms } from "@/lib/nutrition/tr-en-food-map";
import { searchFoods, type FoodMacros } from "@/lib/nutrition/foods-db";
import type { FoodSearchHit } from "@/lib/nutrition/food-search-shared";

export type { FoodSearchHit } from "@/lib/nutrition/food-search-shared";

type CacheEntry = { at: number; items: FoodSearchHit[] };
const cache = new Map<string, CacheEntry>();
const CACHE_MS = 60_000;

function nutrientNumber(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function roundMacros(m: FoodMacros): FoodMacros {
  return {
    calories: Math.round(m.calories),
    protein: Math.round(m.protein),
    carbs: Math.round(m.carbs),
    fat: Math.round(m.fat),
  };
}

function hasUsableMacros(m: FoodMacros): boolean {
  return m.calories > 0 || m.protein > 0 || m.carbs > 0 || m.fat > 0;
}

function localHits(query: string, locale: "tr" | "en"): FoodSearchHit[] {
  return searchFoods(query, locale).map((food) => ({
    id: `local:${food.id}`,
    label: locale === "tr" ? food.name_tr : food.name_en,
    per100g: food.per100g,
    source: "local" as const,
    portions: food.portions,
  }));
}

async function searchUsda(query: string): Promise<FoodSearchHit[]> {
  const key = process.env.USDA_FDC_API_KEY?.trim();
  if (!key) return [];

  const terms = englishSearchTerms(query);
  const searchQuery = terms.find((t) => /^[a-z0-9\s\-']+$/i.test(t)) ?? terms[0] ?? query;

  try {
    const url = new URL("https://api.nal.usda.gov/fdc/v1/foods/search");
    url.searchParams.set("api_key", key);

    const res = await fetch(url.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        query: searchQuery,
        pageSize: 15,
        dataType: ["SR Legacy", "Foundation", "Survey (FNDDS)"],
      }),
      next: { revalidate: 0 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      foods?: Array<{
        fdcId: number;
        description?: string;
        foodNutrients?: Array<{ nutrientId?: number; nutrientNumber?: string; value?: number; nutrientName?: string }>;
      }>;
    };

    const items: FoodSearchHit[] = [];
    for (const food of data.foods ?? []) {
      const nutrients = food.foodNutrients ?? [];
      const byId = (id: number) =>
        nutrientNumber(nutrients.find((n) => n.nutrientId === id)?.value);
      const byName = (names: string[]) =>
        nutrientNumber(
          nutrients.find((n) =>
            names.some((name) => (n.nutrientName ?? "").toLowerCase().includes(name)),
          )?.value,
        );

      // Energy (kcal) 1008, Protein 1003, Carb 1005, Fat 1004
      const calories =
        byId(1008) ?? byName(["energy"]) ?? 0;
      const protein = byId(1003) ?? byName(["protein"]) ?? 0;
      const carbs = byId(1005) ?? byName(["carbohydrate"]) ?? 0;
      const fat = byId(1004) ?? byName(["total lipid", "fat"]) ?? 0;
      const per100g = roundMacros({ calories, protein, carbs, fat });
      if (!hasUsableMacros(per100g) || !food.description) continue;
      items.push({
        id: `usda:${food.fdcId}`,
        label: food.description,
        per100g,
        source: "usda",
        portions: { small: 80, medium: 120, large: 180 },
      });
      if (items.length >= 12) break;
    }
    return items;
  } catch {
    return [];
  }
}

async function searchOpenFoodFacts(query: string): Promise<FoodSearchHit[]> {
  try {
    const url = new URL("https://world.openfoodfacts.org/cgi/search.pl");
    url.searchParams.set("search_terms", query);
    url.searchParams.set("search_simple", "1");
    url.searchParams.set("action", "process");
    url.searchParams.set("json", "1");
    url.searchParams.set("page_size", "20");
    url.searchParams.set(
      "fields",
      "code,product_name,product_name_tr,product_name_en,generic_name,nutriments",
    );

    const res = await fetch(url.toString(), {
      headers: {
        "User-Agent": "CylleneFitness/1.0 (https://github.com/nevzat-cyllene/CylleneFitness)",
      },
      next: { revalidate: 0 },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      products?: Array<{
        code?: string;
        product_name?: string;
        product_name_tr?: string;
        product_name_en?: string;
        generic_name?: string;
        nutriments?: Record<string, number | undefined>;
      }>;
    };

    const items: FoodSearchHit[] = [];
    for (const product of data.products ?? []) {
      const n = product.nutriments ?? {};
      const calories =
        nutrientNumber(n["energy-kcal_100g"]) ??
        (nutrientNumber(n["energy-kj_100g"]) != null
          ? Math.round((nutrientNumber(n["energy-kj_100g"]) as number) / 4.184)
          : null) ??
        0;
      const protein = nutrientNumber(n.proteins_100g) ?? 0;
      const carbs = nutrientNumber(n.carbohydrates_100g) ?? 0;
      const fat = nutrientNumber(n.fat_100g) ?? 0;
      const per100g = roundMacros({ calories, protein, carbs, fat });
      const label =
        product.product_name_tr ||
        product.product_name ||
        product.product_name_en ||
        product.generic_name;
      if (!label || !hasUsableMacros(per100g) || !product.code) continue;
      items.push({
        id: `off:${product.code}`,
        label,
        per100g,
        source: "off",
        portions: { small: 50, medium: 100, large: 150 },
      });
      if (items.length >= 12) break;
    }
    return items;
  } catch {
    return [];
  }
}

function mergeHits(...groups: FoodSearchHit[][]): FoodSearchHit[] {
  const seen = new Set<string>();
  const out: FoodSearchHit[] = [];
  for (const group of groups) {
    for (const item of group) {
      const key = item.label.toLowerCase().replace(/\s+/g, " ");
      if (seen.has(key) || seen.has(item.id)) continue;
      seen.add(key);
      seen.add(item.id);
      out.push(item);
      if (out.length >= 24) return out;
    }
  }
  return out;
}

export async function searchFoodCatalog(
  query: string,
  locale: "tr" | "en" = "tr",
): Promise<FoodSearchHit[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const cacheKey = `${locale}:${q.toLowerCase()}`;
  const hit = cache.get(cacheKey);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.items;

  const [usda, off] = await Promise.all([
    searchUsda(q),
    searchOpenFoodFacts(q),
  ]);

  // Also try English synonym against OFF when query is Turkish-only
  const enTerms = englishSearchTerms(q).filter((t) => t.toLowerCase() !== q.toLowerCase());
  let offExtra: FoodSearchHit[] = [];
  if (enTerms[0] && off.length < 5) {
    offExtra = await searchOpenFoodFacts(enTerms[0]);
  }

  const items = mergeHits(localHits(q, locale), usda, off, offExtra);
  cache.set(cacheKey, { at: Date.now(), items });
  return items;
}
