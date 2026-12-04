# 09 — Risks and safety

## Project risks

| Risk | Likelihood | Impact | Mitigation |
|---|---|---|---|
| **Medical errors** in lessons or AI output | Medium | High | Sourced content; named reviewer; draft/reviewed status; AI grounded and validated; labels; report button |
| **Too much scope** ("everything") | High | High | Build the engine + one full module; show the rest as locked; freeze features 2 h before the end |
| **AI fails in the demo** | Medium | High | Static fallback, caching, tested with no key |
| **Casino feels like a gimmick** | Medium | Medium | Keep betting central to learning (calibration), make Table the assessment engine, calm mode proves it is a layer |
| **Late accessibility problems** | Medium | High | Build accessible components from the first day; test protocol in `docs/06` |
| **Main-project mismatch** (add-on vs main) | Unknown | High | Resolve at step 0.1; if add-on, embed in the main project |
| **Content bottleneck** | High | Medium | Dedicated Content owner; write in parallel; reuse the boss from lesson questions |
| **Harmful design (anxiety, pressure)** | Low | High | No timers, no loss of progress, calm mode, gentle copy |
| **Licence/copyright issues** in content | Medium | Medium | Paraphrase, cite, log licences; use open/public sources |
| **API key leak** | Low | High | Server-side only; `.env` ignored; `.env.example` only |
| **Demo infrastructure failure** | Medium | High | Deploy early; backup recording; local run instructions |

## Medical content policy

1. **Educational only.** The app teaches concepts and reasoning. It does not diagnose, treat or advise.
2. **Every fact has a source** in `content/sources.json`. Prefer public health authorities and open educational material. Use only **real, verified URLs**. Record licence and access date.
3. **Paraphrase; do not copy.** Check licences before reusing anything.
4. **Review:** content is `draft` until a named reviewer marks it `reviewed`. Production mode shows only reviewed content (for the demo, clearly mark any draft).
5. **Numbers:** statistics come from cited sources and are stored as parameters; the app computes derived values.
6. **Fictional cases only.** No real patients, no identifiable data, no real people's health stories.
7. **No dosing, no treatment decisions, no symptom checking** for the learner.
8. **Sensitive topics:** avoid graphic content, self-harm, eating-disorder specifics, or anything that could distress. Mental-health content stays at general-literacy level and points to help resources.
9. **Corrections:** keep a visible "Signaler une erreur" action and a changelog of content fixes.
10. **Real vs imagined (museum re-scope):** exhibits about 2006–2026 are real and fully sourced; exhibits about 2027–2046 are **fiction** with a human-written fiction note and the fixed on-screen label "Futur imaginé — œuvre de fiction". We never claim to know the real future. Imagined medical exhibits never describe a treatment, test or product as real, available or approved, and never contain dosing or advice. Validation rules: `docs/04` (museum fields) and `docs/23` §8.
11. **Reader confusion risk:** because imagined medical technology can be mistaken for real, the label is mandatory on the exhibit, its Table hands, its card and its text equivalent, is not removable by calm mode or reading level, and the « Réel ou imaginé ? » hand teaches the difference explicitly.

## Disclaimers (use in app footer, onboarding, README)

**French:**
> MuséOdds est un outil pédagogique. Les cas présentés sont fictifs. Il ne fournit ni diagnostic, ni conseil médical, ni avis thérapeutique. Pour toute question sur votre santé, consultez un professionnel de santé. En cas d'urgence, appelez le 15 (SAMU) ou le 112.

**English:**
> MuséOdds is an educational tool. Cases are fictional. It does not provide diagnosis, medical advice or treatment recommendations. For any question about your own health, consult a health professional. In an emergency, call your local emergency number.

**AI label (on generated text):**
> Généré par IA à partir de contenus vérifiés — peut contenir des erreurs. [Signaler une erreur]

**AI refusal message (fixed text):**
> Je ne peux pas donner de conseil médical ni de diagnostic. Pour votre santé, parlez à un médecin ou un pharmacien. Je peux en revanche vous expliquer le concept que vous êtes en train d'apprendre.

(Check emergency numbers and wording with the reviewer.)

## Ethical casino rules

We borrow casino **mechanics**, not harms.

- **No real money**, no payments, no crypto, no purchases.
- **No variable-reward loot boxes**: cards are earned deterministically and shown in advance.
- **Bounded losses:** only the pot is at risk; banked chips, lessons, cards, XP and rank are safe; chips refill.
- **No pressure tactics:** no countdown timers, no streak-loss guilt, no "last chance" nags; streaks can be disabled.
- **Opt-in risk:** cash-out is the default path; double-down is a clearly explained choice showing exactly what is at risk.
- **Fictional stakes:** bets are on fictional cases, never the learner's own health.
- **Calm mode** available everywhere.
- **No public leaderboards** by default, to avoid discouraging beginners.
- **Transparency:** the Lucky Review wheel shows its weights; the scoring rule is explained in the UI ("honest confidence earns the most").
- A **house-edge page** explicitly teaches why real gambling loses on average.

## Privacy

- No accounts. Progress in the browser's localStorage only.
- No personal data collected or sent to the AI; only item ids, answers, confidence and mastery numbers.
- Do not log raw user text in production.
- Explain data handling in a short privacy note: "Everything stays in your browser."

## Security basics

- API key only on the server; `.env*` in `.gitignore`.
- Validate all inputs to `/api/ai/*`; cap sizes; rate limit.
- Treat user text as untrusted in prompts.
- Sanitize any rendered AI text (no raw HTML).
- Dependencies: install from the official registry; keep the lockfile.

## Review log (fill in)

| Date | Item | Reviewer | Outcome |
|---|---|---|---|
| | | | |
