import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Reminders } from './storage';

const CHANNEL = 'reminders';

// Shown when a reminder lands while the app is open.
export function configureForeground() {
  if (Platform.OS === 'web') return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'تذكيرات تذكرة شفاء',
      importance: Notifications.AndroidImportance.DEFAULT,
      sound: 'default',
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync();
  return asked.granted;
}

const parseTime = (value: string) => {
  const [hour, minute] = value.split(':').map((part) => Number.parseInt(part, 10));
  return { hour: Number.isFinite(hour) ? hour : 7, minute: Number.isFinite(minute) ? minute : 0 };
};

const dailyAt = (hour: number, minute: number): Notifications.DailyTriggerInput => ({
  type: Notifications.SchedulableTriggerInputTypes.DAILY,
  hour,
  minute,
  channelId: CHANNEL,
});

// Cancels everything and re-places the reminders from the current settings.
// Returns how many notifications are now scheduled.
export async function syncReminders(reminders: Reminders): Promise<number> {
  if (Platform.OS === 'web') return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();

  const jobs: (() => Promise<string>)[] = [];
  const push = (title: string, body: string, hour: number, minute: number) => {
    jobs.push(
      () => Notifications.scheduleNotificationAsync({
        content: { title, body, sound: 'default' },
        trigger: dailyAt(hour, minute),
      })
    );
  };

  if (reminders.water) {
    const step = Math.min(3, Math.max(1, reminders.waterEveryHours));
    for (let hour = 9; hour <= 21; hour += step) {
      push('مية 💧', 'اشربي كوباية مية، جسمك هيشكرك.', hour, 0);
    }
  }
  if (reminders.morning) {
    const { hour, minute } = parseTime(reminders.morningAt);
    push('أذكار الصباح 🌅', 'خمس دقايق أذكار تبدأ بيها يومك.', hour, minute);
  }
  if (reminders.evening) {
    const { hour, minute } = parseTime(reminders.eveningAt);
    push('أذكار المساء 🌙', 'اقفلي يومك بالأذكار قبل ما تنامي.', hour, minute);
  }

  try {
    for (const job of jobs) await job();
  } catch (error) {
    await Notifications.cancelAllScheduledNotificationsAsync();
    throw error;
  }
  return jobs.length;
}

export async function cancelAll(): Promise<void> {
  if (Platform.OS === 'web') return;
  await Notifications.cancelAllScheduledNotificationsAsync();
}
