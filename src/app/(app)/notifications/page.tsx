import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { PageHeader } from "@/components/shared/page-header";
import { NotificationList } from "@/components/notifications/notification-list";
import { Skeleton } from "@/components/ui/skeleton";
import { serverApi } from "@/lib/server-api";
import type { NotificationView } from "@/lib/view-types";

export const metadata: Metadata = { title: "Notifications" };

async function Notifications() {
  await connection();
  const { items } = await serverApi<{ items: NotificationView[] }>("/api/notifications?limit=100");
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
