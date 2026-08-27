import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Bell } from "lucide-react";
import { Badge } from "@/components/ui/Primitives";
import { useUIStore } from "@/store/uiStore";
import { useNotifications } from "@/hooks/useNotifications";

export function TopBar() {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const toggleNotifications = useUIStore((s) => s.toggleNotifications);
  const { unreadCount } = useNotifications();

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <header className="h-16 border-b border-border flex items-center gap-4 px-6 shrink-0">
      <form onSubmit={onSearch} className="flex-1 max-w-md relative">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search games or players..."
          className="w-full bg-surface border border-border rounded-lg pl-9 pr-3 py-2 text-sm placeholder:text-text-muted focus:outline-none focus:border-accent transition-colors duration-hover"
        />
      </form>

      <div className="flex-1" />

      <button
        onClick={toggleNotifications}
        className="relative w-9 h-9 flex items-center justify-center rounded-lg text-text-secondary hover:text-text-primary hover:bg-surface transition-colors duration-hover"
        aria-label="Notifications"
      >
        <Bell size={18} />
        {unreadCount > 0 && <Badge className="absolute -top-1 -right-1">{unreadCount}</Badge>}
      </button>
    </header>
  );
}
