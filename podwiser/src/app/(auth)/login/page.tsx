"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { AuthLayout, OrDivider, SocialButtons } from "@/components/auth";
import { Button, Input, LogoMark } from "@/components/ui";
import { useSession } from "@/lib/store";

export default function Login() {
  const router = useRouter();
  const signIn = useSession((s) => s.signIn);
  const [show, setShow] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const done = () => {
    signIn(email || undefined);
    router.push("/home");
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
          done();
        }}
      >
        <Input type="email" autoComplete="email" placeholder="Email address" aria-label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <div className="relative">
          <Input type={show ? "text" : "password"} autoComplete="current-password" placeholder="Password" aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} required className="pr-12" />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-muted">
            {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
        <div className="text-right">
          <Link href="/reset-password" className="text-sm font-semibold text-brand">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" block size="lg">
          Log In
        </Button>
      </form>
      <OrDivider />
      <SocialButtons onDone={done} />
      <p className="mt-6 text-center text-sm text-muted">
        Don&apos;t have an account?{" "}
        <Link href="/signup" className="font-semibold text-brand">
          Sign up
        </Link>
      </p>
    </AuthLayout>
  );
}
