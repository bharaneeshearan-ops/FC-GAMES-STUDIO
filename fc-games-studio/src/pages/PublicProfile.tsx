import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { MessageSquare, UserPlus, UserMinus } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { useFriends } from "@/hooks/useFriends";
import { useUIStore } from "@/store/uiStore";
import { Card, Avatar } from "@/components/ui/Primitives";
import { Button } from "@/components/ui/Button";
import type { Profile } from "@/lib/types";

export default function PublicProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const myId = useAuthStore((s) => s.session?.user.id);
  const { accepted, outgoing, sendRequest, cancelOrRemove } = useFriends();
  const openChat = useUIStore((s) => s.openChat);
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    if (!userId) return;
    if (userId === myId) {
      navigate("/profile", { replace: true });
      return;
    }
    supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .single()
      .then(({ data }) => setProfile(data as Profile));
  }, [userId, myId, navigate]);

  if (!profile) return <div className="px-8 py-8 text-sm text-text-muted">Loading profile...</div>;

  const friendship = accepted.find((f) => f.profile.id === userId);
  const pendingOutgoing = outgoing.find((f) => f.profile.id === userId);

  return (
    <div className="max-w-3xl mx-auto px-8 py-8">
      <Card className="p-6">
        <div className="flex items-center gap-6">
          <Avatar url={profile.avatar_url} name={profile.username} size={88} status={profile.status} />
          <div className="flex-1">
            <h1 className="text-lg font-bold">{profile.username}</h1>
            <p className="text-xs text-text-muted mb-1">Joined {format(new Date(profile.created_at), "MMMM yyyy")}</p>
            {profile.status_message && <p className="text-sm text-text-secondary">{profile.status_message}</p>}
          </div>

          <div className="flex gap-2">
            {friendship ? (
              <>
                <Button size="sm" onClick={() => openChat(profile.id)}>
                  <MessageSquare size={14} /> Chat
                </Button>
                <Button size="sm" variant="secondary" onClick={() => cancelOrRemove(friendship.friendship.id)}>
                  <UserMinus size={14} />
                </Button>
              </>
            ) : pendingOutgoing ? (
              <Button size="sm" variant="secondary" disabled>
                Request sent
              </Button>
            ) : (
              <Button size="sm" onClick={() => sendRequest(profile.username)}>
                <UserPlus size={14} /> Add friend
              </Button>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
