export type AccessGrant = {
  reference: string;
  email: string;
};

export interface SessionPort {
  getToken(): string | null;
  setToken(token: string | null): void;
  getGrants(): AccessGrant[];
  setGrants(grants: AccessGrant[]): void;
}

const TOKEN_KEY = 'brs.connect.demo.session';
const GRANTS_KEY = 'brs.connect.demo.grants';

export function peekDemoSessionToken(): boolean {
  if (typeof sessionStorage === 'undefined') return false;
  return sessionStorage.getItem(TOKEN_KEY) !== null;
}

export function createMemorySession(): SessionPort {
  let token: string | null = null;
  let grants: AccessGrant[] = [];
  return {
    getToken: () => token,
    setToken: (value) => {
      token = value;
    },
    getGrants: () => grants,
    setGrants: (value) => {
      grants = value;
    },
  };
}

export function createBrowserSession(): SessionPort {
  return {
    getToken: () => sessionStorage.getItem(TOKEN_KEY),
    setToken: (token) => {
      if (token) sessionStorage.setItem(TOKEN_KEY, token);
      else sessionStorage.removeItem(TOKEN_KEY);
    },
    getGrants: () => {
      const raw = sessionStorage.getItem(GRANTS_KEY);
      if (!raw) return [];
      try {
        return JSON.parse(raw) as AccessGrant[];
      } catch {
        return [];
      }
    },
    setGrants: (grants) => {
      sessionStorage.setItem(GRANTS_KEY, JSON.stringify(grants));
    },
  };
}
