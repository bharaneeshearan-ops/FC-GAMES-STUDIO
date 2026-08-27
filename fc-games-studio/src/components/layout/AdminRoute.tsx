import { Navigate } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";

export function AdminRoute({ children }: { children: React.ReactNode }) {
  const profile = useAuthStore((s) => s.profile);

  // Row Level Security is the real enforcement here (every admin query/mutation checks
  // is_admin() server-side) — this guard just keeps non-admins from seeing the screen.
  if (profile && profile.role !== "admin") return <Navigate to="/home" replace />;
  return <>{children}</>;
}