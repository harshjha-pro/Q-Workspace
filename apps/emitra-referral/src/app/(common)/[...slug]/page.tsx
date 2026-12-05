import { renderStub } from "@/lib/stub-page";

// Common login/access screens (1–9) and the public tracking page (34).
export default function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  return renderStub("", params);
}
