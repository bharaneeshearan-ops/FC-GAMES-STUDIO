import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Send } from "lucide-react";
import { useUIStore } from "@/store/uiStore";
import { useChat } from "@/hooks/useChat";
import { useAuthStore } from "@/store/authStore";
import { useFriends } from "@/hooks/useFriends";
import { Avatar } from "@/components/ui/Primitives";
import { format } from "date-fns";

export function ChatPanel() {
  const activeChatUserId = useUIStore((s) => s.activeChatUserId);
  const closeChat = useUIStore((s) => s.closeChat);
  const { messages, sendMessage } = useChat(activeChatUserId);
  const userId = useAuthStore((s) => s.session?.user.id);
  const { accepted } = useFriends();
  const [draft, setDraft] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  const friend = accepted.find((f) => f.profile.id === activeChatUserId)?.profile;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function onSend(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    sendMessage(draft);
    setDraft("");
  }

  return (
    <AnimatePresence>
      {activeChatUserId && (
        <motion.div
          className="fixed right-0 top-0 h-screen w-[360px] glass-panel shadow-2xl z-40 flex flex-col"
          initial={{ x: 360 }}
          animate={{ x: 0 }}
          exit={{ x: 360 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
        >
          <div className="flex items-center gap-3 h-16 px-4 border-b border-border shrink-0">
            <Avatar url={friend?.avatar_url} name={friend?.username ?? "?"} size={32} status={friend?.status} />
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold truncate">{friend?.username ?? "Chat"}</div>
              <div className="text-xs text-text-muted capitalize">{friend?.status?.replace("_", " ")}</div>
            </div>
            <button onClick={closeChat} className="text-text-secondary hover:text-text-primary">
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
            {messages.map((m) => {
              const mine = m.sender_id === userId;
              return (
                <div key={m.id} className={mine ? "flex justify-end" : "flex justify-start"}>
                  <div
                    className={
                      mine
                        ? "bg-accent text-white rounded-2xl rounded-br-sm px-3.5 py-2 max-w-[75%] text-sm"
                        : "bg-surface-elevated text-text-primary rounded-2xl rounded-bl-sm px-3.5 py-2 max-w-[75%] text-sm"
                    }
                  >
                    <div>{m.body}</div>
                    <div className={mine ? "text-[10px] text-white/70 mt-0.5" : "text-[10px] text-text-muted mt-0.5"}>
                      {format(new Date(m.created_at), "h:mm a")}
                    </div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <form onSubmit={onSend} className="p-3 border-t border-border flex items-center gap-2 shrink-0">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Message..."
              className="flex-1 bg-surface border border-border rounded-full px-4 py-2 text-sm placeholder:text-text-muted focus:outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="w-9 h-9 rounded-full bg-accent hover:bg-accent-hover flex items-center justify-center text-white shrink-0 transition-colors duration-hover"
              aria-label="Send"
            >
              <Send size={15} />
            </button>
          </form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
