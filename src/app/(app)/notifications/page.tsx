import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { NotificationList } from "@/components/notifications/notification-list";
import { Skeleton } from "@/components/ui/skeleton";
import { getSampleNotifications } from "@/lib/sample-data";

export const metadata: Metadata = { title: "Notifications" };

async function Notifications() {
  await connection();
  // Phase 6: notifications service for the session user.
  const notifications = getSampleNotifications();
  return <NotificationList initial={notifications} now={new Date().toISOString()} />;
}

export default function NotificationsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <PageHeader title="Notifications" description="Updates from all your trips." />
      <Suspense fallback={<Skeleton className="h-96 w-full rounded-xl" />}>
        <Notifications />
      </Suspense>
    </div>
  );
}
