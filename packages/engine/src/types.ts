/** Shared plain types for the engine and the store (Decision D3). Type-only, no imports. */

export type Level = 'easy' | 'intermediate' | 'advanced';

/** Table tier used for the double-down multiplier. `boss` is the Salle des coffres (High Roller). */
export type TableTier = 'easy' | 'intermediate' | 'advanced' | 'boss';

export interface WalletState {
  /** Safe chips. Never lost. */
  bank: number;
  /** Chips at risk in the current run. */
  pot: number;
  /** Monotonic total of chips ever banked. */
  lifetimeEarned: number;
  /** Epoch ms of the last refill. */
  lastRefillAt: number;
  /** Session that already received its (single) refill. */
  refillSessionId: string | null;
}

export interface RunState {
  runId: string | null;
  status: 'idle' | 'inProgress' | 'awaitingDecision';
  tableIds: string[];
  pendingTableId: string | null;
  pendingStartedAt: number | null;
  multiplierChain: number[];
}

/** Per-skill memory state (docs/18 section 4). `n === 0` means never answered. */
export interface SkillState {
  /** Moving-average mastery in [0, 1]. */
  value: number;
  /** Number of answers observed. */
  n: number;
  lastSeenAt: number;
  stabilityDays: number;
  dueAt: number;
}

export interface CalibrationBin {
  n: number;
  sumConf: number;
  nCorrect: number;
}

export interface GroupCalibration extends CalibrationBin {
  brierSum: number;
}

/** Calibration counters only (no raw history), docs/18 section 6. */
export interface CalibrationState {
  /** Bins [0.5,0.6) [0.6,0.7) [0.7,0.8) [0.8,0.9) [0.9,1.0]. */
  bins: CalibrationBin[];
  brierSum: number;
  n: number;
  byGroup: Record<string, GroupCalibration>;
}

export interface PotState {
  wallet: WalletState;
  run: RunState;
}

export type PotEvent =
  | { type: 'SESSION_START'; sessionId: string; now: number }
  | {
      type: 'TABLE_PASSED';
      tableId: string;
      runId: string;
      tier: TableTier;
      /** Table net chips, already rounded once for the whole table. */
      net: number;
      /** True when the table was already cleared before. */
      repeatClear: boolean;
    }
  | { type: 'TABLE_FAILED' }
  | { type: 'CASH_OUT' }
  | { type: 'DOUBLE_DOWN'; nextTableId: string; at: number };
