"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LEVEL_CONFIG, confidencePayout, roundHalfAway, tablePassed } from "@nuit-musee/engine";
import type { Exhibit } from "@/content/types";
import { fr } from "@/i18n/fr";
import { dispatchPot, markCleared, newId, useMuseum } from "@/store/museum-store";
import { announce } from "./announcer";
import { ScienceAnimation } from "./science/science-animation";

interface HandResult {
  correct: boolean;
  payout: number;
}

interface Outcome {
  correct: number;
  net: number;
  passed: boolean;
}

/** Chip faces from a cautious bet to "all-in". */
const CHIP_COLOURS = ["#2f9e5a", "#2f4bff", "#9b6bff", "#ff4f6d"];

const formatChips = (value: number) =>
  new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1, signDisplay: "always" }).format(value);

/**
 * La Table: one hand per question. The visitor answers, bets a confidence level, and the
 * engine's proper scoring rule pays out. At the end, the pot reducer decides what happens:
 * pass (cash out or double down) or fail (only the pot is lost). Calm mode keeps the questions
 * and the confidence step but removes chips and the casino decision.
 */
export function TableGame({ exhibit, next }: { exhibit: Exhibit; next?: { id: string; title: string } }) {
  const [round, setRound] = useState(0);
  return <TableRound key={round} exhibit={exhibit} next={next} onRetry={() => setRound((r) => r + 1)} />;
}

