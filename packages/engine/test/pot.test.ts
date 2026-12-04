import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  MIN_STAKE,
  REFILL_TO,
  TABLE_MULTIPLIER,
  idleRun,
  initialPotState,
  potReduce,
  repeatClearNet,
} from '../src/pot';
import type { PotEvent, PotState, TableTier } from '../src/types';

const state = (bank: number, pot: number, run = idleRun()): PotState => ({
  wallet: { ...initialPotState().wallet, bank, pot },
  run,
});

const passed = (net: number, tier: TableTier, over: Partial<Extract<PotEvent, { type: 'TABLE_PASSED' }>> = {}): PotEvent => ({
  type: 'TABLE_PASSED',
  tableId: `t-${tier}`,
  runId: 'run-1',
  tier,
  net,
  repeatClear: false,
  ...over,
});

describe('worked example (docs/18 section 3.4)', () => {
  it('Easy +18, double down, Intermediate +25 gives a pot of 65, then cash out', () => {
    let s = initialPotState();
    s = potReduce(s, passed(18, 'easy'));
    expect(s.wallet.pot).toBe(18);
    expect(s.run.status).toBe('awaitingDecision');

    s = potReduce(s, { type: 'DOUBLE_DOWN', nextTableId: 't-intermediate', at: 1000 });
    expect(s.run.status).toBe('inProgress');
    expect(s.run.pendingTableId).toBe('t-intermediate');
    expect(s.run.pendingStartedAt).toBe(1000);

    s = potReduce(s, passed(25, 'intermediate'));
    expect(s.wallet.pot).toBe(65);
    expect(s.run.multiplierChain).toEqual([1.5]);
    expect(s.run.pendingTableId).toBeNull();

    const bankBefore = s.wallet.bank;
    s = potReduce(s, { type: 'CASH_OUT' });
    expect(s.wallet.bank).toBe(bankBefore + 65);
    expect(s.wallet.pot).toBe(0);
    expect(s.wallet.lifetimeEarned).toBe(65);
    expect(s.run).toEqual(idleRun());
  });

  it('failing after doubling loses only the pot', () => {
    let s = initialPotState();
    s = potReduce(s, passed(18, 'easy'));
    s = potReduce(s, { type: 'DOUBLE_DOWN', nextTableId: 'x', at: 1 });
    s = potReduce(s, passed(25, 'intermediate'));
    s = potReduce(s, { type: 'DOUBLE_DOWN', nextTableId: 'y', at: 2 });
    const bank = s.wallet.bank;
    s = potReduce(s, { type: 'TABLE_FAILED' });
    expect(s.wallet.pot).toBe(0);
    expect(s.wallet.bank).toBe(bank);
    expect(s.run).toEqual(idleRun());
  });

  it('a small net then cash out adds exactly that net to the bank', () => {
    let s = initialPotState();
    s = potReduce(s, passed(3, 'easy'));
    s = potReduce(s, { type: 'CASH_OUT' });
    expect(s.wallet.bank).toBe(REFILL_TO + 3);
  });

  it('a negative net on a passed table never makes the pot negative', () => {
    let s = state(50, 10, idleRun());
    s = potReduce(s, passed(-25, 'easy'));
    expect(s.wallet.pot).toBe(0);
  });

  it('uses the boss multiplier of 3 and records the chain', () => {
    let s = initialPotState();
    s = potReduce(s, passed(10, 'easy'));
    s = potReduce(s, { type: 'DOUBLE_DOWN', nextTableId: 'b', at: 1 });
    s = potReduce(s, passed(5, 'boss'));
    expect(s.wallet.pot).toBe(45);
    expect(s.run.multiplierChain).toEqual([3]);
    expect(TABLE_MULTIPLIER).toEqual({ easy: 1, intermediate: 1.5, advanced: 2, boss: 3 });
  });
});

describe('guards', () => {
  it('ignores cash out and double down when no decision is pending', () => {
    const s = initialPotState();
    expect(potReduce(s, { type: 'CASH_OUT' })).toBe(s);
    expect(potReduce(s, { type: 'DOUBLE_DOWN', nextTableId: 'x', at: 1 })).toBe(s);
  });

  it('ignores table results while a decision is pending', () => {
    const s = potReduce(initialPotState(), passed(10, 'easy'));
    expect(potReduce(s, passed(10, 'easy'))).toBe(s);
    expect(potReduce(s, { type: 'TABLE_FAILED' })).toBe(s);
  });

  it('keeps an existing run id', () => {
    let s = potReduce(initialPotState(), passed(10, 'easy', { runId: 'first' }));
    s = potReduce(s, { type: 'DOUBLE_DOWN', nextTableId: 'x', at: 1 });
    s = potReduce(s, passed(1, 'intermediate', { runId: 'second' }));
    expect(s.run.runId).toBe('first');
  });

  it('a first-table failure leaves bank and pot untouched', () => {
    const s = potReduce(state(60, 0), { type: 'TABLE_FAILED' });
    expect(s.wallet.bank).toBe(60);
    expect(s.wallet.pot).toBe(0);
  });
});

