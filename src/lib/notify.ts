export type Permission = NotificationPermission | 'unsupported';

export function currentPermission(): Permission {
  return 'Notification' in window ? Notification.permission : 'unsupported';
}

export async function requestPermission(): Promise<Permission> {
  if (!('Notification' in window)) return 'unsupported';
  return Notification.requestPermission();
}

export function notifyDone(): void {
  if (currentPermission() !== 'granted') return;
  new Notification('You can go home', {
    body: "You've reached today's target.",
    tag: 'work-timer-done',
    requireInteraction: true,
  });
}
