import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import type { Message } from "@/lib/types";

export function useChat(friendId: string | null) {
  const userId = useAuthStore((s) => s.session?.user.id);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchMessages = useCallback(async () => {
    if (!userId || !friendId) return;
    setLoading(true);
    const { data } = await supabase
      .from("messages")
      .select("*")
      .or(
        `and(sender_id.eq.${userId},recipient_id.eq.${friendId}),and(sender_id.eq.${friendId},recipient_id.eq.${userId})`
      )
      .order("created_at", { ascending: true });
    setMessages((data as Message[]) ?? []);
    setLoading(false);

    await supabase.from("messages").update({ read: true }).eq("sender_id", friendId).eq("recipient_id", userId);
  }, [userId, friendId]);

  useEffect(() => {
    fetchMessages();
    if (!userId || !friendId) return;

    const channel = supabase
      .channel(`chat-${[userId, friendId].sort().join("-")}-${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, (payload) => {
        const msg = payload.new as Message;
        const belongs =
          (msg.sender_id === userId && msg.recipient_id === friendId) ||
          (msg.sender_id === friendId && msg.recipient_id === userId);
        if (belongs) setMessages((prev) => [...prev, msg]);
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId, friendId, fetchMessages]);

  const sendMessage = async (body: string) => {
    if (!userId || !friendId || !body.trim()) return;
    const optimistic: Message = {
      id: `optimistic-${Date.now()}`,
      sender_id: userId,
      recipient_id: friendId,
      body,
      read: false,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    await supabase.from("messages").insert({ sender_id: userId, recipient_id: friendId, body });
  };

  return { messages, loading, sendMessage };
}
