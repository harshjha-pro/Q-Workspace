"use client";

/** Platform facts that decide how Podwiser asks for notification permission. */
export function pushSupport() {
  if (typeof window === "undefined") return { supported: false, ios: false, standalone: false };
  const ua = navigator.userAgent;
  const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const supported = "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
  return { supported, ios, standalone };
}

/**
 * Asks the browser for permission. On iOS, web push only works once the app is added to the
 * Home Screen, so callers show the install guide instead when `needsInstall` is returned.
 * Subscribing with VAPID keys and saving the subscription to Supabase happens in M8.
 */
export async function requestPush(): Promise<"granted" | "denied" | "default" | "unsupported" | "needsInstall"> {
  const { supported, ios, standalone } = pushSupport();
  if (ios && !standalone) return "needsInstall";
  if (!supported) return "unsupported";
  try {
    return await Notification.requestPermission();
  } catch {
    return "denied";
  }
}
