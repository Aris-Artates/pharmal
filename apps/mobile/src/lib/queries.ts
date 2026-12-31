import { createMatcher } from '@pharmal/matching';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { api } from './api';

/** Every medicine name, downloaded once. Suggestions then work without waiting for the server. */
export function useCatalogue() {
  const query = useQuery({ queryKey: ['catalogue'], queryFn: api.catalogue, staleTime: 60 * 60 * 1000 });
  const match = useMemo(() => query.data && createMatcher(query.data.medicines, query.data.names), [query.data]);
  return { ...query, match };
}
