import "server-only";
import type { NotificationType, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { notFound } from "@/server/http";
import type { NotificationView } from "@/lib/view-types";

type Tx = Prisma.TransactionClient;

/** Write one notification per user, inside the caller's transaction. */
export async function notifyUsers(
  tx: Tx,
  userIds: Iterable<string>,
  notification: { type: NotificationType; message: string; link?: string | null },
) {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return;
  await tx.notification.createMany({
    data: ids.map((userId) => ({ userId, type: notification.type, message: notification.message, link: notification.link ?? null })),
  });
}

/** Everyone on a trip, optionally leaving out the person who caused the event. */
export async function tripMemberIds(tx: Tx, tripId: string, except?: string) {
  const members = await tx.tripMember.findMany({ where: { tripId }, select: { userId: true } });
  return members.map((m) => m.userId).filter((id) => id !== except);
}

export async function listNotifications(userId: string, options: { unreadOnly?: boolean; limit?: number } = {}) {
  const [items, unreadCount] = await Promise.all([
    db.notification.findMany({
      where: { userId, ...(options.unreadOnly ? { read: false } : {}) },
      orderBy: { createdAt: "desc" },
      take: options.limit ?? 50,
    }),
    db.notification.count({ where: { userId, read: false } }),
  ]);
  const views: NotificationView[] = items.map((n) => ({
    id: n.id,
    type: n.type,
    message: n.message,
    link: n.link,
    read: n.read,
    createdAt: n.createdAt.toISOString(),
  }));
  return { items: views, unreadCount };
}

export async function markNotificationRead(userId: string, notificationId: string) {
  const { count } = await db.notification.updateMany({ where: { id: notificationId, userId }, data: { read: true } });
  if (count === 0) throw notFound("Notification not found");
}

export async function markAllNotificationsRead(userId: string) {
  const { count } = await db.notification.updateMany({ where: { userId, read: false }, data: { read: true } });
  return { updated: count };
}
