import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { NotificationList } from "@/components/notifications/notification-list";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePageUser } from "@/server/session";
import { listNotifications } from "@/server/services/notifications";

export const metadata: Metadata = { title: "Notifications" };

async function Notifications() {
  await connection();
  const user = await requirePageUser();
  const { items } = await listNotifications(user.id, { limit: 100 });
  return <NotificationList initial={items} now={new Date().toISOString()} />;
}

export default function NotificationsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader title="Notifications" description="Updates from all your trips" />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" />}>
        <Notifications />
      </Suspense>
    </div>
  );
}
