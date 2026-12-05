"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { homeOf } from "@/components/profile-picker";

/** Screen 4 – Role-based Access: every account has one role, so route straight to its workspace. */
export default function Access() {
  const { me } = useStore();
  const router = useRouter();
  useEffect(() => {
    router.replace(me ? homeOf(me) : "/welcome/");
  }, [me, router]);
  return null;
}
