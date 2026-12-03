declare global {
  interface Window { dzInitGoogleMaps?: () => void; gm_authFailure?: () => void }
}
let pending: Promise<typeof google.maps> | undefined;

/** One script per browser tab; Maps is ready only when its async callback fires. */
export function loadGoogleMaps(): Promise<typeof google.maps> {
  if (typeof google !== "undefined" && google.maps?.Map) return Promise.resolve(google.maps);
  if (pending) return pending;
  pending = new Promise((resolve, reject) => {
    const key = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_BROWSER_KEY"];
    const channel = import.meta.env["VITE_LOVABLE_CONNECTOR_GOOGLE_MAPS_TRACKING_ID"];
    if (!key) { reject(new Error("Google Maps isn't connected")); return; }
    const timer = window.setTimeout(() => reject(new Error("Google Maps took too long to load. Check your connection.")), 25000);
    window.dzInitGoogleMaps = () => { clearTimeout(timer); resolve(google.maps); };
    window.gm_authFailure = () => { clearTimeout(timer); reject(new Error("Google Maps isn't authorised for this address.")); };
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async&callback=dzInitGoogleMaps&channel=${encodeURIComponent(channel ?? "")}&language=en&region=NG`;
    script.async = true;
    script.onerror = () => { clearTimeout(timer); reject(new Error("Google Maps couldn't load. Check your connection.")); };
    document.head.appendChild(script);
  });
  return pending;
}
