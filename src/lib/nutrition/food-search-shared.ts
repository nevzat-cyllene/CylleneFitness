import type { FoodMacros } from "@/lib/nutrition/foods-db";

export type FoodSearchHit = {
  id: string;
  label: string;
  per100g: FoodMacros;
  source: "local" | "usda" | "off";
  portions?: { small: number; medium: number; large: number };
};

export function macrosForHit(hit: FoodSearchHit, grams: number): FoodMacros {
  const f = Math.max(0, grams) / 100;
  return {
    calories: Math.round(hit.per100g.calories * f),
    protein: Math.round(hit.per100g.protein * f),
    carbs: Math.round(hit.per100g.carbs * f),
    fat: Math.round(hit.per100g.fat * f),
  };
}

export function labelForHit(hit: FoodSearchHit, grams: number): string {
  return `${hit.label} (${grams} g)`;
}
