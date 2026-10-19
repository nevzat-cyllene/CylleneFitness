import type { MuscleActivationScore, MuscleGroup } from "@/lib/types";

/**
 * Peer-reviewed / lab EMG evidence only.
 * Scores are derived from published %MVIC (or study-normalized EMG %).
 * Do not invent values for unlisted exercises.
 */

export type EmgEvidence = {
  id: string;
  citation: string;
  url: string;
  note_en: string;
  note_tr: string;
};

/** General (non–exercise-score) science context shown in footers. */
export const SCIENCE_CONTEXT = {
  who: {
    citation:
      "World Health Organization. Guidelines on physical activity and sedentary behaviour. Geneva: WHO; 2020.",
    url: "https://www.who.int/publications/i/item/9789240015128",
    note_en:
      "WHO guidelines address weekly activity amounts for health — not per-exercise muscle activation scores.",
    note_tr:
      "WHO rehberi sağlıklı aktivite sürelerini kapsar; hareket başına kas puanı yayınlamaz.",
  },
} as const;

export const EMG_EVIDENCE: Record<string, EmgEvidence> = {
  "snarr-2014-pushup": {
    id: "snarr-2014-pushup",
    citation:
      "Snarr RL, Esco MR. Electromyographic comparison of traditional and suspension push-ups. J Strength Cond Res. 2013;27(12):3324–3328.",
    url: "https://pubmed.ncbi.nlm.nih.gov/24511343/",
    note_en:
      "Surface EMG %MVIC during traditional push-ups (pectoralis major, anterior deltoid, triceps brachii).",
    note_tr:
      "Geleneksel şınavda yüzey EMG %MVIC (pektoralis majör, anterior deltoid, triceps).",
  },
  "khaiyat-2018-acl": {
    id: "khaiyat-2018-acl",
    citation:
      "Khaiyat OA, Norris J. Electromyographic activity of selected trunk, core, and thigh muscles in commonly used exercises for ACL rehabilitation. J Phys Ther Sci. 2018;30(4):543–548.",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5909019/",
    note_en:
      "%MVIC for squat, forward lunge, glute bridge, and double-leg raise (mean activation).",
    note_tr:
      "Squat, öne lunge, glute bridge ve çift bacak kaldırma için ortalama %MVIC.",
  },
  "ace-2012-chest": {
    id: "ace-2012-chest",
    citation:
      "Schanke W, Porcari JP, et al. ACE-sponsored research: Best chest exercises. American Council on Exercise; 2012 (UW–La Crosse).",
    url: "https://acewebcontent.azureedge.net/certifiednews/images/article/pdfs/ACE_BestChestExercises.pdf",
    note_en:
      "Pectoralis major EMG normalized to barbell bench press (=100%) in the same protocol.",
    note_tr:
      "Pektoralis majör EMG, aynı protokolde barbell bench press (=100%) ile normalize.",
  },
};

/** Convert published %MVIC (0–100) → score / 10. */
export function mvicToScore(mvicPct: number): number {
  const clamped = Math.max(0, Math.min(100, mvicPct));
  return Math.round(clamped / 10);
}

type RawScore = {
  muscle: MuscleGroup;
  mvic_pct: number;
  evidenceIds: string[];
};

/**
 * Slug → measured muscles.
 * Only movements that match the cited protocol closely enough to label honestly.
 */
