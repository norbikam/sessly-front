import { useCallback, useEffect, useState } from 'react';
import {
  requestUserPlace,
  restoreUserPlace,
  subscribeUserPlace,
  watchWebPermission,
  type UserPlace,
} from '../utils/userPlace';

export function useUserPlace() {
  const [place, setPlace] = useState<UserPlace | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    const apply = (value: UserPlace | null) => {
      if (alive) setPlace(value);
    };
    void restoreUserPlace().then(apply).catch(() => undefined);
    const unsubscribe = subscribeUserPlace(apply);
    const stopWatch = watchWebPermission(() => {
      void restoreUserPlace().then(apply).catch(() => undefined);
    });
    return () => {
      alive = false;
      unsubscribe();
      stopWatch();
    };
  }, []);

  const request = useCallback(async () => {
    setBusy(true);
    try {
      const next = await requestUserPlace();
      setPlace(next);
      return next;
    } finally {
      setBusy(false);
    }
  }, []);

  return { place, busy, request };
}
