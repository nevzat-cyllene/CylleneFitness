export function calcStreak(dates: string[]): number {
  if (!dates.length) return 0;
  const set = new Set(dates.map((d) => d.slice(0, 10)));
  const walk = new Date();
  walk.setHours(0, 0, 0, 0);

  const todayKey = walk.toISOString().slice(0, 10);
  if (!set.has(todayKey)) {
    walk.setDate(walk.getDate() - 1);
  }

  let count = 0;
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
