import { AnimatePresence, motion } from "framer-motion";
import { X, UserPlus, MessageSquare, Bell } from "lucide-react";
import { format } from "date-fns";
import { useUIStore } from "@/store/uiStore";
import { useNotifications } from "@/hooks/useNotifications";
import { useFriends } from "@/hooks/useFriends";
import { EmptyState } from "@/components/ui/Primitives";

export function NotificationsPanel() {
  const open = useUIStore((s) => s.notificationsOpen);
  const close = useUIStore((s) => s.closeNotifications);
  const { notifications, markRead } = useNotifications();
  const { incoming, respondToRequest } = useFriends();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed right-0 top-0 h-screen w-[360px] glass-panel shadow-2xl z-40 flex flex-col"
          initial={{ x: 360 }}
          animate={{ x: 0 }}
          exit={{ x: 360 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          <div className="flex items-center justify-between h-16 px-4 border-b border-border shrink-0">
            <span className="text-sm font-semibold">Notifications</span>
            <button onClick={close} className="text-text-secondary hover:text-text-primary">
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {notifications.length === 0 ? (
              <EmptyState
                icon={<Bell size={22} />}
                title="No notifications yet"
                description="Friend requests and messages will show up here."
              />
            ) : (
              <ul className="divide-y divide-border">
                {notifications.map((n) => {
                  const relatedRequest =
                    n.type === "friend_request" ? incoming.find((i) => i.profile.id === n.payload?.from) : undefined;
                  return (
                    <li
                      key={n.id}
                      onClick={() => markRead(n.id)}
                      className={`p-4 cursor-pointer hover:bg-surface transition-colors ${!n.read ? "bg-surface/40" : ""}`}
                    >
                      <div className="flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-surface-elevated flex items-center justify-center text-accent shrink-0">
                          {n.type === "friend_request" || n.type === "friend_accept" ? (
                            <UserPlus size={15} />
                          ) : (
                            <MessageSquare size={15} />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm text-text-primary">
                            {n.type === "friend_request" && `${relatedRequest?.profile.username ?? "Someone"} sent you a friend request`}
                            {n.type === "friend_accept" && "Your friend request was accepted"}
                            {n.type === "message" && "New message"}
                            {n.type === "system" && "System notification"}
                          </div>
                          <div className="text-xs text-text-muted mt-0.5">
                            {format(new Date(n.created_at), "MMM d, h:mm a")}
                          </div>
                          {relatedRequest && (
                            <div className="flex gap-2 mt-2">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  respondToRequest(relatedRequest.friendship.id, true);
                                }}
                                className="text-xs font-medium bg-accent hover:bg-accent-hover text-white px-3 py-1 rounded-md transition-colors"
                              >
                                Accept
                              </button>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  respondToRequest(relatedRequest.friendship.id, false);
                                }}
                                className="text-xs font-medium bg-surface-elevated hover:bg-[#2a2a2a] px-3 py-1 rounded-md transition-colors"
                              >
                                Decline
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
