import { AreaLayout } from "@/components/shell";
import { UploadWorker } from "@/components/partner";

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <AreaLayout area="partner">
      <UploadWorker />
      {children}
    </AreaLayout>
  );
}
