import { MessageSquare, UserMinus, Check, X } from "lucide-react";
import { Avatar } from "@/components/ui/Primitives";
import type { Profile } from "@/lib/types";

export function FriendRow({
  profile,
  variant,
  onChat,
  onRemove,
  onAccept,
  onDecline,
}: {
  profile: Profile;
  variant: "friend" | "incoming" | "outgoing";
  onChat?: () => void;
  onRemove?: () => void;
  onAccept?: () => void;
  onDecline?: () => void;
}) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-lg hover:bg-surface transition-colors">
      <Avatar url={profile.avatar_url} name={profile.username} size={40} status={profile.status} />
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{profile.username}</div>
        <div className="text-xs text-text-muted truncate capitalize">
          {profile.status === "in_game" && profile.in_game_name
            ? `In-Game: ${profile.in_game_name}`
            : profile.status?.replace("_", " ")}
        </div>
      </div>

      {variant === "friend" && (
        <div className="flex items-center gap-1">
          <button onClick={onChat} className="p-2 text-text-secondary hover:text-accent transition-colors" aria-label="Chat">
            <MessageSquare size={16} />
          </button>
          <button onClick={onRemove} className="p-2 text-text-secondary hover:text-status-dnd transition-colors" aria-label="Remove friend">
            <UserMinus size={16} />
          </button>
        </div>
      )}

      {variant === "incoming" && (
        <div className="flex items-center gap-1.5">
          <button
            onClick={onAccept}
            className="w-8 h-8 rounded-full bg-status-online/15 text-status-online hover:bg-status-online/25 flex items-center justify-center transition-colors"
            aria-label="Accept"
          >
            <Check size={15} />
          </button>
          <button
            onClick={onDecline}
            className="w-8 h-8 rounded-full bg-status-dnd/15 text-status-dnd hover:bg-status-dnd/25 flex items-center justify-center transition-colors"
            aria-label="Decline"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {variant === "outgoing" && (
        <button onClick={onRemove} className="text-xs text-text-muted hover:text-status-dnd transition-colors">
          Cancel
        </button>
      )}
    </div>
  );
}
