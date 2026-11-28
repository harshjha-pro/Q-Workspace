"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MailCheck } from "lucide-react";
import { AuthLayout } from "@/components/auth";
import { Button, Input } from "@/components/ui";

export default function ResetPassword() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  return (
    <AuthLayout>
      <div className="mt-6 flex flex-col items-center text-center">
        <span className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-soft text-brand">
          <MailCheck className="h-10 w-10" />
        </span>
        <h1 className="mt-6 text-2xl font-bold">Reset Your Password</h1>
        <p className="mt-2 text-muted">Enter your email address and we&apos;ll send you a reset link</p>
      </div>
      <form
        className="mt-8 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          router.push(`/check-email?mode=reset&email=${encodeURIComponent(email)}`);
        }}
      >
        <Input type="email" autoComplete="email" placeholder="Email address" aria-label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" block size="lg">
          Send Reset Link
        </Button>
      </form>
      <Link href="/login" className="mt-6 text-center font-semibold text-brand">
        Back to Login
      </Link>
    </AuthLayout>
  );
}
