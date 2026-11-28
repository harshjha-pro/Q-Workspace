"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthLayout, OrDivider, SocialButtons } from "@/components/auth";
import { Button, Input, LogoMark } from "@/components/ui";
import { useSession } from "@/lib/store";

export default function SignUp() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const signIn = useSession((s) => s.signIn);
  const valid = /^\S+@\S+\.\S+$/.test(email);
  return (
    <AuthLayout>
      <div className="flex flex-col items-center text-center">
        <LogoMark className="h-14" />
        <p className="mt-1 text-2xl font-extrabold">Podwiser</p>
        <h1 className="mt-6 text-2xl font-bold">Create Your Account</h1>
        <p className="mt-1 text-muted">Start your personalized podcast learning journey</p>
      </div>
      <div className="mt-8">
        <SocialButtons
          onDone={() => {
            signIn();
            router.push("/onboarding/interests");
          }}
        />
        <OrDivider />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!valid) return;
            useSession.setState({ email });
            router.push(`/check-email?email=${encodeURIComponent(email)}`);
          }}
          className="space-y-4"
        >
          <Input type="email" autoComplete="email" placeholder="Email address" aria-label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
          <Button type="submit" block size="lg" disabled={!valid}>
            Create Account
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-brand">
            Log in
          </Link>
        </p>
        <p className="mt-6 text-center text-xs text-subtle">By continuing you agree to the Terms and Privacy Policy.</p>
      </div>
    </AuthLayout>
  );
}
