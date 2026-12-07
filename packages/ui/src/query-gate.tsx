import type { ReactNode } from 'react';
import { Alert } from './components/feedback.tsx';
import { Skeleton } from './components/feedback.tsx';
import type { QueryState } from './query.ts';

export function QueryGate<T>({
  state,
  children,
  skeleton,
}: {
  state: QueryState<T>;
  children: (data: T) => ReactNode;
  skeleton?: ReactNode;
}) {
  if (state.loading && state.data === null) {
    return (
      skeleton ?? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      )
    );
  }
  if (state.error && state.data === null) {
    return (
      <Alert tone="danger">
        <p>{state.error}</p>
        <button type="button" className="mt-2 underline" onClick={state.reload}>
          Try again
        </button>
      </Alert>
    );
  }
  if (state.data === null) return null;
  return children(state.data);
}
