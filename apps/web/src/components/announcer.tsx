"use client";

import { useSyncExternalStore } from "react";

/*
 * One polite live region for the whole app. Components call `announce(text)`;
 * the message is read by screen readers and also shown nowhere else visually.
 */

let message = "";
let counter = 0;
const listeners = new Set<() => void>();

export function announce(text: string): void {
  counter += 1;
  // A zero-width suffix that changes forces re-announcement of identical messages.
  message = counter % 2 === 0 ? text : `${text}​`;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function Announcer() {
  const text = useSyncExternalStore(
    subscribe,
    () => message,
    () => "",
  );
  return (
    <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
      {text}
    </div>
  );
}
