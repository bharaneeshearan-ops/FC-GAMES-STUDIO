import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { DesktopDownloadButtons } from "@/components/ui/DesktopDownloadButtons";

export default function Login() {
  const signIn = useAuthStore((s) => s.signIn);
  const authNotice = useAuthStore((s) => s.authNotice);
  const clearAuthNotice = useAuthStore((s) => s.clearAuthNotice);
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    clearAuthNotice();
    setLoading(true);
    const { error } = await signIn(email, password);
    setLoading(false);
    if (error) setError(error);
    else navigate("/home");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-primary px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Logo size={48} className="mb-3" />
          <h1 className="text-xl font-bold tracking-tight">FC GAMES</h1>
          <p className="text-[10px] font-semibold tracking-[0.2em] text-accent uppercase mt-0.5">Fight Club Games</p>
          <p className="text-sm text-text-secondary mt-2">Sign in to your library</p>
        </div>

        {authNotice && (
          <div className="mb-4 text-sm text-status-dnd bg-status-dnd/10 border border-status-dnd/30 rounded-lg px-3.5 py-2.5">
            {authNotice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 bg-surface border border-border rounded-card p-6">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <Label htmlFor="password">Password</Label>
              <Link to="/forgot-password" className="text-xs text-accent hover:text-accent-hover">
                Forgot password?
              </Link>
            </div>
            <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>

          {error && <p className="text-sm text-status-dnd">{error}</p>}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <p className="text-center text-sm text-text-secondary mt-5">
          Don't have an account?{" "}
          <Link to="/register" className="text-accent hover:text-accent-hover font-medium">
            Create one
          </Link>
        </p>

        <DesktopDownloadButtons />
      </div>
    </div>
  );
}