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

  const dueDate = new Date(reminder.due_date);
  dueDate.setHours(9, 0, 0, 0);

  const now = new Date();
  const secondsUntilDue = Math.floor((dueDate - now) / 1000);
  const secondsUntilDayBefore = secondsUntilDue - 86400 + (18 - 9) * 3600;

  if (secondsUntilDue <= 0) return null;

  // Notif la veille à 18h
  if (secondsUntilDayBefore > 0) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🐾 Rappel demain !',
        body: reminder.title,
        sound: true,
      },
      trigger: { seconds: secondsUntilDayBefore },
    });
  }

  // Notif le jour J à 9h
  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '🐾 Rappel santé',
      body: reminder.title,
      sound: true,
    },
    trigger: { seconds: secondsUntilDue },
  });

  return id;
};

export const cancelNotification = async (notificationId) => {
  if (notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }
};
