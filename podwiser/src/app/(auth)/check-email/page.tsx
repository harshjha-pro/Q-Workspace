"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MailCheck } from "lucide-react";
import { AuthLayout } from "@/components/auth";
import { LinkButton } from "@/components/ui";
import { useUI } from "@/lib/store";

function CheckEmailInner() {
  const params = useSearchParams();
  const toast = useUI((s) => s.toast);
  const email = params.get("email") || "your email";
  const reset = params.get("mode") === "reset";
  return (
    <AuthLayout>
      <div className="mt-10 flex flex-col items-center text-center">
        <span className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-brand-soft text-brand">
          <MailCheck className="h-10 w-10" />
        </span>
        <h1 className="mt-6 text-2xl font-bold">Check Your Email</h1>
        <p className="mt-2 text-muted">
          We&apos;ve sent a {reset ? "password reset" : "verification"} link to
          <br />
          <span className="font-semibold text-text">{email}</span>
        </p>
        <p className="mt-4 text-sm text-muted">
          Didn&apos;t receive it?{" "}
          <button type="button" className="font-semibold text-brand" onClick={() => toast("Email sent again")}>
            Resend email
          </button>
        </p>
      </div>
      <div className="mt-auto space-y-3 pt-10">
        {reset ? (
          <LinkButton href="/login" block size="lg">
            Back to Login
          </LinkButton>
        ) : (
          <>
            <LinkButton href="/email-verified" block size="lg">
              I&apos;ve verified my email
            </LinkButton>
            <p className="text-center text-xs text-subtle">Prototype: this button stands in for tapping the link in the email.</p>
          </>
        )}
        <Link href="/welcome" className="block text-center text-sm font-semibold text-muted">
          Use a different email
        </Link>
      </div>
    </AuthLayout>
  );
}

export default function CheckEmail() {
  return (
    <Suspense>
      <CheckEmailInner />
    </Suspense>
  );
}
