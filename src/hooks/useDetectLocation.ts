import { useState } from 'react';
import { catalogApi } from '@/api/endpoints';
import { ApiError } from '@/api/client';

export type DetectedLocation = Awaited<ReturnType<typeof catalogApi.reverseLocation>> & { coords: { lat: number; lng: number } };

/** "Use my current location": phone/browser GPS → PIN code, delivery details and an address to prefill. */
export function useDetectLocation() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detect = () =>
    new Promise<DetectedLocation | null>((resolve) => {
      if (!('geolocation' in navigator)) {
        setError('This browser can’t share your location. Please type your PIN code.');
        return resolve(null);
      }
      setBusy(true);
      setError(null);
      navigator.geolocation.getCurrentPosition(
        async (p) => {
          const coords = { lat: Number(p.coords.latitude.toFixed(6)), lng: Number(p.coords.longitude.toFixed(6)) };
          try {
            resolve({ ...(await catalogApi.reverseLocation(coords.lat, coords.lng)), coords });
          } catch (e) {
            setError(e instanceof ApiError && e.status === 404 ? e.message : 'Couldn’t find your address. Please type your PIN code.');
            resolve(null);
          } finally {
            setBusy(false);
          }
        },
        (e) => {
          setBusy(false);
          setError(e.code === e.PERMISSION_DENIED ? 'Location is blocked. Allow it for this site, or type your PIN code.' : 'Couldn’t get your location. Please type your PIN code.');
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 15_000, maximumAge: 60_000 },
      );
    });

  return { detect, busy, error };
}

/** Street line for the address form from a detected location. */
export const detectedStreet = (d: DetectedLocation) => [d.address.line, d.address.locality].filter(Boolean).join(', ');
