import { renderStub } from "@/lib/stub-page";

export default function Page({ params }: { params: Promise<{ slug?: string[] }> }) {
  return renderStub("/admin", params);
}
