/**
 * Activity energy estimates via MET × body weight × hours.
 * MET values from the Compendium of Physical Activities
 * (Ainsworth et al. updates). Approximate — not indirect calorimetry.
 */

export type ActivityDef = {
  key: string;
  name_tr: string;
  name_en: string;
  met: number;
};

export const ACTIVITIES: ActivityDef[] = [
  { key: "walk_easy", name_tr: "Yürüyüş (yavaş)", name_en: "Walking (easy)", met: 2.8 },
  { key: "walk_brisk", name_tr: "Yürüyüş (tempolu)", name_en: "Walking (brisk)", met: 4.3 },
  { key: "hike", name_tr: "Doğa yürüyüşü", name_en: "Hiking", met: 6.0 },
  { key: "run_easy", name_tr: "Koşu (hafif)", name_en: "Running (easy)", met: 8.3 },
  { key: "run_hard", name_tr: "Koşu (tempolu)", name_en: "Running (hard)", met: 11.0 },
  { key: "cycle_easy", name_tr: "Bisiklet (hafif)", name_en: "Cycling (easy)", met: 6.8 },
  { key: "cycle_hard", name_tr: "Bisiklet (yoğun)", name_en: "Cycling (vigorous)", met: 10.0 },
  { key: "swim", name_tr: "Yüzme", name_en: "Swimming", met: 8.0 },
  { key: "weights", name_tr: "Ağırlık antrenmanı", name_en: "Weight training", met: 5.0 },
  { key: "circuit", name_tr: "Circuit / fonksiyonel", name_en: "Circuit training", met: 8.0 },
  { key: "hiit", name_tr: "HIIT", name_en: "HIIT", met: 10.0 },
  { key: "yoga", name_tr: "Yoga", name_en: "Yoga", met: 3.0 },
  { key: "stretch", name_tr: "Esneklik / mobilite", name_en: "Stretching", met: 2.3 },
  { key: "sport", name_tr: "Takım sporu / maç", name_en: "Team sport", met: 7.0 },
  { key: "housework", name_tr: "Ev işi (aktif)", name_en: "Housework (active)", met: 3.5 },
];

/** kcal ≈ MET × kg × hours */
export function caloriesBurned(
  met: number,
  weightKg: number,
  durationMin: number,
): number {
  const kg = Math.max(40, Math.min(200, weightKg));
  const hours = Math.max(0, durationMin) / 60;
  return Math.round(met * kg * hours);
}

export function getActivity(key: string): ActivityDef | undefined {
  return ACTIVITIES.find((a) => a.key === key);
}
