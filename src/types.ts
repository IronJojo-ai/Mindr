export type Action = {
  type: 'alarm' | 'event'
  title: string
  time?: string
  start?: string
  end?: string
  recurring: 'none' | 'daily' | 'weekdays' | 'weekly'
}
export type Draft = Action & { id: string; sent?: boolean }
