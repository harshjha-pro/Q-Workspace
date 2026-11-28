"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { AuthLayout, OrDivider, SocialButtons } from "@/components/auth";
import { Button, Input, LogoMark } from "@/components/ui";
import { useSession, useUI } from "@/lib/store";

export default function Login() {
  const router = useRouter();
  const signIn = useSession((s) => s.signIn);
  const toast = useUI((s) => s.toast);
  const [show, setShow] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }) });
      const data = (await res.json()) as { ok: boolean; error?: string; user?: { username: string; name: string } };
      if (data.ok && data.user) {
        signIn(data.user);
        router.push("/home");
      } else {
        setError(data.error ?? "Incorrect username or password");
      }
    } catch {
      setError("Can't reach Podwiser. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <div className="flex flex-col items-center text-center">
        <LogoMark className="h-14" />
        <p className="mt-1 text-2xl font-extrabold">Podwiser</p>
        <h1 className="mt-6 text-2xl font-bold">Welcome Back</h1>
        <p className="mt-1 text-muted">Log in to continue your learning journey</p>
      </div>
      <form
        className="mt-8 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <Input
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Username"
          aria-label="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          aria-invalid={!!error}
          required
        />
        <div className="relative">
          <Input type={show ? "text" : "password"} autoComplete="current-password" placeholder="Password" aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={!!error} required className="pr-12" />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted">
            {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        {error && (
          <p role="alert" className="flex items-center gap-2 rounded-xl bg-danger-soft px-3 py-2.5 text-sm font-medium text-danger">
            <AlertCircle className="h-4.5 w-4.5 shrink-0" /> {error}
          </p>
        )}
        <div className="text-right">
          <Link href="/reset-password" className="text-sm font-semibold text-brand">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" block size="lg" disabled={busy || !username || !password}>
          {busy ? "Logging in…" : "Log In"}
        </Button>
      </form>
      <OrDivider />
      <SocialButtons onDone={() => toast("Google and Apple sign-in arrive with M2. Use your username for now.")} />
      <p className="mt-6 text-center text-sm text-muted">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-semibold text-brand">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
}
