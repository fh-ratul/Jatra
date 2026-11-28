import { route } from "@/server/http";
import { requireUser } from "@/server/session";
import { markNotificationRead } from "@/server/services/notifications";

export const PATCH = route(async (_req, { params }: RouteContext<"/api/notifications/[id]">) => {
  const { id } = await params;
  const user = await requireUser();
  await markNotificationRead(user.id, id);
  return { read: true };
});
