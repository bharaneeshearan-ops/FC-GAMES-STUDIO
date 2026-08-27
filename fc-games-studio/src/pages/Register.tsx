import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, X } from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { supabase } from "@/lib/supabase";
import { Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { DesktopDownloadButtons } from "@/components/ui/DesktopDownloadButtons";

export default function Register() {
  const signUp = useAuthStore((s) => s.signUp);
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [usernameAvailable, setUsernameAvailable] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (username.trim().length < 3) {
      setUsernameAvailable(null);
      return;
    }
    setChecking(true);
    const timeout = setTimeout(async () => {
      const { data } = await supabase.from("profiles").select("id").eq("username", username.trim()).maybeSingle();
      setUsernameAvailable(!data);
      setChecking(false);
    }, 400);
    return () => clearTimeout(timeout);
  }, [username]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (usernameAvailable === false) {
      setError("That username is already taken");
      return;
    }
    setLoading(true);
    const { error } = await signUp(email, password, username.trim());
    setLoading(false);
    if (error) setError(error);
    else navigate("/home");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-primary px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Logo size={48} className="mb-3" />
          <p className="text-[10px] font-semibold tracking-[0.2em] text-accent uppercase">Fight Club Games</p>
          <h1 className="text-xl font-bold tracking-tight mt-0.5">CREATE YOUR ACCOUNT</h1>
          <p className="text-sm text-text-secondary mt-1">Join FC Games Studio</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 bg-surface border border-border rounded-card p-6">
          <div>
            <Label htmlFor="username">Username</Label>
            <div className="relative">
              <Input
                id="username"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/\s/g, ""))}
                required
                minLength={3}
                autoFocus
              />
              {username.trim().length >= 3 && !checking && usernameAvailable !== null && (
                <span className="absolute right-3 top-1/2 -translate-y-1/2">
                  {usernameAvailable ? (
                    <Check size={16} className="text-status-online" />
                  ) : (
                    <X size={16} className="text-status-dnd" />
                  )}
                </span>
              )}
            </div>
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
            />
          </div>

          {error && <p className="text-sm text-status-dnd">{error}</p>}

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Creating account..." : "Create account"}
          </Button>
        </form>

        <p className="text-center text-sm text-text-secondary mt-5">
          Already have an account?{" "}
          <Link to="/login" className="text-accent hover:text-accent-hover font-medium">
            Sign in
          </Link>
        </p>

        <DesktopDownloadButtons />
      </div>
    </div>
  );
}