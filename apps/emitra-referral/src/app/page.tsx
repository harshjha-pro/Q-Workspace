"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";
import { homeOf } from "@/components/profile-picker";

export default function Root() {
  const { me } = useStore();
  const router = useRouter();
  useEffect(() => {
    router.replace(me ? homeOf(me) : "/welcome/");
  }, [me, router]);
  return null;
}
