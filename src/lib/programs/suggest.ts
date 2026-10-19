import { PROGRAMS } from "@/lib/programs/data";
import type { Experience, Goal } from "@/lib/types";

/**
 * Pick the closest program by training days and experience level.
 * Goal is a soft preference (strength → push volume programs when tied).
 */
export function suggestProgramId(
  daysPerWeek: number,
  experience: Experience,
  goal: Goal,
): string {
  const levelRank: Record<Experience, number> = {
    beginner: 0,
    intermediate: 1,
    advanced: 2,
  };

  const scored = PROGRAMS.map((p) => {
    const dayDiff = Math.abs(p.daysPerWeek - daysPerWeek);
    const levelDiff = Math.abs(levelRank[p.level] - levelRank[experience]);
    let score = dayDiff * 10 + levelDiff * 3;

    if (goal === "strength" && p.id.includes("upper-lower")) score -= 1;
    if (goal === "muscle" && p.daysPerWeek >= 4) score -= 1;
    if (goal === "fat_loss" && p.daysPerWeek === 3) score -= 1;
    if (experience === "beginner" && p.level === "beginner") score -= 2;

    return { id: p.id, score };
  });

  scored.sort((a, b) => a.score - b.score);
  return scored[0]?.id ?? "full-body-3";
}
