"use client";

import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { AuthLayout } from "@/components/auth";
import { Button } from "@/components/ui";
import { useSession } from "@/lib/store";

/** Confirmation after the email link is opened (a screen missing from the designs). */
export default function EmailVerified() {
  const router = useRouter();
  const signIn = useSession((s) => s.signIn);
  const email = useSession((s) => s.email);
  return (
    <AuthLayout back={false}>
      <div className="mt-24 flex flex-col items-center text-center">
        <span className="inline-flex h-24 w-24 items-center justify-center rounded-full bg-success-soft text-success">
          <CheckCircle2 className="h-12 w-12" />
        </span>
        <h1 className="mt-6 text-2xl font-bold">Email verified</h1>
        <p className="mt-2 text-muted">Your account is ready. Let&apos;s tailor Podwiser to what you care about.</p>
      </div>
      <Button
        block
        size="lg"
        className="mt-auto"
        onClick={() => {
          signIn({ username: (email || "listener").split("@")[0], name: "New Listener", email });
          router.push("/onboarding/interests");
        }}
      >
        Continue
      </Button>
    </AuthLayout>
  );
}
