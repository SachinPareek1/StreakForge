/**
 * Server-side XP calculation.
 * XP is based on minutes completed and streak bonus.
 *
 * Base: 10 XP per minute completed
 * Streak bonus: +5% per streak day (capped at +50%)
 */
function calculateXP(minutesCompleted, currentStreak) {
  const baseXP = minutesCompleted * 10;
  const streakMultiplier = 1 + Math.min(currentStreak * 0.05, 0.5);
  return Math.round(baseXP * streakMultiplier);
}

/**
 * Calculate level from total XP.
 * Formula: level = floor(sqrt(totalXP / 100)) + 1
 */
function calculateLevel(totalXP) {
  return Math.floor(Math.sqrt(totalXP / 100)) + 1;
}

/**
 * Calculate XP for a focus session.
 * Base: 10 + 1 per 5 minutes focused + streak bonus (capped at 10)
 */
function calculateSessionXP(minutesFocused, currentStreak) {
  if (minutesFocused < 1) return 0;
  const base = 10;
  const minuteBonus = Math.floor(minutesFocused / 5);
  const streakBonus = Math.min(currentStreak, 10);
  return base + minuteBonus + streakBonus;
}

/**
 * Calculate bonus XP from quiz score.
 * 100% → 50 XP, ≥80% → 30 XP, ≥50% → 15 XP, else → 0
 */
function calculateBonusXP(score, total) {
  if (total === 0) return 0;
  const pct = score / total;
  if (pct >= 1) return 50;
  if (pct >= 0.8) return 30;
  if (pct >= 0.5) return 15;
  return 0;
}

module.exports = { calculateXP, calculateLevel, calculateSessionXP, calculateBonusXP };
