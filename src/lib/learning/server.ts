/** Off unless the owner turns it on, after the database migration has been applied. */
export function isLearningEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return env.IWACU_LEARNING_ENABLED === "true";
}
