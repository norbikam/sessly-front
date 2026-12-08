export type NotificationReadState = {
  read_at?: string | null;
};

/** True only when the list has at least one notification the reader has not opened. */
export function showMarkAllNotifications(items: readonly NotificationReadState[]): boolean {
  return items.some((item) => !item.read_at);
}
