import { describe, expect, it } from 'vitest';
import { createFakeClock, systemClock } from '../src/clock';

describe('fake clock', () => {
  it('returns its start time regardless of real time', async () => {
    const clock = createFakeClock(1_000);
    await new Promise((resolve) => setTimeout(resolve, 15));
    expect(clock.now()).toBe(1_000);
  });

  it('advances and sets time explicitly', () => {
    const clock = createFakeClock(0);
    clock.advance(250);
    expect(clock.now()).toBe(250);
    clock.set(10);
    expect(clock.now()).toBe(10);
  });
});

describe('system clock', () => {
  it('returns a plausible epoch in milliseconds', () => {
    expect(systemClock.now()).toBeGreaterThan(1_600_000_000_000);
  });
});
