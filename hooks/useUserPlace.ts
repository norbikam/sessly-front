import { useCallback, useEffect, useState } from 'react';
import { requestUserPlace, restoreUserPlace, type UserPlace } from '../utils/userPlace';

export function useUserPlace() {
  const [place, setPlace] = useState<UserPlace | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void restoreUserPlace().then((value) => {
      if (alive && value) setPlace(value);
    }).catch(() => undefined);
    return () => { alive = false; };
  }, []);

  const request = useCallback(async () => {
    setBusy(true);
    try {
      const next = await requestUserPlace();
      if (next) setPlace(next);
      return next;
    } finally {
      setBusy(false);
    }
  }, []);

  return { place, busy, request };
}