describe('refill', () => {
  const start = (sessionId: string): PotEvent => ({ type: 'SESSION_START', sessionId, now: 5000 });

  it('refills a bank of 2 and an empty pot to 50', () => {
    const s = potReduce(state(2, 0), start('s1'));
    expect(s.wallet.bank).toBe(REFILL_TO);
    expect(s.wallet.lastRefillAt).toBe(5000);
    expect(s.wallet.refillSessionId).toBe('s1');
  });

  it('refills when bank + pot is 4 and leaves the pot unchanged', () => {
    const s = potReduce(state(2, 2), start('s1'));
    expect(s.wallet.bank).toBe(REFILL_TO);
    expect(s.wallet.pot).toBe(2);
  });

  it('does not refill when the total is exactly the minimum stake', () => {
    const s = state(3, 2);
    expect(MIN_STAKE).toBe(5);
    expect(potReduce(s, start('s1'))).toBe(s);
  });

  it('does not refill when the total is above the minimum', () => {
    const s = state(0, 10);
    expect(potReduce(s, start('s1'))).toBe(s);
  });

  it('refills at most once per session', () => {
    let s = potReduce(state(2, 0), start('s1'));
    s = { ...s, wallet: { ...s.wallet, bank: 1 } }; // e.g. after buying a cosmetic
    expect(potReduce(s, start('s1'))).toBe(s);
    expect(potReduce(s, start('s2')).wallet.bank).toBe(REFILL_TO);
  });
});

describe('repeatClearNet', () => {
  it('halves a positive net, rounding half away from zero', () => {
    expect(repeatClearNet(18)).toBe(9);
    expect(repeatClearNet(7)).toBe(4);
    expect(repeatClearNet(1)).toBe(1);
  });

  it('never softens a loss or a zero', () => {
    expect(repeatClearNet(-10)).toBe(-10);
    expect(repeatClearNet(0)).toBe(0);
  });

  it('is applied to repeat clears only', () => {
    const s = potReduce(initialPotState(), passed(18, 'easy', { repeatClear: true }));
    expect(s.wallet.pot).toBe(9);
  });
});

describe('invariants over random event sequences', () => {
  const tier = fc.constantFrom<TableTier>('easy', 'intermediate', 'advanced', 'boss');
  const event: fc.Arbitrary<PotEvent> = fc.oneof(
    fc.record({ type: fc.constant('SESSION_START' as const), sessionId: fc.constantFrom('a', 'b', 'c'), now: fc.integer({ min: 0, max: 1e9 }) }),
    fc.record({
      type: fc.constant('TABLE_PASSED' as const),
      tableId: fc.constantFrom('t1', 't2', 't3'),
      runId: fc.constantFrom('r1', 'r2'),
      tier,
      net: fc.integer({ min: -200, max: 200 }),
      repeatClear: fc.boolean(),
    }),
    fc.constant({ type: 'TABLE_FAILED' as const }),
    fc.constant({ type: 'CASH_OUT' as const }),
    fc.record({ type: fc.constant('DOUBLE_DOWN' as const), nextTableId: fc.constantFrom('t1', 't2'), at: fc.integer({ min: 0, max: 1e9 }) }),
  );

  it('keeps bank and pot non-negative and only creates chips through table results or refills', () => {
    fc.assert(
      fc.property(fc.array(event, { maxLength: 40 }), (events) => {
        let s = initialPotState();
        for (const e of events) {
          const before = s.wallet.bank + s.wallet.pot;
          s = potReduce(s, e);
          const after = s.wallet.bank + s.wallet.pot;
          expect(s.wallet.bank).toBeGreaterThanOrEqual(0);
          expect(s.wallet.pot).toBeGreaterThanOrEqual(0);
          if (e.type === 'CASH_OUT' || e.type === 'DOUBLE_DOWN') {
            expect(after).toBe(before);
          }
          if (e.type === 'TABLE_FAILED') {
            expect(after).toBeLessThanOrEqual(before);
          }
        }
      }),
    );
  });
});
