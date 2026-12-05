"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useStore } from "@/lib/store";

export default function Root() {
  const { me } = useStore();
  const router = useRouter();
  useEffect(() => {
    router.replace(me ? "/access/" : "/welcome/");
  }, [me, router]);
  return null;
}
