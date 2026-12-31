import { explainError } from '@pharmal/contracts';
import type { UseQueryResult } from '@tanstack/react-query';
import { Button } from './button';

/**
 * What to show while a query has no data. Check `query.data` first and use this only without it, so a
 * failed refresh leaves the last good list on screen.
 */
export function LoadState({ query, label }: { query: UseQueryResult<unknown>; label: string }) {
  if (!query.isError) {
    return (
      <p role="status" className="px-(--edge) py-8 text-lg text-soft">
        {label}
      </p>
    );
  }
  const { title, advice } = explainError(query.error);
  return (
    <div role="alert" className="bg-white">
      <p className="px-(--edge) pt-8 text-lg font-bold">{title}</p>
      <p className="px-(--edge) pb-8 text-lg">{advice}</p>
      <Button onClick={() => void query.refetch()} className="w-full">
        Try again
      </Button>
    </div>
  );
}
