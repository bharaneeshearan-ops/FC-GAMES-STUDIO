import { useState } from "react";
import { UserPlus, Users } from "lucide-react";
import { useFriends } from "@/hooks/useFriends";
import { useUIStore } from "@/store/uiStore";
import { FriendRow } from "@/components/friends/FriendRow";
import { EmptyState } from "@/components/ui/Primitives";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

const tabs = ["All Friends", "Online", "Pending", "Add Friend"] as const;
type Tab = (typeof tabs)[number];

export default function Friends() {
  const [tab, setTab] = useState<Tab>("All Friends");
  const { accepted, incoming, outgoing, sendRequest, respondToRequest, cancelOrRemove } = useFriends();
  const openChat = useUIStore((s) => s.openChat);
  const [addValue, setAddValue] = useState("");
  const [addError, setAddError] = useState<string | null>(null);
  const [addSuccess, setAddSuccess] = useState(false);

  const online = accepted.filter((f) => f.profile.status !== "offline" && f.profile.status !== "invisible");

  async function handleSendRequest(e: React.FormEvent) {
    e.preventDefault();
    setAddError(null);
    setAddSuccess(false);
    const error = await sendRequest(addValue.trim());
    if (error) setAddError(error);
    else {
      setAddSuccess(true);
      setAddValue("");
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-8 py-8">
      <h1 className="text-2xl font-bold tracking-tight mb-6">Friends</h1>

      <div className="flex items-center gap-1 border-b border-border mb-6">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors",
              tab === t ? "border-accent text-text-primary" : "border-transparent text-text-secondary hover:text-text-primary"
            )}
          >
            {t}
            {t === "Pending" && incoming.length > 0 && (
              <span className="ml-1.5 text-[10px] font-bold bg-accent text-white rounded-full px-1.5 py-0.5">
                {incoming.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "All Friends" &&
        (accepted.length === 0 ? (
          <EmptyState icon={<Users size={22} />} title="No friends yet" description="Search for a username to send your first friend request." />
        ) : (
          <div className="space-y-1">
            {accepted.map((f) => (
              <FriendRow
                key={f.friendship.id}
                profile={f.profile}
                variant="friend"
                onChat={() => openChat(f.profile.id)}
                onRemove={() => cancelOrRemove(f.friendship.id)}
              />
            ))}
          </div>
        ))}

      {tab === "Online" &&
        (online.length === 0 ? (
          <EmptyState icon={<Users size={22} />} title="No one's online" description="Check back later, or start a chat with an offline friend." />
        ) : (
          <div className="space-y-1">
            {online.map((f) => (
              <FriendRow
                key={f.friendship.id}
                profile={f.profile}
                variant="friend"
                onChat={() => openChat(f.profile.id)}
                onRemove={() => cancelOrRemove(f.friendship.id)}
              />
            ))}
          </div>
        ))}

      {tab === "Pending" && (
        <div className="space-y-6">
          {incoming.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-2 px-3">Incoming</h3>
              <div className="space-y-1">
                {incoming.map((f) => (
                  <FriendRow
                    key={f.friendship.id}
                    profile={f.profile}
                    variant="incoming"
                    onAccept={() => respondToRequest(f.friendship.id, true)}
                    onDecline={() => respondToRequest(f.friendship.id, false)}
                  />
                ))}
              </div>
            </div>
          )}
          {outgoing.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold text-text-muted uppercase tracking-wide mb-2 px-3">Sent</h3>
              <div className="space-y-1">
                {outgoing.map((f) => (
                  <FriendRow key={f.friendship.id} profile={f.profile} variant="outgoing" onRemove={() => cancelOrRemove(f.friendship.id)} />
                ))}
              </div>
            </div>
          )}
          {incoming.length === 0 && outgoing.length === 0 && (
            <EmptyState icon={<Users size={22} />} title="No pending requests" description="Requests you send or receive will show up here." />
          )}
        </div>
      )}

      {tab === "Add Friend" && (
        <form onSubmit={handleSendRequest} className="max-w-sm">
          <label className="block text-xs font-medium text-text-secondary mb-1.5">Username</label>
          <div className="flex gap-2">
            <Input value={addValue} onChange={(e) => setAddValue(e.target.value)} placeholder="Enter a username" required />
            <Button type="submit">
              <UserPlus size={15} /> Add
            </Button>
          </div>
          {addError && <p className="text-sm text-status-dnd mt-2">{addError}</p>}
          {addSuccess && <p className="text-sm text-status-online mt-2">Friend request sent.</p>}
        </form>
      )}
    </div>
  );
}
