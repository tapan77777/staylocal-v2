export function feedbackSystemEnabled(): boolean {
  return process.env.FEEDBACK_SYSTEM_ENABLED === '1'
}
