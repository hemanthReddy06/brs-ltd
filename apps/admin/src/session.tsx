import { getDemoClient, type SessionUser } from '@brs/api-client';
import { useSubscribedQuery } from '@brs/ui';
import { createContext, useCallback, useContext, type ReactNode } from 'react';

const client = getDemoClient();

const SessionContext = createContext<{
  user: SessionUser | null;
  ready: boolean;
}>({
  user: null,
  ready: false,
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const load = useCallback(() => client.auth.current(), []);
  const state = useSubscribedQuery(client.subscribe, load);
  return (
    <SessionContext.Provider
      value={{ user: state.data, ready: !state.loading || state.data !== null }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}

export function useClient() {
  return client;
}
