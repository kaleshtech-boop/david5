import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { pageHead } from "@/lib/factory/data";

export const Route = createFileRoute("/auth")({
  head: () => pageHead("Administrator Sign In", "Secure administrator access to FactoryGuard AI."),
  component: AuthPage,
});
function AuthPage() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  async function signIn(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);
    const normalized = username.trim().toLowerCase();
    if (!/^[a-z0-9._-]+$/.test(normalized)) {
      setError("Enter a valid administrator username.");
      setLoading(false);
      return;
    }
    const { error: authError } = await supabase.auth.signInWithPassword({
      email: `${normalized}@factoryguard.local`,
      password,
    });
    setLoading(false);
    if (authError) {
      setError("Username or password is incorrect.");
      return;
    }
    await navigate({ to: "/" });
  }
  return (
    <main className="min-h-screen bg-background flex items-center justify-center p-5">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-3 mb-8 justify-center">
          <div className="brand-mark"><ShieldCheck size={25} /></div>
          <div>
            <h1 className="text-xl font-semibold">FactoryGuard <span className="text-primary">AI</span></h1>
            <p className="text-[10px] text-muted-foreground mt-1">DAVID ASSOCIATES · SECURE CONTROL ROOM</p>
          </div>
        </div>
        <section className="bg-card border border-border rounded-lg p-6 shadow-2xl">
          <h2 className="text-lg font-medium">Administrator sign in</h2>
          <p className="text-xs text-muted-foreground mt-2 mb-6">Authorized personnel only. Activity is protected by your server permissions.</p>
          <form onSubmit={signIn} className="space-y-4">
            <label className="block">
              <span className="field-label">Username</span>
              <div className="relative">
                <UserRound className="absolute left-3 top-3 text-muted-foreground" size={15} />
                <input className="field pl-10 h-11" name="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
              </div>
            </label>
            <label className="block">
              <span className="field-label">Password</span>
              <div className="relative">
                <LockKeyhole className="absolute left-3 top-3 text-muted-foreground" size={15} />
                <input className="field pl-10 h-11" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
            </label>
            {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
            <Button className="w-full h-11" disabled={loading} type="submit">
              <LockKeyhole />{loading ? "Signing in…" : "Sign in securely"}
            </Button>
          </form>
          <p className="text-[10px] text-muted-foreground mt-5 leading-5">This username-only installation does not provide email password recovery. Contact your system owner if access is lost.</p>
        </section>
        <p className="text-center text-[10px] text-muted-foreground mt-6">Powered by <a className="text-primary hover:underline" href="https://kvid.shop/" target="_blank" rel="noreferrer">Kvid NextGen Tech</a></p>
      </div>
    </main>
  );
}
