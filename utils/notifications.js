// Beta safety: the local demonstration must not schedule actual notifications for fictional reminders.
export async function requestPermissions(){return false;}
export async function notificationPermission(){return false;}
export async function clearAllHealthNotifications(){}
export async function syncHealthNotifications(){return {available:false,scheduled:0};}
export async function cancelReminderNotifications(){}
export async function pauseAnimalNotifications(){}
