/**
 * Curated common foods — macros per 100 g.
 * Nutrient values aligned with USDA FoodData Central / SR Legacy
 * (generic forms). Estimates for home cooking; not lab assays.
 * https://fdc.nal.usda.gov/
 */

export type FoodMacros = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type FoodItem = {
  id: string;
  name_tr: string;
  name_en: string;
  /** Extra search terms (TR/EN), lowercase-friendly */
  aliases?: string[];
  /** Grams for S / M / L presets */
  portions: { small: number; medium: number; large: number };
  per100g: FoodMacros;
};

export const FOODS_DB: FoodItem[] = [
  { id: "oats", name_tr: "Yulaf ezmesi (kuru)", name_en: "Oats (dry)", portions: { small: 30, medium: 50, large: 80 }, per100g: { calories: 389, protein: 17, carbs: 66, fat: 7 } },
  { id: "egg", name_tr: "Yumurta (bütün)", name_en: "Egg (whole)", portions: { small: 50, medium: 60, large: 70 }, per100g: { calories: 143, protein: 13, carbs: 1, fat: 10 } },
  { id: "egg-white", name_tr: "Yumurta akı", name_en: "Egg white", portions: { small: 30, medium: 66, large: 100 }, per100g: { calories: 52, protein: 11, carbs: 1, fat: 0 } },
  { id: "chicken-breast", name_tr: "Tavuk göğsü (pişmiş)", name_en: "Chicken breast (cooked)", aliases: ["tavuk", "göğüs", "gogus", "chicken"], portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 165, protein: 31, carbs: 0, fat: 4 } },
  { id: "turkey", name_tr: "Hindi (pişmiş)", name_en: "Turkey (cooked)", portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 135, protein: 30, carbs: 0, fat: 1 } },
  { id: "salmon", name_tr: "Somon (pişmiş)", name_en: "Salmon (cooked)", portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 206, protein: 22, carbs: 0, fat: 13 } },
  { id: "tuna", name_tr: "Ton balığı (suda)", name_en: "Tuna (canned in water)", portions: { small: 60, medium: 100, large: 150 }, per100g: { calories: 86, protein: 19, carbs: 0, fat: 1 } },
  { id: "beef-lean", name_tr: "Dana eti (yağsız, pişmiş)", name_en: "Beef lean (cooked)", portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 250, protein: 26, carbs: 0, fat: 15 } },
  { id: "mince-beef", name_tr: "Kıyma (yağsız, pişmiş)", name_en: "Ground beef lean (cooked)", portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 230, protein: 26, carbs: 0, fat: 14 } },
  { id: "rice-white", name_tr: "Pirinç (pişmiş)", name_en: "White rice (cooked)", portions: { small: 100, medium: 150, large: 250 }, per100g: { calories: 130, protein: 3, carbs: 28, fat: 0 } },
  { id: "rice-brown", name_tr: "Esmer pirinç (pişmiş)", name_en: "Brown rice (cooked)", portions: { small: 100, medium: 150, large: 250 }, per100g: { calories: 123, protein: 3, carbs: 26, fat: 1 } },
  { id: "pasta", name_tr: "Makarna (pişmiş)", name_en: "Pasta (cooked)", portions: { small: 100, medium: 150, large: 250 }, per100g: { calories: 158, protein: 6, carbs: 31, fat: 1 } },
  { id: "potato", name_tr: "Patates (haşlanmış)", name_en: "Potato (boiled)", portions: { small: 100, medium: 175, large: 250 }, per100g: { calories: 87, protein: 2, carbs: 20, fat: 0 } },
  { id: "sweet-potato", name_tr: "Tatlı patates (pişmiş)", name_en: "Sweet potato (cooked)", portions: { small: 100, medium: 150, large: 220 }, per100g: { calories: 90, protein: 2, carbs: 21, fat: 0 } },
  { id: "bread-ww", name_tr: "Tam buğday ekmek", name_en: "Whole wheat bread", portions: { small: 30, medium: 60, large: 90 }, per100g: { calories: 247, protein: 13, carbs: 41, fat: 3 } },
  { id: "bread-white", name_tr: "Beyaz ekmek", name_en: "White bread", portions: { small: 30, medium: 60, large: 90 }, per100g: { calories: 265, protein: 9, carbs: 49, fat: 3 } },
  { id: "carrot", name_tr: "Havuç (çiğ)", name_en: "Carrot (raw)", portions: { small: 40, medium: 80, large: 120 }, per100g: { calories: 41, protein: 1, carbs: 10, fat: 0 } },
  { id: "cucumber", name_tr: "Salatalık", name_en: "Cucumber", portions: { small: 50, medium: 100, large: 200 }, per100g: { calories: 15, protein: 1, carbs: 4, fat: 0 } },
  { id: "tomato", name_tr: "Domates", name_en: "Tomato", portions: { small: 80, medium: 120, large: 200 }, per100g: { calories: 18, protein: 1, carbs: 4, fat: 0 } },
  { id: "broccoli", name_tr: "Brokoli (pişmiş)", name_en: "Broccoli (cooked)", portions: { small: 80, medium: 150, large: 220 }, per100g: { calories: 35, protein: 2, carbs: 7, fat: 0 } },
  { id: "spinach", name_tr: "Ispanak (çiğ)", name_en: "Spinach (raw)", portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 23, protein: 3, carbs: 4, fat: 0 } },
  { id: "lettuce", name_tr: "Marul", name_en: "Lettuce", portions: { small: 40, medium: 80, large: 120 }, per100g: { calories: 15, protein: 1, carbs: 3, fat: 0 } },
  { id: "onion", name_tr: "Soğan", name_en: "Onion", portions: { small: 40, medium: 80, large: 120 }, per100g: { calories: 40, protein: 1, carbs: 9, fat: 0 } },
  { id: "apple", name_tr: "Elma", name_en: "Apple", portions: { small: 100, medium: 180, large: 250 }, per100g: { calories: 52, protein: 0, carbs: 14, fat: 0 } },
  { id: "banana", name_tr: "Muz", name_en: "Banana", portions: { small: 80, medium: 120, large: 160 }, per100g: { calories: 89, protein: 1, carbs: 23, fat: 0 } },
  { id: "orange", name_tr: "Portakal", name_en: "Orange", portions: { small: 100, medium: 150, large: 200 }, per100g: { calories: 47, protein: 1, carbs: 12, fat: 0 } },
  { id: "strawberry", name_tr: "Çilek", name_en: "Strawberry", portions: { small: 80, medium: 150, large: 250 }, per100g: { calories: 32, protein: 1, carbs: 8, fat: 0 } },
  { id: "blueberry", name_tr: "Yaban mersini", name_en: "Blueberry", portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 57, protein: 1, carbs: 14, fat: 0 } },
  { id: "avocado", name_tr: "Avokado", name_en: "Avocado", portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 160, protein: 2, carbs: 9, fat: 15 } },
  { id: "yogurt-greek", name_tr: "Yoğurt (süzme/Greek)", name_en: "Greek yogurt (plain)", portions: { small: 100, medium: 170, large: 250 }, per100g: { calories: 97, protein: 9, carbs: 4, fat: 5 } },
  { id: "yogurt-plain", name_tr: "Yoğurt (sade)", name_en: "Yogurt (plain)", portions: { small: 100, medium: 170, large: 250 }, per100g: { calories: 61, protein: 3, carbs: 5, fat: 3 } },
  { id: "milk-semi", name_tr: "Süt (%1.5)", name_en: "Milk (1.5%)", portions: { small: 100, medium: 200, large: 300 }, per100g: { calories: 47, protein: 3, carbs: 5, fat: 2 } },
  { id: "cheese-white", name_tr: "Beyaz peynir", name_en: "White cheese (feta-style)", aliases: ["peynir", "feta", "beyaz"], portions: { small: 30, medium: 50, large: 80 }, per100g: { calories: 264, protein: 14, carbs: 4, fat: 21 } },
  { id: "cottage", name_tr: "Lor / cottage cheese", name_en: "Cottage cheese", aliases: ["lor", "cottage"], portions: { small: 80, medium: 150, large: 220 }, per100g: { calories: 98, protein: 11, carbs: 3, fat: 4 } },
  { id: "whey", name_tr: "Protein tozu (whey)", name_en: "Whey protein powder", portions: { small: 25, medium: 30, large: 40 }, per100g: { calories: 400, protein: 80, carbs: 8, fat: 5 } },
  { id: "olive-oil", name_tr: "Zeytinyağı", name_en: "Olive oil", portions: { small: 5, medium: 10, large: 15 }, per100g: { calories: 884, protein: 0, carbs: 0, fat: 100 } },
  { id: "butter", name_tr: "Tereyağı", name_en: "Butter", portions: { small: 5, medium: 10, large: 20 }, per100g: { calories: 717, protein: 1, carbs: 0, fat: 81 } },
  { id: "almonds", name_tr: "Badem", name_en: "Almonds", portions: { small: 15, medium: 28, large: 40 }, per100g: { calories: 579, protein: 21, carbs: 22, fat: 50 } },
  { id: "walnut", name_tr: "Ceviz", name_en: "Walnuts", portions: { small: 15, medium: 28, large: 40 }, per100g: { calories: 654, protein: 15, carbs: 14, fat: 65 } },
  { id: "peanut-butter", name_tr: "Fıstık ezmesi", name_en: "Peanut butter", portions: { small: 16, medium: 32, large: 48 }, per100g: { calories: 588, protein: 25, carbs: 20, fat: 50 } },
  { id: "hummus", name_tr: "Humus", name_en: "Hummus", portions: { small: 30, medium: 60, large: 100 }, per100g: { calories: 166, protein: 8, carbs: 14, fat: 10 } },
  { id: "chickpeas", name_tr: "Nohut (pişmiş)", name_en: "Chickpeas (cooked)", portions: { small: 80, medium: 150, large: 220 }, per100g: { calories: 164, protein: 9, carbs: 27, fat: 3 } },
  { id: "lentils", name_tr: "Mercimek (pişmiş)", name_en: "Lentils (cooked)", portions: { small: 80, medium: 150, large: 220 }, per100g: { calories: 116, protein: 9, carbs: 20, fat: 0 } },
  { id: "beans", name_tr: "Kuru fasulye (pişmiş)", name_en: "Beans (cooked)", portions: { small: 80, medium: 150, large: 220 }, per100g: { calories: 127, protein: 9, carbs: 23, fat: 1 } },
  { id: "quinoa", name_tr: "Kinoa (pişmiş)", name_en: "Quinoa (cooked)", portions: { small: 80, medium: 150, large: 220 }, per100g: { calories: 120, protein: 4, carbs: 21, fat: 2 } },
  { id: "honey", name_tr: "Bal", name_en: "Honey", portions: { small: 10, medium: 21, large: 30 }, per100g: { calories: 304, protein: 0, carbs: 82, fat: 0 } },
  { id: "sugar", name_tr: "Şeker", name_en: "Sugar", portions: { small: 5, medium: 10, large: 20 }, per100g: { calories: 387, protein: 0, carbs: 100, fat: 0 } },
  { id: "dark-chocolate", name_tr: "Bitter çikolata (%70)", name_en: "Dark chocolate 70%", portions: { small: 10, medium: 20, large: 40 }, per100g: { calories: 598, protein: 8, carbs: 46, fat: 43 } },
  { id: "coffee", name_tr: "Kahve (sade)", name_en: "Coffee (black)", portions: { small: 100, medium: 200, large: 300 }, per100g: { calories: 1, protein: 0, carbs: 0, fat: 0 } },
  { id: "tea", name_tr: "Çay (sade)", name_en: "Tea (plain)", portions: { small: 100, medium: 200, large: 300 }, per100g: { calories: 1, protein: 0, carbs: 0, fat: 0 } },
  { id: "chicken-thigh", name_tr: "Tavuk but (pişmiş)", name_en: "Chicken thigh (cooked)", portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 209, protein: 26, carbs: 0, fat: 11 } },
  { id: "shrimp", name_tr: "Karides (pişmiş)", name_en: "Shrimp (cooked)", portions: { small: 60, medium: 100, large: 150 }, per100g: { calories: 99, protein: 24, carbs: 0, fat: 0 } },
  { id: "cod", name_tr: "Morina (pişmiş)", name_en: "Cod (cooked)", portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 105, protein: 23, carbs: 0, fat: 1 } },
  { id: "tofu", name_tr: "Tofu (sert)", name_en: "Tofu (firm)", portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 144, protein: 17, carbs: 3, fat: 9 } },
  { id: "tempeh", name_tr: "Tempeh", name_en: "Tempeh", portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 192, protein: 20, carbs: 8, fat: 11 } },
  { id: "edamame", name_tr: "Edamame (pişmiş)", name_en: "Edamame (cooked)", portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 121, protein: 12, carbs: 9, fat: 5 } },
  { id: "bulgur", name_tr: "Bulgur (pişmiş)", name_en: "Bulgur (cooked)", portions: { small: 100, medium: 150, large: 220 }, per100g: { calories: 83, protein: 3, carbs: 19, fat: 0 } },
  { id: "couscous", name_tr: "Kuskus (pişmiş)", name_en: "Couscous (cooked)", portions: { small: 100, medium: 150, large: 220 }, per100g: { calories: 112, protein: 4, carbs: 23, fat: 0 } },
  { id: "oat-milk", name_tr: "Yulaf sütü", name_en: "Oat milk", portions: { small: 100, medium: 200, large: 300 }, per100g: { calories: 43, protein: 1, carbs: 7, fat: 1 } },
  { id: "almond-milk", name_tr: "Badem sütü", name_en: "Almond milk", portions: { small: 100, medium: 200, large: 300 }, per100g: { calories: 15, protein: 1, carbs: 1, fat: 1 } },
  { id: "cheddar", name_tr: "Cheddar", name_en: "Cheddar cheese", portions: { small: 20, medium: 40, large: 60 }, per100g: { calories: 403, protein: 25, carbs: 1, fat: 33 } },
  { id: "mozzarella", name_tr: "Mozzarella", name_en: "Mozzarella", portions: { small: 30, medium: 50, large: 80 }, per100g: { calories: 280, protein: 28, carbs: 3, fat: 17 } },
  { id: "kefir", name_tr: "Kefir", name_en: "Kefir", portions: { small: 100, medium: 200, large: 300 }, per100g: { calories: 41, protein: 3, carbs: 4, fat: 1 } },
  { id: "pear", name_tr: "Armut", name_en: "Pear", portions: { small: 100, medium: 180, large: 250 }, per100g: { calories: 57, protein: 0, carbs: 15, fat: 0 } },
  { id: "grape", name_tr: "Üzüm", name_en: "Grapes", portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 69, protein: 1, carbs: 18, fat: 0 } },
  { id: "watermelon", name_tr: "Karpuz", name_en: "Watermelon", portions: { small: 100, medium: 200, large: 300 }, per100g: { calories: 30, protein: 1, carbs: 8, fat: 0 } },
  { id: "peach", name_tr: "Şeftali", name_en: "Peach", portions: { small: 100, medium: 150, large: 200 }, per100g: { calories: 39, protein: 1, carbs: 10, fat: 0 } },
  { id: "kiwi", name_tr: "Kivi", name_en: "Kiwi", portions: { small: 70, medium: 100, large: 150 }, per100g: { calories: 61, protein: 1, carbs: 15, fat: 1 } },
  { id: "pepper", name_tr: "Biber (çiğ)", name_en: "Bell pepper (raw)", portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 31, protein: 1, carbs: 6, fat: 0 } },
  { id: "zucchini", name_tr: "Kabak", name_en: "Zucchini", portions: { small: 80, medium: 150, large: 220 }, per100g: { calories: 17, protein: 1, carbs: 3, fat: 0 } },
  { id: "mushroom", name_tr: "Mantar", name_en: "Mushroom", portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 22, protein: 3, carbs: 3, fat: 0 } },
  { id: "corn", name_tr: "Mısır (pişmiş)", name_en: "Corn (cooked)", portions: { small: 70, medium: 120, large: 180 }, per100g: { calories: 96, protein: 3, carbs: 21, fat: 1 } },
  { id: "peas", name_tr: "Bezelye (pişmiş)", name_en: "Peas (cooked)", portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 84, protein: 5, carbs: 16, fat: 0 } },
  { id: "cashew", name_tr: "Kaju", name_en: "Cashews", portions: { small: 15, medium: 28, large: 40 }, per100g: { calories: 553, protein: 18, carbs: 30, fat: 44 } },
  { id: "chia", name_tr: "Chia tohumu", name_en: "Chia seeds", portions: { small: 10, medium: 15, large: 25 }, per100g: { calories: 486, protein: 17, carbs: 42, fat: 31 } },
  { id: "flax", name_tr: "Keten tohumu", name_en: "Flaxseed", portions: { small: 10, medium: 15, large: 25 }, per100g: { calories: 534, protein: 18, carbs: 29, fat: 42 } },
  { id: "granola", name_tr: "Granola", name_en: "Granola", portions: { small: 30, medium: 45, large: 60 }, per100g: { calories: 471, protein: 10, carbs: 64, fat: 20 } },
  { id: "cornflakes", name_tr: "Mısır gevreği", name_en: "Corn flakes", portions: { small: 20, medium: 30, large: 45 }, per100g: { calories: 357, protein: 8, carbs: 84, fat: 0 } },
  { id: "bagel", name_tr: "Bagel", name_en: "Bagel", portions: { small: 50, medium: 95, large: 120 }, per100g: { calories: 257, protein: 10, carbs: 50, fat: 2 } },
  { id: "tortilla", name_tr: "Tortilla (buğday)", name_en: "Wheat tortilla", portions: { small: 30, medium: 45, large: 60 }, per100g: { calories: 312, protein: 8, carbs: 51, fat: 8 } },
  { id: "rice-cake", name_tr: "Pirinç patlağı", name_en: "Rice cake", portions: { small: 9, medium: 18, large: 27 }, per100g: { calories: 387, protein: 8, carbs: 81, fat: 3 } },
  { id: "popcorn", name_tr: "Patlamış mısır (yağsız)", name_en: "Popcorn (air-popped)", portions: { small: 10, medium: 20, large: 40 }, per100g: { calories: 387, protein: 13, carbs: 78, fat: 4 } },
  { id: "mayo", name_tr: "Mayonez", name_en: "Mayonnaise", portions: { small: 10, medium: 15, large: 30 }, per100g: { calories: 680, protein: 1, carbs: 1, fat: 75 } },
  { id: "ketchup", name_tr: "Ketçap", name_en: "Ketchup", portions: { small: 10, medium: 20, large: 30 }, per100g: { calories: 112, protein: 1, carbs: 27, fat: 0 } },
  { id: "mustard", name_tr: "Hardal", name_en: "Mustard", portions: { small: 5, medium: 10, large: 15 }, per100g: { calories: 66, protein: 4, carbs: 5, fat: 4 } },
  { id: "soy-sauce", name_tr: "Soya sosu", name_en: "Soy sauce", portions: { small: 5, medium: 15, large: 30 }, per100g: { calories: 53, protein: 8, carbs: 5, fat: 0 } },
  { id: "protein-bar", name_tr: "Protein bar", name_en: "Protein bar", portions: { small: 40, medium: 55, large: 70 }, per100g: { calories: 370, protein: 30, carbs: 35, fat: 10 } },
  { id: "ice-cream", name_tr: "Dondurma (vanilya)", name_en: "Ice cream (vanilla)", portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 207, protein: 4, carbs: 24, fat: 11 } },
  { id: "ezine", name_tr: "Ezine peyniri", name_en: "Ezine cheese", aliases: ["ezine", "ezine peynir", "ezine peyniri"], portions: { small: 30, medium: 50, large: 80 }, per100g: { calories: 270, protein: 17, carbs: 2, fat: 22 } },
  { id: "kashar", name_tr: "Kaşar peyniri", name_en: "Kashar / kasseri cheese", aliases: ["kaşar", "kasar", "kashar", "peynir"], portions: { small: 20, medium: 40, large: 60 }, per100g: { calories: 355, protein: 25, carbs: 2, fat: 28 } },
  { id: "tulum", name_tr: "Tulum peyniri", name_en: "Tulum cheese", aliases: ["tulum", "peynir"], portions: { small: 20, medium: 40, large: 60 }, per100g: { calories: 330, protein: 20, carbs: 2, fat: 27 } },
  { id: "labneh", name_tr: "Labne", name_en: "Labneh", aliases: ["labne", "labneh"], portions: { small: 30, medium: 50, large: 80 }, per100g: { calories: 160, protein: 8, carbs: 4, fat: 12 } },
  { id: "sucuk", name_tr: "Sucuk", name_en: "Sucuk (Turkish sausage)", aliases: ["sucuk", "sujuk"], portions: { small: 20, medium: 40, large: 60 }, per100g: { calories: 332, protein: 18, carbs: 2, fat: 28 } },
  { id: "pastirma", name_tr: "Pastırma", name_en: "Pastirma", aliases: ["pastırma", "pastirma", "basturma"], portions: { small: 20, medium: 40, large: 60 }, per100g: { calories: 250, protein: 30, carbs: 1, fat: 14 } },
  { id: "salami", name_tr: "Salam", name_en: "Salami", aliases: ["salam", "salami"], portions: { small: 20, medium: 40, large: 60 }, per100g: { calories: 336, protein: 22, carbs: 2, fat: 27 } },
  { id: "olive-green", name_tr: "Yeşil zeytin", name_en: "Green olives", aliases: ["zeytin", "olive"], portions: { small: 15, medium: 30, large: 50 }, per100g: { calories: 145, protein: 1, carbs: 4, fat: 15 } },
  { id: "olive-black", name_tr: "Siyah zeytin", name_en: "Black olives", aliases: ["zeytin", "olive"], portions: { small: 15, medium: 30, large: 50 }, per100g: { calories: 116, protein: 1, carbs: 6, fat: 11 } },
  { id: "simit", name_tr: "Simit", name_en: "Simit", aliases: ["simit", "gevrek"], portions: { small: 50, medium: 100, large: 120 }, per100g: { calories: 280, protein: 9, carbs: 52, fat: 5 } },
  { id: "pide-bread", name_tr: "Pide ekmeği", name_en: "Pide bread", aliases: ["pide", "ekmek"], portions: { small: 40, medium: 80, large: 120 }, per100g: { calories: 270, protein: 8, carbs: 52, fat: 3 } },
  { id: "lahmacun", name_tr: "Lahmacun", name_en: "Lahmacun", aliases: ["lahmacun", "lahmajun"], portions: { small: 80, medium: 120, large: 160 }, per100g: { calories: 210, protein: 9, carbs: 28, fat: 7 } },
  { id: "menemen", name_tr: "Menemen", name_en: "Menemen", aliases: ["menemen"], portions: { small: 150, medium: 250, large: 350 }, per100g: { calories: 95, protein: 5, carbs: 4, fat: 7 } },
  { id: "eggs-scrambled", name_tr: "Omlet / sahanda yumurta", name_en: "Scrambled / fried eggs", aliases: ["omlet", "sahanda", "yumurta"], portions: { small: 60, medium: 100, large: 140 }, per100g: { calories: 154, protein: 11, carbs: 1, fat: 12 } },
  { id: "cucumber-pickle", name_tr: "Turşu (salatalık)", name_en: "Pickle (cucumber)", aliases: ["turşu", "tursu", "pickle"], portions: { small: 30, medium: 50, large: 80 }, per100g: { calories: 11, protein: 0, carbs: 2, fat: 0 } },
  { id: "red-lentil-soup", name_tr: "Mercimek çorbası", name_en: "Red lentil soup", aliases: ["çorba", "corba", "mercimek"], portions: { small: 150, medium: 250, large: 350 }, per100g: { calories: 56, protein: 3, carbs: 8, fat: 1 } },
  { id: "ayran", name_tr: "Ayran", name_en: "Ayran", aliases: ["ayran"], portions: { small: 100, medium: 200, large: 300 }, per100g: { calories: 35, protein: 2, carbs: 3, fat: 1 } },
  { id: "baklava", name_tr: "Baklava", name_en: "Baklava", aliases: ["baklava"], portions: { small: 30, medium: 50, large: 80 }, per100g: { calories: 428, protein: 7, carbs: 50, fat: 23 } },
  { id: "helva", name_tr: "Tahin helvası", name_en: "Halva (tahini)", aliases: ["helva", "halva", "tahin helva"], portions: { small: 20, medium: 40, large: 60 }, per100g: { calories: 520, protein: 13, carbs: 50, fat: 30 } },
  { id: "tahini", name_tr: "Tahin", name_en: "Tahini", aliases: ["tahin", "tahini"], portions: { small: 10, medium: 20, large: 30 }, per100g: { calories: 595, protein: 17, carbs: 21, fat: 54 } },
  { id: "grape-molasses", name_tr: "Üzüm pekmezi", name_en: "Grape molasses", aliases: ["pekmez", "üzüm pekmezi"], portions: { small: 10, medium: 20, large: 30 }, per100g: { calories: 290, protein: 1, carbs: 72, fat: 0 } },
  { id: "rice-pudding", name_tr: "Sütlaç", name_en: "Rice pudding (sutlac)", aliases: ["sütlaç", "sutlac"], portions: { small: 100, medium: 150, large: 220 }, per100g: { calories: 110, protein: 3, carbs: 18, fat: 3 } },
  { id: "kokorec", name_tr: "Kokoreç", name_en: "Kokorec", aliases: ["kokoreç", "kokorec"], portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 220, protein: 16, carbs: 4, fat: 15 } },
  { id: "doner", name_tr: "Döner (karışık)", name_en: "Doner kebab (mixed)", aliases: ["döner", "doner", "kebab"], portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 215, protein: 18, carbs: 5, fat: 13 } },
  { id: "trout", name_tr: "Alabalık (pişmiş)", name_en: "Trout (cooked)", aliases: ["alabalık", "alabalik", "trout"], portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 190, protein: 27, carbs: 0, fat: 8 } },
  { id: "mullet", name_tr: "İnci kefali (pişmiş)", name_en: "Mullet (cooked)", aliases: ["inci kefali", "kefal", "kefali", "mullet"], portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 150, protein: 25, carbs: 0, fat: 5 } },
  { id: "sea-bass", name_tr: "Levrek (pişmiş)", name_en: "Sea bass (cooked)", aliases: ["levrek", "sea bass"], portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 124, protein: 24, carbs: 0, fat: 3 } },
  { id: "sea-bream", name_tr: "Çipura (pişmiş)", name_en: "Sea bream (cooked)", aliases: ["çipura", "cipura", "çupra", "cupra", "sea bream"], portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 168, protein: 24, carbs: 0, fat: 8 } },
  { id: "anchovy", name_tr: "Hamsi (pişmiş)", name_en: "Anchovy (cooked)", aliases: ["hamsi", "anchovy"], portions: { small: 60, medium: 100, large: 150 }, per100g: { calories: 210, protein: 29, carbs: 0, fat: 10 } },
  { id: "mackerel", name_tr: "Uskumru (pişmiş)", name_en: "Mackerel (cooked)", aliases: ["uskumru", "istavrit", "mackerel"], portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 262, protein: 24, carbs: 0, fat: 18 } },
  { id: "bluefish", name_tr: "Lüfer (pişmiş)", name_en: "Bluefish (cooked)", aliases: ["lüfer", "lufer", "bluefish"], portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 159, protein: 26, carbs: 0, fat: 5 } },
  { id: "whiting", name_tr: "Mezgit (pişmiş)", name_en: "Whiting (cooked)", aliases: ["mezgit", "whiting"], portions: { small: 80, medium: 120, large: 180 }, per100g: { calories: 116, protein: 23, carbs: 0, fat: 2 } },
  { id: "mussel", name_tr: "Midye (pişmiş)", name_en: "Mussel (cooked)", aliases: ["midye", "mussel"], portions: { small: 50, medium: 100, large: 150 }, per100g: { calories: 172, protein: 24, carbs: 7, fat: 4 } },
  { id: "squid", name_tr: "Kalamar (pişmiş)", name_en: "Squid (cooked)", aliases: ["kalamar", "squid"], portions: { small: 60, medium: 100, large: 150 }, per100g: { calories: 92, protein: 16, carbs: 3, fat: 1 } },
];

export function searchFoods(query: string, locale: "tr" | "en" = "tr"): FoodItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return FOODS_DB.slice(0, 24);
  return FOODS_DB.filter((f) => {
    const name = locale === "tr" ? f.name_tr : f.name_en;
    const aliasHit = (f.aliases ?? []).some((a) => a.toLowerCase().includes(q) || q.includes(a.toLowerCase()));
    return (
      name.toLowerCase().includes(q) ||
      f.name_tr.toLowerCase().includes(q) ||
      f.name_en.toLowerCase().includes(q) ||
      f.id.includes(q) ||
      aliasHit
    );
  }).slice(0, 30);
}

export function macrosForGrams(food: FoodItem, grams: number): FoodMacros {
  const f = Math.max(0, grams) / 100;
  return {
    calories: Math.round(food.per100g.calories * f),
    protein: Math.round(food.per100g.protein * f),
    carbs: Math.round(food.per100g.carbs * f),
    fat: Math.round(food.per100g.fat * f),
  };
}

export function foodLabel(
  food: FoodItem,
  grams: number,
  locale: "tr" | "en",
): string {
  const name = locale === "tr" ? food.name_tr : food.name_en;
  return `${name} (${grams} g)`;
}
