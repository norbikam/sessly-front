import { useCallback, useRef, useState } from 'react';
import { API_BASE_URL } from '../../api/client';
import {
  filterPopularCities,
  loadPopularCities,
  rankCities,
  type PopularCity,
} from '../../utils/popularCities';

export function usePopularCities() {
  const [options, setOptions] = useState<PopularCity[]>([]);
  const request = useRef(0);

  const refresh = useCallback((query: string, source: readonly string[]) => {
    const ticket = ++request.current;
    setOptions(filterPopularCities(rankCities(source), query, 8));
    void loadPopularCities(API_BASE_URL, source, query, 8).then((rows) => {
      if (ticket === request.current) setOptions(rows);
    });
  }, []);

  return { options, refresh };
}
