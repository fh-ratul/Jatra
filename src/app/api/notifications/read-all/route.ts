import { route } from "@/server/http";
import { requireUser } from "@/server/session";
import { markAllNotificationsRead } from "@/server/services/notifications";

export const POST = route(async () => {
  const user = await requireUser();
  return markAllNotificationsRead(user.id);
});
