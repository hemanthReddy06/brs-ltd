import {
  getDemoClient,
  peekDemoSessionToken,
  type SessionUser,
} from '@brs/api-client';
import { useSubscribedQuery } from '@brs/ui';
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  type ReactNode,
} from 'react';

const client = getDemoClient();

const SessionContext = createContext<{
  user: SessionUser | null;
  ready: boolean;
  sessionEnded: boolean;
}>({
  user: null,
  ready: false,
  sessionEnded: false,
});

export function SessionProvider({ children }: { children: ReactNode }) {
  const ended = useRef(false);
  const load = useCallback(async () => {
    const hadToken = peekDemoSessionToken();
    const user = await client.auth.current();
    ended.current = hadToken && user === null;
    return user;
  }, []);
  const state = useSubscribedQuery(client.subscribe, load);
  const ready = !state.loading || state.data !== null;
  return (
    <SessionContext.Provider
      value={{
        user: state.data,
        ready,
        sessionEnded: ready && state.data === null && ended.current,
      }}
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
