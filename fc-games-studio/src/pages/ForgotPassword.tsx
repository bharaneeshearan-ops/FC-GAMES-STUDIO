import { useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { Input, Label } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/login`,
    });
    setLoading(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-primary px-4">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <Logo size={48} className="mb-3" />
          <p className="text-[10px] font-semibold tracking-[0.2em] text-accent uppercase">Fight Club Games</p>
          <h1 className="text-xl font-bold tracking-tight mt-0.5">RESET PASSWORD</h1>
          <p className="text-sm text-text-secondary mt-1 text-center">
            We'll email you a link to reset your password.
          </p>
        </div>

        <div className="bg-surface border border-border rounded-card p-6">
          {sent ? (
            <p className="text-sm text-status-online text-center">
              Check your inbox for a password reset link.
            </p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
              </div>
              {error && <p className="text-sm text-status-dnd">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Sending..." : "Send reset link"}
              </Button>
            </form>
          )}
        </div>

        <p className="text-center text-sm text-text-secondary mt-5">
          <Link to="/login" className="text-accent hover:text-accent-hover font-medium">
            Back to sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
