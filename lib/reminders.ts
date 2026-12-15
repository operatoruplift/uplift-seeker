import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  AndroidImportance,
  SchedulableTriggerInputTypes,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from 'expo-notifications'
import { formatClock } from '@/lib/format'

const CHANNEL_ID = 'uplift-reminders'
const STORAGE_KEY = 'uplift-pulse.reminder.v1'

setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
})

type StoredReminder = {
  dailyId?: string
}

export function reminderBody(fiatText: string, hour: number, minute: number): string {
  return `${fiatText} on the line. prove it by ${formatClock(hour, minute)}`
}

export async function ensureReminderChannel(): Promise<void> {
  await setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Proof reminders',
    importance: AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  })
}

async function readStored(): Promise<StoredReminder> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY)
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw) as StoredReminder
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

async function writeStored(value: StoredReminder): Promise<void> {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(value))
}

export async function cancelDailyReminders(): Promise<void> {
  const stored = await readStored()
  if (stored.dailyId) {
    await cancelScheduledNotificationAsync(stored.dailyId).catch(() => undefined)
  }
  await writeStored({})
}

async function ensurePermission(): Promise<void> {
  const current = await getPermissionsAsync()
  if (current.granted) return
  const next = await requestPermissionsAsync()
  if (!next.granted) {
    throw new Error('Notifications are off. Allow them to get the daily reminder.')
  }
}

export async function scheduleDailyReminder(input: { body: string; hour: number; minute: number }): Promise<void> {
  await ensureReminderChannel()
  await ensurePermission()
  await cancelDailyReminders()
  const dailyId = await scheduleNotificationAsync({
    content: {
      title: 'Uplift Pulse',
      body: input.body,
      sound: true,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      channelId: CHANNEL_ID,
      hour: input.hour,
      minute: input.minute,
    },
  })
  await writeStored({ dailyId })
}

export async function refreshDailyReminder(
  input: { body: string; hour: number; minute: number } | null,
): Promise<void> {
  const permission = await getPermissionsAsync()
  if (!permission.granted) return
  if (!input) {
    await cancelDailyReminders()
    return
  }
  await scheduleDailyReminder(input)
}

export async function sendTestReminder(body: string): Promise<void> {
  await ensureReminderChannel()
  await ensurePermission()
  await scheduleNotificationAsync({
    content: {
      title: 'Uplift Pulse',
      body,
      sound: true,
    },
    trigger: {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      channelId: CHANNEL_ID,
      seconds: 2,
    },
  })
}
