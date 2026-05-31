import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const requestPermissions = async () => {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
};

export const scheduleReminderNotification = async (reminder) => {
  if (!reminder.due_date) return null;
  
  const date = new Date(reminder.due_date);
  date.setHours(9, 0, 0, 0);
  
  if (date <= new Date()) return null;
  
  // Notif la veille à 18h
  const dayBefore = new Date(date);
  dayBefore.setDate(dayBefore.getDate() - 1);
  dayBefore.setHours(18, 0, 0, 0);
  
  if (dayBefore > new Date()) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🐾 Rappel demain !',
        body: reminder.title,
        sound: true,
      },
      trigger: { date: dayBefore },
    });
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '🐾 Rappel santé',
      body: reminder.title,
      sound: true,
    },
    trigger: { date },
  });
  
  return id;
};

export const cancelNotification = async (notificationId) => {
  if (notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }
};

export const sendTestNotification = async () => {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🐾 Test PawStory',
      body: 'Les notifications fonctionnent !',
      sound: true,
    },
    trigger: { seconds: 5 },
  });
};
