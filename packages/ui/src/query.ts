import { useCallback, useEffect, useRef, useState } from 'react';

export type QueryState<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
  reload: () => void;
};

export function useSubscribedQuery<T>(
  subscribe: (listener: () => void) => () => void,
  query: () => Promise<T>,
): QueryState<T> {
  const [state, setState] = useState<{
    data: T | null;
    error: string | null;
    loading: boolean;
  }>({
    data: null,
    error: null,
    loading: true,
  });
  const trackedQuery = useRef(query);
  if (trackedQuery.current !== query) {
    trackedQuery.current = query;
    setState({ data: null, error: null, loading: true });
  }
  const request = useRef(0);
  const settledQuery = useRef<typeof query | null>(null);
  const reload = useCallback(() => {
    const id = ++request.current;
    const queryChanged = settledQuery.current !== query;
    setState((current) => ({
      data: queryChanged ? null : current.data,
      error: null,
      loading: queryChanged || current.data === null,
    }));
    query().then(
      (data) => {
        if (request.current !== id) return;
        settledQuery.current = query;
        setState({ data, error: null, loading: false });
      },
      (error: unknown) => {
        if (request.current !== id) return;
        setState((current) => ({
          data: current.data,
          error:
            error instanceof Error
              ? error.message
              : 'Something went wrong. Please try again.',
          loading: false,
        }));
      },
    );
  }, [query]);

  useEffect(() => {
    reload();
    return subscribe(reload);
  }, [reload, subscribe]);

  return { ...state, reload };
}
