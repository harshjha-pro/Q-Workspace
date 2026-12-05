import { BottomNav } from "@/components/BottomNav";
import { OnlineBanner } from "@/components/OnlineBanner";

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-20">
      <OnlineBanner />
      {children}
      <BottomNav area="partner" />
    </div>
  );
}