function TableRound({
  exhibit,
  next,
  onRetry,
}: {
  exhibit: Exhibit;
  next?: { id: string; title: string };
  onRetry: () => void;
}) {
  const router = useRouter();
  const { pot, cleared, settings } = useMuseum();
  const calm = settings.calm;
  const hands = exhibit.table;
  const { stake, mercy } = LEVEL_CONFIG[exhibit.level];
  const confidenceOptions = exhibit.level === "easy" ? fr.confidence.easy : fr.confidence.other;

  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [results, setResults] = useState<HandResult[]>([]);
  const [phase, setPhase] = useState<"play" | "reveal" | "summary">("play");
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [decision, setDecision] = useState<"cashed" | null>(null);

  const promptRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLDivElement>(null);
  const summaryRef = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);

  const hand = hands[index]!;
  const result = results[index];
  const challenge = pot.run.status === "inProgress" && pot.run.pendingTableId === exhibit.id;

  // Move focus to the new content after each step, so keyboard and screen-reader users follow.
  useEffect(() => {
    if (!started.current) {
      started.current = true;
      return;
    }
    if (phase === "play") promptRef.current?.focus();
    if (phase === "reveal") feedbackRef.current?.focus();
    if (phase === "summary") summaryRef.current?.focus();
  }, [phase, index]);

  const bet = () => {
    if (answer === null || confidence === null) {
      announce(fr.table.chooseFirst);
      return;
    }
    const correct = answer === hand.answer;
    const payout = confidencePayout(confidence, correct, stake, mercy);
    setResults((previous) => [...previous, { correct, payout }]);
    setPhase("reveal");
    const delta = calm ? "" : ` ${fr.table.chipsDelta(roundHalfAway(payout))}.`;
    announce(`${correct ? fr.table.right : fr.table.wrong}.${delta} ${hand.explanation}`);
  };

  const finish = () => {
    const correctCount = results.filter((r) => r.correct).length;
    const net = roundHalfAway(results.reduce((sum, r) => sum + r.payout, 0));
    const passed = tablePassed(correctCount, hands.length);
    const repeatClear = Boolean(cleared[exhibit.id]);

    if (!calm) {
      // A pot left waiting from an earlier table is banked first: never lose chips by wandering off.
      if (pot.run.status === "awaitingDecision") dispatchPot({ type: "CASH_OUT" });
      if (passed) {
        dispatchPot({
          type: "TABLE_PASSED",
          tableId: exhibit.id,
          runId: pot.run.runId ?? newId(),
          tier: exhibit.level,
          net,
          repeatClear,
        });
      } else {
        dispatchPot({ type: "TABLE_FAILED" });
      }
    }
    if (passed) markCleared(exhibit.id);
    setOutcome({ correct: correctCount, net, passed });
    setPhase("summary");
    announce(`${passed ? fr.table.passed : fr.table.failed}. ${fr.table.score(correctCount, hands.length)}.`);
  };

  const nextHand = () => {
    if (index + 1 >= hands.length) {
      finish();
      return;
    }
    setIndex(index + 1);
    setAnswer(null);
    setConfidence(null);
    setPhase("play");
  };

  const cashOut = () => {
    const state = dispatchPot({ type: "CASH_OUT" });
    setDecision("cashed");
    announce(fr.table.cashed(state.wallet.bank));
  };

  const doubleDown = () => {
    if (!next) return;
    dispatchPot({ type: "DOUBLE_DOWN", nextTableId: next.id, at: Date.now() });
    router.push(`/table/${next.id}`);
  };

  // ---------------- Summary ----------------
  if (phase === "summary" && outcome) {
    const potNow = pot.wallet.pot;
    return (
      <div className="felt p-6 sm:p-10">
        <h2 ref={summaryRef} tabIndex={-1} className="font-display text-4xl font-black outline-none sm:text-5xl">
          <span aria-hidden="true">{outcome.passed ? "★ " : "☂ "}</span>
          {calm ? fr.table.calmDone : outcome.passed ? fr.table.passed : fr.table.failed}
        </h2>
        <p className="mono mt-3 text-xl">{fr.table.score(outcome.correct, hands.length)}</p>
        {!calm && <p className="mono mt-1 text-lg">{fr.table.net(outcome.net)}</p>}

        <ol className="mt-6 flex flex-wrap gap-2" aria-label="Détail des questions">
          {results.map((r, i) => (
            <li key={hands[i]!.id} className="mono rounded-md border border-current/30 px-3 py-1 text-sm">
              Q{i + 1} {r.correct ? "✓" : "✗"}
              <span className="casino-only"> {formatChips(r.payout)}</span>
              <span className="sr-only">{r.correct ? fr.table.right : fr.table.wrong}</span>
            </li>
          ))}
        </ol>

        {!calm && outcome.passed && decision === null && (
          <div className="mt-8 rounded-2xl bg-black/25 p-5">
            <p className="font-display text-2xl font-bold">{fr.table.potNow(potNow)}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <button type="button" className="btn btn-accent" onClick={cashOut}>
                <span aria-hidden="true">⤓</span> {fr.table.cashOut(potNow)}
              </button>
              {next && (
                <button type="button" className="btn border-2 border-[#f4ecdc] text-[#f4ecdc] hover:bg-[#f4ecdc] hover:text-[#12352a]" onClick={doubleDown}>
                  <span aria-hidden="true">×2</span> {fr.table.doubleDown}
                </button>
              )}
            </div>
            {next && <p className="mt-3 max-w-2xl text-sm opacity-90">{fr.table.doubleDownHelp}</p>}
          </div>
        )}

        {!calm && decision === "cashed" && (
          <p className="mt-8 font-display text-2xl font-bold">{fr.table.cashed(pot.wallet.bank)}</p>
        )}

        {!outcome.passed && <p className="mt-6 max-w-2xl text-lg">{fr.table.failedHelp}</p>}

        <div className="mt-8 flex flex-wrap gap-3">
          {!outcome.passed && (
            <button type="button" className="btn btn-accent" onClick={onRetry}>
              <span aria-hidden="true">↻</span> {fr.table.retry}
            </button>
          )}
          <Link href={`/lesson/${exhibit.id}`} className="btn border-2 border-current/40 hover:border-current">
            {fr.table.backToExhibit}
          </Link>
          {next && (calm || !outcome.passed || decision === "cashed") && (
            <Link href={`/lesson/${next.id}`} className="btn border-2 border-current/40 hover:border-current">
              {fr.table.nextExhibit} : {next.title} <span aria-hidden="true">→</span>
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ---------------- A hand ----------------
  const answerName = `answer-${hand.id}`;
  const confidenceName = `confidence-${hand.id}`;
  const revealed = phase === "reveal" && result !== undefined;

  return (
    <div className="felt p-6 sm:p-10">
      {challenge && !calm && (
        <p className="mono mb-4 inline-block rounded-full bg-black/30 px-4 py-2 text-sm">
          <span aria-hidden="true">×2 </span>
          {fr.table.challenge(pot.wallet.pot)}
        </p>
      )}

      <div className="flex items-center justify-between gap-4">
        <p className="mono text-sm uppercase tracking-[0.18em] opacity-90">{fr.table.hand(index + 1, hands.length)}</p>
        <ol aria-hidden="true" className="flex gap-1.5">
          {hands.map((h, i) => (
            <li
              key={h.id}
              className={`h-2.5 w-6 rounded-full ${
                i < results.length
                  ? results[i]!.correct
                    ? "bg-current"
                    : "border-2 border-current"
                  : i === index
                    ? "bg-current/60"
                    : "bg-current/20"
              }`}
            />
          ))}
        </ol>
      </div>

      {hand.kind === "realOrImagined" && (
        <p className="mono mt-4 inline-block rounded bg-black/25 px-3 py-1 text-sm">« Réel ou imaginé ? »</p>
      )}

      <h2 ref={promptRef} tabIndex={-1} className="mt-4 text-2xl font-bold leading-snug outline-none sm:text-3xl">
        {hand.prompt}
      </h2>

      <fieldset className="mt-6" disabled={revealed}>
        <legend className="mono mb-3 text-sm uppercase tracking-[0.18em] opacity-90">{fr.table.yourAnswer}</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {hand.options.map((option, i) => {
            const isRight = revealed && i === hand.answer;
            const isWrongPick = revealed && i === answer && i !== hand.answer;
            return (
              <label key={option} className="answer-option">
                <input
                  type="radio"
                  name={answerName}
                  className="h-5 w-5 accent-white"
                  checked={answer === i}
                  onChange={() => setAnswer(i)}
                />
                <span className="flex-1 text-lg">{option}</span>
                {isRight && <span className="mono text-sm font-bold">✓ {fr.table.right}</span>}
                {isWrongPick && <span className="mono text-sm font-bold">✗ {fr.table.wrong}</span>}
              </label>
            );
          })}
        </div>
      </fieldset>

      <fieldset className="mt-8" disabled={revealed}>
        <legend className="mono mb-1 text-sm uppercase tracking-[0.18em] opacity-90">{fr.table.confidence}</legend>
        <p className="mb-4 text-sm opacity-90">{fr.table.confidenceHelp}</p>
        <div className="flex flex-wrap gap-4">
          {confidenceOptions.map((option, i) => (
            <label key={option.value} className="flex cursor-pointer flex-col items-center gap-2">
              <input
                type="radio"
                name={confidenceName}
                className="sr-only"
                checked={confidence === option.value}
                onChange={() => setConfidence(option.value)}
              />
              <span
                className="chip"
                style={{ "--chip": CHIP_COLOURS[i % CHIP_COLOURS.length] } as CSSProperties}
                aria-hidden="true"
              >
                {option.short}
              </span>
              <span className="text-sm font-semibold">
                {option.label}
                <span className="sr-only"> ({option.short})</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {!revealed ? (
        <button type="button" className="btn btn-accent mt-8 text-lg" onClick={bet}>
          <span aria-hidden="true" className="casino-only">◉</span> {calm ? fr.table.calmBet : fr.table.bet}
          {!calm && confidence !== null && (
            <span className="mono text-sm opacity-80">
              ({LEVEL_CONFIG[exhibit.level].stake} × {Math.round(confidence * 100)} %)
            </span>
          )}
        </button>
      ) : (
        <div ref={feedbackRef} tabIndex={-1} className="mt-8 rounded-2xl bg-black/25 p-5 outline-none">
          <p className="font-display text-2xl font-bold">
            <span aria-hidden="true">{result.correct ? "✓ " : "✗ "}</span>
            {result.correct ? fr.table.right : fr.table.wrong}
            {!calm && <span className="mono ml-3 text-lg">{formatChips(result.payout)} {fr.wallet.chips}</span>}
          </p>
          <p className="mt-2 text-lg">
            <span className="sr-only">{fr.table.explanation} : </span>
            {hand.explanation}
          </p>
          <div className="mt-4 max-w-xl">
            <ScienceAnimation key={hand.id} scene={hand.scene} />
          </div>
          <button type="button" className="btn btn-accent mt-5" onClick={nextHand}>
            {index + 1 >= hands.length ? fr.table.seeResult : fr.table.next} <span aria-hidden="true">→</span>
          </button>
        </div>
      )}
    </div>
  );
}
