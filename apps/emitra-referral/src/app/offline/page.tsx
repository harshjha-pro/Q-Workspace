export const metadata = { title: "Offline" };

export default function Offline() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-xl font-semibold">You are offline</h1>
      <p className="text-muted">Drafts and photos are saved on this phone and will sync when you are back online.</p>
      <p className="text-muted" lang="hi">आप ऑफ़लाइन हैं। ड्राफ़्ट और फ़ोटो इस फ़ोन पर सहेजे गए हैं।</p>
    </main>
  );
}
