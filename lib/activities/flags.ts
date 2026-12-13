export function activitySystemEnabled(): boolean {
  return process.env.ADVENTURE_SYSTEM_ENABLED === '1'
}

export function activityWritesEnabled(): boolean {
  return activitySystemEnabled() && process.env.ADVENTURE_WRITES_ENABLED !== '0'
}
