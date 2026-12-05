import { notFound } from "next/navigation";
import { screenByRoute } from "./screens";
import { ScreenStub } from "@/components/ScreenStub";

/** Shared body for the catch-all placeholder routes. */
export async function renderStub(prefix: string, params: Promise<{ slug?: string[] }>) {
  const { slug = [] } = await params;
  const route = [prefix, ...slug].join("/").replace(/\/+/g, "/").replace(/(.)\/$/, "$1") || "/";
  const screen = screenByRoute(route);
  if (!screen) notFound();
  return <ScreenStub screen={screen} />;
}
