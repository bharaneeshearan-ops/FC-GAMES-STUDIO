import { NavLink } from "react-router-dom";
import { Home, Library, Users, Settings, ChevronsLeft, Heart, Store, ShieldCheck, ShoppingCart } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { cn } from "@/lib/cn";
import { useUIStore } from "@/store/uiStore";
import { useFriends } from "@/hooks/useFriends";
import { useCart } from "@/hooks/useCart";
import { Avatar, StatusDot } from "@/components/ui/Primitives";
import { useAuthStore } from "@/store/authStore";
import { useState } from "react";
import type { PresenceStatus } from "@/lib/types";

const navItems = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/library", label: "Library", icon: Library },
  { to: "/wishlist", label: "Wishlist", icon: Heart },
  { to: "/store", label: "Store", icon: Store },
];

const statusOptions: { value: PresenceStatus; label: string }[] = [
  { value: "online", label: "Online" },
  { value: "away", label: "Away" },
  { value: "dnd", label: "Do Not Disturb" },
  { value: "invisible", label: "Invisible" },
];

export function Sidebar() {
  const collapsed = useUIStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useUIStore((s) => s.toggleSidebar);
  const { incoming } = useFriends();
  const { items: cartItems } = useCart();
  const { profile, setManualStatus, signOut } = useAuthStore();
  const [statusMenuOpen, setStatusMenuOpen] = useState(false);

  return (
    <aside
      className={cn(
        "flex flex-col h-screen bg-bg-secondary border-r border-border transition-[width] duration-route shrink-0",
        collapsed ? "w-16" : "w-60"
      )}
    >
      <div className="flex items-center gap-2 px-4 h-16 border-b border-border">
        <Logo size={32} />
        {!collapsed && <span className="font-bold tracking-tight text-[15px]">FC GAMES</span>}
      </div>

      <nav className="flex-1 px-2 py-4 space-y-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-hover",
                isActive
                  ? "bg-accent/15 text-accent"
                  : "text-text-secondary hover:text-text-primary hover:bg-surface"
              )
            }
          >
            <Icon size={18} className="shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
        <NavLink
          to="/cart"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-hover relative",
              isActive ? "bg-accent/15 text-accent" : "text-text-secondary hover:text-text-primary hover:bg-surface"
            )
          }
        >
          <ShoppingCart size={18} className="shrink-0" />
          {!collapsed && <span>Cart</span>}
          {cartItems.length > 0 && (
            <span className="ml-auto bg-accent text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
              {cartItems.length}
            </span>
          )}
        </NavLink>
        <NavLink
          to="/friends"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-hover relative",
              isActive ? "bg-accent/15 text-accent" : "text-text-secondary hover:text-text-primary hover:bg-surface"
            )
          }
        >
          <Users size={18} className="shrink-0" />
          {!collapsed && <span>Friends</span>}
          {incoming.length > 0 && (
            <span className="ml-auto bg-accent text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
              {incoming.length}
            </span>
          )}
        </NavLink>
      </nav>

      <div className="px-2 pb-2 space-y-1">
        {profile?.role === "admin" && (
          <NavLink
            to="/admin"
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-hover",
                isActive ? "bg-accent/15 text-accent" : "text-text-secondary hover:text-text-primary hover:bg-surface"
              )
            }
          >
            <ShieldCheck size={18} className="shrink-0" />
            {!collapsed && <span>Admin</span>}
          </NavLink>
        )}
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-hover",
              isActive ? "bg-accent/15 text-accent" : "text-text-secondary hover:text-text-primary hover:bg-surface"
            )
          }
        >
          <Settings size={18} className="shrink-0" />
          {!collapsed && <span>Settings</span>}
        </NavLink>
      </div>

      <div className="relative border-t border-border p-3">
        <button
          onClick={() => setStatusMenuOpen((o) => !o)}
          className="flex items-center gap-2.5 w-full hover:bg-surface rounded-lg p-1.5 transition-colors duration-hover"
        >
          <Avatar url={profile?.avatar_url} name={profile?.username ?? "?"} size={32} status={profile?.status} />
          {!collapsed && (
            <div className="text-left overflow-hidden">
              <div className="text-sm font-medium truncate">{profile?.username}</div>
              <div className="text-xs text-text-muted truncate capitalize">
                {profile?.status?.replace("_", " ") ?? "offline"}
              </div>
            </div>
          )}
        </button>

        {statusMenuOpen && (
          <div className="absolute bottom-full left-3 mb-2 w-48 bg-surface-elevated border border-border rounded-lg shadow-xl overflow-hidden z-20">
            {statusOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => {
                  setManualStatus(opt.value);
                  setStatusMenuOpen(false);
                }}
                className="flex items-center gap-2 w-full px-3 py-2 text-sm text-left hover:bg-surface transition-colors"
              >
                <StatusDot status={opt.value} />
                {opt.label}
              </button>
            ))}
            <button
              onClick={signOut}
              className="w-full px-3 py-2 text-sm text-left text-status-dnd hover:bg-surface transition-colors border-t border-border"
            >
              Log out
            </button>
          </div>
        )}
      </div>

      <button
        onClick={toggleSidebar}
        className="absolute top-4 -right-3 w-6 h-6 rounded-full bg-surface-elevated border border-border flex items-center justify-center text-text-muted hover:text-text-primary"
        style={{ marginLeft: collapsed ? 64 : 240 }}
      >
        <ChevronsLeft size={12} className={cn("transition-transform duration-route", collapsed && "rotate-180")} />
      </button>
    </aside>
  );
}