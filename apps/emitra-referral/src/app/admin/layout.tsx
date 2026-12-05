import { BottomNav } from "@/components/BottomNav";
import { OnlineBanner } from "@/components/OnlineBanner";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh pb-20">
      <OnlineBanner />
      {children}
      <BottomNav area="admin" />
    </div>
  );
}
