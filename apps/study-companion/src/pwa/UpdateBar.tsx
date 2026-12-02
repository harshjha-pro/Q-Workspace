import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { toast } from '../components/Toast';

/**
 * registerType 'prompt': a new build never reloads the page on its own.
 * M1 shows a small bar; M5 replaces it with the mockup's "Update Available" screen.
 */
export function UpdateBar() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();

  useEffect(() => {
    if (offlineReady) {
      toast('Ready to work offline.');
      setOfflineReady(false);
    }
  }, [offlineReady, setOfflineReady]);

  if (!needRefresh) return null;
  return (
    <div role="status" className="fixed inset-x-0 top-[calc(56px+env(safe-area-inset-top))] z-40 mx-auto max-w-[640px] px-3 pt-2">
      <div className="flex min-h-12 items-center gap-3 rounded-2xl bg-ink px-4 py-2 text-[15px] text-white shadow-lg">
        <span className="flex-1">Update ready.</span>
        <button type="button" onClick={() => updateServiceWorker(true)} className="min-h-11 font-semibold text-[#8cc4ff]">
          Refresh
        </button>
        <button type="button" onClick={() => setNeedRefresh(false)} className="min-h-11 text-white/70">
          Later
        </button>
      </div>
    </div>
  );
}
