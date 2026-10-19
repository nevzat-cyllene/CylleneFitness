/**
 * Curated ExerciseDB OSS GIF URLs (non-commercial / personal use).
 * Only include a GIF when it reasonably matches the exercise movement.
 * Prefer no GIF over a misleading demo (safety).
 */
export const EXERCISE_GIF_MAP: Record<string, string> = {
  // Chest
  "db-bench-press": "https://static.exercisedb.dev/media/SpYC0Kp.gif",
  "db-floor-press": "https://static.exercisedb.dev/media/eOCOwIR.gif",
  "db-incline-press": "https://static.exercisedb.dev/media/B3Rxp6L.gif",
  "db-decline-press": "https://static.exercisedb.dev/media/DwhEmmE.gif",
  "db-pullover": "https://static.exercisedb.dev/media/9XjtHvS.gif",
  "db-fly": "https://static.exercisedb.dev/media/1PLE8e9.gif",
  "db-squeeze-press": "https://static.exercisedb.dev/media/7jGOBF3.gif",
  "push-up": "https://static.exercisedb.dev/media/i5cEhka.gif",
  "close-grip-push-up": "https://static.exercisedb.dev/media/soIB2rj.gif", // diamond / close-grip

  // Back
  "db-row": "https://static.exercisedb.dev/media/BJ0Hz5L.gif",
  "db-single-arm-row": "https://static.exercisedb.dev/media/v2DfH14.gif",
  "db-meadows-row": "https://static.exercisedb.dev/media/7vG5o25.gif", // incline DB row (name aligned in data)
  "db-reverse-fly": "https://static.exercisedb.dev/media/EAs3xL9.gif",
  "db-renegade-row": "https://static.exercisedb.dev/media/b9kqlBy.gif",
  "db-deadlift": "https://static.exercisedb.dev/media/oom75KC.gif",
  "db-shrug": "https://static.exercisedb.dev/media/bRlbdjK.gif",
  "superman": "https://static.exercisedb.dev/media/zkgRrbK.gif", // back extension pattern

  // Shoulders
  "db-shoulder-press": "https://static.exercisedb.dev/media/q7qkONO.gif",
  "db-arnold-press": "https://static.exercisedb.dev/media/Xy4jlWA.gif",
  "db-lateral-raise": "https://static.exercisedb.dev/media/DsgkuIt.gif",
  "db-front-raise": "https://static.exercisedb.dev/media/3eGE2JC.gif",
  "db-rear-delt-raise": "https://static.exercisedb.dev/media/mu5Guxt.gif",
  "db-upright-row": "https://static.exercisedb.dev/media/ainizkb.gif",
  "db-push-press": "https://static.exercisedb.dev/media/FS63wTN.gif",
  "pike-push-up": "https://static.exercisedb.dev/media/sVvXT5J.gif",

  // Arms
  "db-bicep-curl": "https://static.exercisedb.dev/media/NbVPDMW.gif",
  "db-hammer-curl": "https://static.exercisedb.dev/media/2NpxjC1.gif",
  "db-concentration-curl": "https://static.exercisedb.dev/media/gvsWLQw.gif",
  "db-incline-curl": "https://static.exercisedb.dev/media/F3xgbjF.gif",
  "db-cross-body-curl": "https://static.exercisedb.dev/media/HDYiZcY.gif",
  "db-zottman-curl": "https://static.exercisedb.dev/media/kXaIn5A.gif",
  "db-tricep-kickback": "https://static.exercisedb.dev/media/W6PxUkg.gif",
  "db-overhead-extension": "https://static.exercisedb.dev/media/kont8Ut.gif",
  "db-skull-crusher": "https://static.exercisedb.dev/media/mpKZGWz.gif",
  "db-tate-press": "https://static.exercisedb.dev/media/s5PdDyY.gif",
  "bench-dip": "https://static.exercisedb.dev/media/DQ0cqkT.gif",

  // Legs / glutes
  "db-goblet-squat": "https://static.exercisedb.dev/media/yn8yg1r.gif",
  "bodyweight-squat": "https://static.exercisedb.dev/media/HsvHqgf.gif",
  "db-sumo-squat": "https://static.exercisedb.dev/media/yn8yg1r.gif", // goblet hold + wide stance cues in copy
  "db-lunges": "https://static.exercisedb.dev/media/ecl28tP.gif",
  "db-reverse-lunge": "https://static.exercisedb.dev/media/SSsBDwB.gif",
  "db-walking-lunge": "https://static.exercisedb.dev/media/IZVHb27.gif",
  "db-split-squat": "https://static.exercisedb.dev/media/HBYyX94.gif",
  "db-calf-raise": "https://static.exercisedb.dev/media/dPmaUaU.gif",
  "db-step-up": "https://static.exercisedb.dev/media/aXtJhlg.gif",
  "db-romanian-deadlift": "https://static.exercisedb.dev/media/rR0LJzx.gif",
  "db-single-leg-rdl": "https://static.exercisedb.dev/media/gKozT8X.gif",
  "db-leg-curl-hip": "https://static.exercisedb.dev/media/FkBIE6a.gif",
  "glute-bridge": "https://static.exercisedb.dev/media/u0cNiij.gif",
  "db-hip-thrust": "https://static.exercisedb.dev/media/qKBpF7I.gif",
  "db-frog-pump": "https://static.exercisedb.dev/media/GibBPPg.gif", // bridge march — name aligned
  "donkey-kick": "https://static.exercisedb.dev/media/HEJ6DIX.gif", // kickback pattern — name aligned

  // Core
  "plank": "https://static.exercisedb.dev/media/VBAWRPG.gif",
  "crunch": "https://static.exercisedb.dev/media/BMMolZ3.gif",
  "db-russian-twist": "https://static.exercisedb.dev/media/XVDdcoj.gif",
  "db-side-bend": "https://static.exercisedb.dev/media/IpONWYv.gif",
  "dead-bug": "https://static.exercisedb.dev/media/iny3m5y.gif",
  "mountain-climber": "https://static.exercisedb.dev/media/RJgzwny.gif",
  "leg-raise": "https://static.exercisedb.dev/media/WhuFnR7.gif",
  // woodchop / hollow-hold: no trustworthy free GIF match → omitted on purpose

  // Full body
  "burpee": "https://static.exercisedb.dev/media/dK9394r.gif",
  "db-farmer-carry": "https://static.exercisedb.dev/media/qPEzJjA.gif",
  "db-clean": "https://static.exercisedb.dev/media/7Hg55JG.gif",
  "db-thruster": "https://static.exercisedb.dev/media/yWxMvB5.gif",
  "db-snatch": "https://static.exercisedb.dev/media/6pTkI99.gif",
  "db-man-maker": "https://static.exercisedb.dev/media/0JtKWum.gif", // DB burpee — name aligned
  "jumping-jack": "https://static.exercisedb.dev/media/HtfCpfi.gif",
  "high-knees": "https://static.exercisedb.dev/media/ealLwvX.gif",
};

export function gifForSlug(slug: string): string | undefined {
  return EXERCISE_GIF_MAP[slug];
}
