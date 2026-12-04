import { assertFinite, roundHalfAway } from './numeric';
import type { PotEvent, PotState, RunState, TableTier, WalletState } from './types';

/** Minimum stake: below this total the bank is refilled once per session. */
export const MIN_STAKE = 5;
export const REFILL_TO = 50;
export const REPEAT_CLEAR_FACTOR = 0.5;

/** Pot multiplier applied when a doubled-down table is passed (docs/18 section 3.3). */
export const TABLE_MULTIPLIER: Readonly<Record<TableTier, number>> = {
  easy: 1,
  intermediate: 1.5,
  advanced: 2,
  boss: 3,
};

/** Halves a positive net (rounded half away from zero); a negative net is never softened. */
export function repeatClearNet(net: number): number {
  assertFinite(net, 'net');
  return net > 0 ? roundHalfAway(net * REPEAT_CLEAR_FACTOR) : net;
}

export function idleRun(): RunState {
  return {
    runId: null,
    status: 'idle',
    tableIds: [],
    pendingTableId: null,
    pendingStartedAt: null,
    multiplierChain: [],
  };
}

export function initialWallet(): WalletState {
  return { bank: REFILL_TO, pot: 0, lifetimeEarned: 0, lastRefillAt: 0, refillSessionId: null };
}

export function initialPotState(): PotState {
  return { wallet: initialWallet(), run: idleRun() };
}

/**
 * Pure bank/pot reducer (docs/18 section 3). Stakes are notional: the bank is never debited
 * while playing, only the pot changes with results, floored at zero.
 */
export function potReduce(state: PotState, event: PotEvent): PotState {
  const { wallet, run } = state;
  switch (event.type) {
    case 'SESSION_START': {
      if (wallet.bank + wallet.pot >= MIN_STAKE || wallet.refillSessionId === event.sessionId) {
        return state;
      }
      return {
        ...state,
        wallet: {
          ...wallet,
          bank: REFILL_TO,
          lastRefillAt: event.now,
          refillSessionId: event.sessionId,
        },
      };
    }
    case 'TABLE_PASSED': {
      if (run.status === 'awaitingDecision') {
        return state;
      }
      const doubling = run.status === 'inProgress';
      const net = event.repeatClear ? repeatClearNet(event.net) : event.net;
      const multiplier = doubling ? TABLE_MULTIPLIER[event.tier] : 1;
      const pot = roundHalfAway(Math.max(0, wallet.pot + net) * multiplier);
      return {
        wallet: { ...wallet, pot },
        run: {
          runId: run.runId ?? event.runId,
          status: 'awaitingDecision',
          tableIds: [...run.tableIds, event.tableId],
          pendingTableId: null,
          pendingStartedAt: null,
          multiplierChain: doubling ? [...run.multiplierChain, multiplier] : run.multiplierChain,
        },
      };
    }
    case 'TABLE_FAILED': {
      if (run.status === 'awaitingDecision') {
        return state;
      }
      return { wallet: { ...wallet, pot: 0 }, run: idleRun() };
    }
    case 'CASH_OUT': {
      if (run.status !== 'awaitingDecision') {
        return state;
      }
      return {
        wallet: {
          ...wallet,
          bank: wallet.bank + wallet.pot,
          lifetimeEarned: wallet.lifetimeEarned + wallet.pot,
          pot: 0,
        },
        run: idleRun(),
      };
    }
    case 'DOUBLE_DOWN': {
      if (run.status !== 'awaitingDecision') {
        return state;
      }
      return {
        wallet,
        run: {
          ...run,
          status: 'inProgress',
          pendingTableId: event.nextTableId,
          pendingStartedAt: event.at,
        },
      };
    }
  }
  // No default branch: the switch is exhaustive, so adding a PotEvent without handling it
  // makes TypeScript report "function lacks ending return statement".
}
