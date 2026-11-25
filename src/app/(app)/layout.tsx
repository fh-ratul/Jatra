import { Suspense } from "react";
import { connection } from "next/server";
import { Logo } from "@/components/shared/logo";
import { Skeleton } from "@/components/ui/skeleton";
import { NavLinks, StaticNavLinks } from "@/components/layout/nav-links";
import { NotificationBell } from "@/components/layout/notification-bell";
import { UserMenu } from "@/components/layout/user-menu";
import { getSampleCurrentUser, getSampleNotifications } from "@/lib/sample-data";

/** Everything in the header that depends on who is signed in. Streams in behind a skeleton. */
async function HeaderSession() {
  await connection();
  // Phase 2: session user; Phase 6: real notifications.
  const user = getSampleCurrentUser();
  const notifications = getSampleNotifications();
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
      <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4 sm:px-6">
          <Logo href="/dashboard" />
          <Suspense fallback={<HeaderSessionFallback />}>
            <HeaderSession />
          </Suspense>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
