import { route } from "@/server/http";
import { requireUser } from "@/server/session";
import { listNotifications } from "@/server/services/notifications";

/** `?unread=1` for unread only, `?limit=n` (max 100). Always includes `unreadCount`. */
export const GET = route(async (req) => {
  const user = await requireUser();
  const params = req.nextUrl.searchParams;
  const limit = Math.min(100, Math.max(1, Number(params.get("limit")) || 50));
  return listNotifications(user.id, { unreadOnly: params.get("unread") === "1", limit });
});
