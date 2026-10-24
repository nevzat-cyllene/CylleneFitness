import { NextResponse } from "next/server";
import { searchFoodCatalog } from "@/lib/nutrition/food-search";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const q = String(searchParams.get("q") ?? "").trim();
  const locale = searchParams.get("locale") === "en" ? "en" : "tr";

  if (q.length < 2) {
    return NextResponse.json({ items: [] });
  }

  try {
    const items = await searchFoodCatalog(q, locale);
    return NextResponse.json({ items });
  } catch (error) {
    console.error("food search", error);
    return NextResponse.json({ items: [], error: "search_failed" }, { status: 500 });
  }
}
