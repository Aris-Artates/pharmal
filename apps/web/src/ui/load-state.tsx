import { explainError } from '@pharmal/contracts';
import type { UseQueryResult } from '@tanstack/react-query';

/**
 * What to show while a query has no data. Check `query.data` first and use this only without it, so a
 * failed refresh leaves the last good list on screen.
 */
export function LoadState({ query, label }: { query: UseQueryResult<unknown>; label: string }) {
  if (!query.isError) {
    return (
      <p role="status" className="py-12 text-center text-soft">
        {label}
      </p>
    );
  }
  const { title, advice } = explainError(query.error);
  return (
    <div role="alert" className="mx-auto mt-6 max-w-md rounded-lg border border-line bg-white p-6 text-center">
      <p className="font-semibold">{title}</p>
      {advice && <p className="mt-1 text-soft">{advice}</p>}
      <button
        type="button"
        onClick={() => void query.refetch()}
        className="mt-4 rounded-md bg-green px-4 py-2 font-semibold text-white hover:bg-green-dark"
      >
        Try again
      </button>
    </div>
  );
}
