export function formatInboxCount(unreadCount: number, waitingCount: number): string {
  const unread = `${unreadCount} unread`;
  const waiting = `${waitingCount} waiting for you`;
  if (waitingCount === 0) return unread;
  return unreadCount === 0 ? waiting : `${unread}, ${waiting}`;
}
