"use client";

import { useSyncExternalStore } from "react";
import { initialPotState, potReduce, type PotEvent, type PotState } from "@nuit-musee/engine";

/*
 * Learner state, kept in the browser only (Decision D5): no account, no personal data.
 * Every storage access is wrapped in try/catch so a private window or blocked storage
 * never breaks the museum.
 */

export type MotionPreference = "system" | "reduce" | "full";

export interface Settings {
  calm: boolean;
  motion: MotionPreference;
  textSize: "normal" | "large";
  theme: "night" | "day";
}

export interface MuseumState {
  version: 1;
  pot: PotState;
  /** Tables passed at least once, by exhibit id. */
  cleared: Record<string, true>;
  /** Hidden "lost chips" found on the museum floor. */
  foundChips: string[];
  settings: Settings;
}

const STORAGE_KEY = "mediodds.v1.state";
const SESSION_KEY = "mediodds.v1.session";
export const HUNT_REWARD = 5;

export const DEFAULT_SETTINGS: Settings = {
  calm: false,
  motion: "system",
  textSize: "normal",
  theme: "night",
};

const DEFAULT_STATE: MuseumState = {
  version: 1,
  pot: initialPotState(),
  cleared: {},
  foundChips: [],
  settings: DEFAULT_SETTINGS,
};

let state: MuseumState | null = null;
const listeners = new Set<() => void>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function load(): MuseumState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed) || parsed.version !== 1) return DEFAULT_STATE;
    const saved = parsed as Partial<MuseumState>;
    return {
      version: 1,
      pot: saved.pot ?? DEFAULT_STATE.pot,
      cleared: saved.cleared ?? {},
      foundChips: Array.isArray(saved.foundChips) ? saved.foundChips : [],
      settings: { ...DEFAULT_SETTINGS, ...(saved.settings ?? {}) },
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function save(next: MuseumState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked: the visit continues in memory.
  }
}

function getState(): MuseumState {
  if (state === null) state = load();
  return state;
}

function setState(update: (current: MuseumState) => MuseumState): void {
  const next = update(getState());
  if (next === state) return;
  state = next;
  save(next);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      state = load();
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

const getServerState = () => DEFAULT_STATE;

/** Read the whole museum state (server render and hydration use the defaults). */
export function useMuseum(): MuseumState {
  return useSyncExternalStore(subscribe, getState, getServerState);
}

// ---------- Actions ----------

export function dispatchPot(event: PotEvent): PotState {
  setState((current) => {
    const pot = potReduce(current.pot, event);
    return pot === current.pot ? current : { ...current, pot };
  });
  return getState().pot;
}

export function markCleared(exhibitId: string): void {
  setState((current) =>
    current.cleared[exhibitId] ? current : { ...current, cleared: { ...current.cleared, [exhibitId]: true } },
  );
}

/** Adds a found chip and its reward; returns the number of chips found so far. */
export function pickUpChip(chipId: string): number {
  setState((current) => {
    if (current.foundChips.includes(chipId)) return current;
    const wallet = current.pot.wallet;
    return {
      ...current,
      foundChips: [...current.foundChips, chipId],
      pot: {
        ...current.pot,
        wallet: {
          ...wallet,
          bank: wallet.bank + HUNT_REWARD,
          lifetimeEarned: wallet.lifetimeEarned + HUNT_REWARD,
        },
      },
    };
  });
  return getState().foundChips.length;
}

export function updateSettings(patch: Partial<Settings>): void {
  setState((current) => ({ ...current, settings: { ...current.settings, ...patch } }));
}

export function resetProgress(): void {
  setState((current) => ({ ...DEFAULT_STATE, settings: current.settings }));
}

/** One id per browser tab session, used for the single refill rule (docs/18 section 3). */
export function sessionId(): string {
  try {
    const existing = window.sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const created = newId();
    window.sessionStorage.setItem(SESSION_KEY, created);
    return created;
  } catch {
    return "no-storage-session";
  }
}

export function newId(): string {
  try {
    return window.crypto.randomUUID();
  } catch {
    return `id-${Math.random().toString(36).slice(2)}`;
  }
}
