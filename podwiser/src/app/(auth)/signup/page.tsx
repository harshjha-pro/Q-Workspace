"use client";

import { useRouter } from "next/navigation";
import { KeyRound, User } from "lucide-react";
import { AuthLayout } from "@/components/auth";
import { Button, LinkButton, LogoMark } from "@/components/ui";
import { useSession } from "@/lib/store";

/**
 * During the preview, accounts are invite-only (issued usernames). Open sign-up with
 * Google, Apple and email returns with Supabase Auth in M2.
 */
export default function SignUp() {
  const router = useRouter();
  const continueAsGuest = useSession((s) => s.continueAsGuest);
  return (
    <AuthLayout>
      <div className="flex flex-col items-center text-center">
        <LogoMark className="h-14" />
        <p className="mt-1 text-2xl font-extrabold">Podwiser</p>
        <h1 className="mt-6 text-2xl font-bold">Create Your Account</h1>
        <p className="mt-1 text-muted">Start your personalized podcast learning journey</p>
      </div>
      <div className="mt-8 rounded-2xl bg-brand-softer p-5 text-center">
        <KeyRound className="mx-auto h-8 w-8 text-brand" />
        <p className="mt-3 font-bold">Podwiser is invite-only during the preview</p>
        <p className="mt-1 text-sm text-muted">If you&apos;ve been given a username, log in with it. Open sign-up with Google, Apple and email is coming soon.</p>
      </div>
      <div className="mt-6 space-y-3">
        <LinkButton href="/login" block size="lg">
          Log in with your username
        </LinkButton>
        <Button
          variant="outline"
          block
          size="lg"
          className="border-border text-text"
          onClick={() => {
            continueAsGuest();
            router.push("/home");
          }}
        >
          <User /> Continue as Guest
        </Button>
      </div>
    </AuthLayout>
  );
}
