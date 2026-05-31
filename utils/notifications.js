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
  const now = new Date();

  if (dueDate <= now) return null;

  const secondsUntilDue = Math.floor((dueDate - now) / 1000);

  const dayBefore = new Date(dueDate);
  dayBefore.setDate(dayBefore.getDate() - 1);
  const secondsUntilDayBefore = Math.floor((dayBefore - now) / 1000);

  if (secondsUntilDayBefore > 0) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🐾 Rappel demain !',
        body: reminder.title,
        sound: true,
      },
      trigger: { type: 'timeInterval', seconds: secondsUntilDayBefore, repeats: false },
    });
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: '🐾 Rappel santé',
      body: reminder.title,
      sound: true,
    },
    trigger: { type: 'timeInterval', seconds: secondsUntilDue, repeats: false },
  });

  return id;
};

export const cancelNotification = async (notificationId) => {
  if (notificationId) {
    await Notifications.cancelScheduledNotificationAsync(notificationId);
  }
};
