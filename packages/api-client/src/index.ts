export { createDemoClient, DEMO_ACCOUNTS } from './client.ts';
export type { DemoClient, DemoClientOptions } from './client.ts';
export { ApiError } from './errors.ts';
export {
  formatDisplayDate,
  formatDisplayInstant,
  formatTime,
} from './domain/time.ts';
export {
  createBrowserSession,
  createMemorySession,
  peekDemoSessionToken,
} from './persistence/session.ts';
export { createBrowserStore, createMemoryStore } from './persistence/store.ts';
export type {
  AuditView,
  BookingView,
  CatalogueCategory,
  CatalogueService,
  CustomerSummary,
  DashboardSummary,
  DateAvailability,
  Quote,
  SessionUser,
  VehicleView,
  WorkshopProfile,
} from './views.ts';
import { createDemoClient, type DemoClient } from './client.ts';
import {
  createBrowserSession,
  createMemorySession,
} from './persistence/session.ts';
import { createBrowserStore, createMemoryStore } from './persistence/store.ts';

let singleton: DemoClient | null = null;

export function getDemoClient(): DemoClient {
  if (!singleton) {
    const browser = typeof localStorage !== 'undefined';
    singleton = createDemoClient({
      store: browser ? createBrowserStore() : createMemoryStore(),
      session: browser ? createBrowserSession() : createMemorySession(),
    });
  }
  return singleton;
}

export function resetDemoClientForTests(): void {
  singleton = null;
}
