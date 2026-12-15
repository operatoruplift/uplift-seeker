export const DAY_OPTIONS = [3, 7, 14, 30] as const

export type DayCount = (typeof DAY_OPTIONS)[number]

export const PROOF_TIMES = [
  { hour: 8, minute: 0, label: '08:00' },
  { hour: 12, minute: 0, label: '12:00' },
  { hour: 18, minute: 0, label: '18:00' },
  { hour: 21, minute: 0, label: '21:00' },
] as const

export const DEPOSIT_PRESETS = ['0.05', '0.1', '0.25', '0.5'] as const
