export function calcStreak(dates: string[]): number {
  if (!dates.length) return 0;
  const unique = [...new Set(dates.map((d) => d.slice(0, 10)))].sort().reverse();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = 0;
  let cursor = today;

  for (const d of unique) {
    const day = new Date(d + "T00:00:00");
    const diff = Math.round(
      (cursor.getTime() - day.getTime()) / (1000 * 60 * 60 * 24),
    );
    if (diff === 0 || diff === 1) {
      streak += 1;
      cursor = day;
      cursor.setDate(cursor.getDate() - 1);
      // after first match, expect consecutive
      if (diff === 0) {
        // keep cursor as yesterday for next
      }
    } else if (streak === 0 && diff > 1) {
      break;
    } else {
      break;
    }
  }

  // Simpler reliable streak:
  const set = new Set(unique);
  let count = 0;
  const walk = new Date();
  walk.setHours(0, 0, 0, 0);
  // allow yesterday start if no workout today
  const todayKey = walk.toISOString().slice(0, 10);
  if (!set.has(todayKey)) {
    walk.setDate(walk.getDate() - 1);
  }
  while (true) {
    const key = walk.toISOString().slice(0, 10);
    if (!set.has(key)) break;
    count += 1;
    walk.setDate(walk.getDate() - 1);
  }
  return count;
}

export function estimatedVolume(
  sets: { weight_kg: number | null; reps: number | null; completed: boolean }[],
) {
  return sets.reduce((acc, s) => {
    if (!s.completed) return acc;
    return acc + (s.weight_kg ?? 0) * (s.reps ?? 0);
  }, 0);
}
