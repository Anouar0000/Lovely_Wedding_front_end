/**
 * Sends an event to window.dataLayer (read by Google Tag Manager / GA4 once a
 * container is installed). Never pass personal data in `props`.
 */
export function track(eventName, props = {}) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event: eventName, ...props });
}