const RAW_BY_SLUG: Record<string, RawScore[]> = {
  // Snarr & Esco 2013 — traditional push-up mean peak %MVIC
  "push-up": [
    { muscle: "chest", mvic_pct: 63.6, evidenceIds: ["snarr-2014-pushup"] },
    { muscle: "shoulders", mvic_pct: 58.9, evidenceIds: ["snarr-2014-pushup"] },
    { muscle: "triceps", mvic_pct: 74.3, evidenceIds: ["snarr-2014-pushup"] },
  ],

  // ACE chest — relative to barbell bench (=100%) in that study
  "db-fly": [
    {
      muscle: "chest",
      mvic_pct: 69, // incline DB fly vs barbell bench reference
      evidenceIds: ["ace-2012-chest"],
    },
  ],

  // Khaiyat & Norris 2018 — squat (VL/VM averaged for "legs"; ES → back; GM → glutes)
  // Bodyweight squat protocol only (not loaded goblet — different demand)
  "bodyweight-squat": [
    { muscle: "legs", mvic_pct: 53.3, evidenceIds: ["khaiyat-2018-acl"] }, // (55.0 VL + 51.5 VM) / 2
    { muscle: "back", mvic_pct: 40.4, evidenceIds: ["khaiyat-2018-acl"] },
    { muscle: "glutes", mvic_pct: 13.9, evidenceIds: ["khaiyat-2018-acl"] },
    { muscle: "core", mvic_pct: 9.2, evidenceIds: ["khaiyat-2018-acl"] },
  ],

  // Forward-lunge protocol (Khaiyat). Walking lunge is the same pattern in sequence.
  "db-lunges": [
    { muscle: "legs", mvic_pct: 60.2, evidenceIds: ["khaiyat-2018-acl"] }, // (59.2+61.1)/2
    { muscle: "glutes", mvic_pct: 39.7, evidenceIds: ["khaiyat-2018-acl"] },
    { muscle: "core", mvic_pct: 6.9, evidenceIds: ["khaiyat-2018-acl"] },
  ],
  "db-walking-lunge": [
    { muscle: "legs", mvic_pct: 60.2, evidenceIds: ["khaiyat-2018-acl"] },
    { muscle: "glutes", mvic_pct: 39.7, evidenceIds: ["khaiyat-2018-acl"] },
    { muscle: "core", mvic_pct: 6.9, evidenceIds: ["khaiyat-2018-acl"] },
  ],

  // Glute bridge
  "glute-bridge": [
    { muscle: "glutes", mvic_pct: 44.5, evidenceIds: ["khaiyat-2018-acl"] },
    { muscle: "legs", mvic_pct: 22.4, evidenceIds: ["khaiyat-2018-acl"] }, // biceps femoris
    { muscle: "back", mvic_pct: 22.8, evidenceIds: ["khaiyat-2018-acl"] },
    { muscle: "core", mvic_pct: 4.8, evidenceIds: ["khaiyat-2018-acl"] },
  ],

  // Double-leg raise ≈ lying leg raise pattern in the same paper
  "leg-raise": [
    { muscle: "core", mvic_pct: 43.3, evidenceIds: ["khaiyat-2018-acl"] },
    { muscle: "legs", mvic_pct: 26.6, evidenceIds: ["khaiyat-2018-acl"] }, // rectus femoris / hip flexors
  ],
};

function toScores(raw: RawScore[]): MuscleActivationScore[] {
  return raw
    .map((r) => ({
      muscle: r.muscle,
      mvic_pct: r.mvic_pct,
      score: mvicToScore(r.mvic_pct),
      max: 10 as const,
      evidenceIds: r.evidenceIds,
    }))
    .sort((a, b) => b.score - a.score);
}

export function activationForSlug(
  slug: string,
): MuscleActivationScore[] | undefined {
  const raw = RAW_BY_SLUG[slug];
  if (!raw?.length) return undefined;
  return toScores(raw);
}

export function evidenceForIds(ids: string[]): EmgEvidence[] {
  const seen = new Set<string>();
  const out: EmgEvidence[] = [];
  for (const id of ids) {
    if (seen.has(id)) continue;
    seen.add(id);
    const e = EMG_EVIDENCE[id];
    if (e) out.push(e);
  }
  return out;
}

/** All EMG citations used in the app (for site-wide science footer). */
export function allEmgEvidence(): EmgEvidence[] {
  return Object.values(EMG_EVIDENCE);
}
