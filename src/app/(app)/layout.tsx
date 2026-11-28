import { Suspense, ViewTransition } from "react";
import { connection } from "next/server";
import { Logo } from "@/components/shared/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { NavLinks, StaticNavLinks } from "@/components/layout/nav-links";
import { NotificationBell } from "@/components/layout/notification-bell";
import { UserMenu } from "@/components/layout/user-menu";
import { requirePageUser } from "@/server/session";
import { listNotifications } from "@/server/services/notifications";

/** Everything in the header that depends on who is signed in. Streams in behind a skeleton. */
async function HeaderSession() {
  await connection();
  const user = await requirePageUser();
  const notifications = await listNotifications(user.id, { limit: 6 });
  return (
    <>
      <div className="min-w-0 flex-1">
        <NavLinks isAdmin={user.role === "ADMIN"} />
      </div>
      <NotificationBell initial={notifications} now={new Date().toISOString()} />
      <UserMenu user={user} />
    </>
  );
}

function HeaderSessionFallback() {
  return (
    <>
      <div className="min-w-0 flex-1">
        <StaticNavLinks isAdmin={false} />
      </div>
      <Skeleton className="size-8 rounded-lg" />
      <Skeleton className="size-8 rounded-full" />
    </>
  );
}

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header
        style={{ viewTransitionName: "site-header" }}
        className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur-md backdrop-saturate-150"
      >
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
          <Logo href="/dashboard" className="max-sm:[&>span]:hidden" />
          <Suspense fallback={<HeaderSessionFallback />}>
            <HeaderSession />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-8 pb-20 sm:px-6 sm:pt-10">
        {/* Route changes crossfade with a small rise; the header above stays put. */}
        <ViewTransition default="page">{children}</ViewTransition>
      </main>
    </div>
  );
}
