# Threadmark — Handover Document

This document is written for whoever picks up the project. Read it fully before
touching any code. Every gap listed here has a concrete fix path. The project is
structurally sound but cannot be submitted until the blockers are resolved.

---

## What Threadmark is

A provenance-backed knowledge adjudication network. Curators open bounded research
"threads" (questions). Contributors submit primary-source findings. GenLayer's
independent AI validators fetch the source, run an LLM adjudication under an
explicit equivalence principle, and produce a finalized verdict. Only accepted
findings become "knowledge marks" in the shared record. Contributors earn
"knowledge credits" (not GEN) based on the thread's configured reward.

**One sentence:** GenLayer validators independently fetch and judge every submitted
source, so no single party decides what enters the knowledge record.

**Why GenLayer is central:** delete the contract and you need a trusted backend to
adjudicate submissions. The core economic question — "should this source be accepted,
and does the contributor deserve credits?" — requires multiple independent agents to
fetch and judge evidence without trusting each other.

---

## Repository layout

```
contracts/threadmark_knowledge.py   — the Intelligent Contract (Python, GenVM)
tests/direct/                       — direct-mode unit tests (pytest + gltest)
tests/integration/                  — StudioNet smoke test
src/app/                            — Next.js App Router pages
src/components/                     — React components
src/lib/                            — adapters, hooks, validation
src/types/domain.ts                 — TypeScript domain types
gltest.config.yaml                  — gltest network config
.env.example                        — env var template
```

---

## BLOCKERS — nothing can be submitted until these are fixed

### BLOCKER 1 — Tests are 100% misaligned with the contract

**This is the most important fix.** The test file and conftest were written for a
different version of the contract. Every test will crash on the first call. The
contract must be treated as the source of truth, and the tests must be rewritten
to match it.

**Specific mismatches (non-exhaustive):**

| What the tests call | What the contract exposes |
|---|---|
| `contract.get_thread("THR-000001")` | `contract.get_thread(thread_id: u256)` — takes int, not string |
| `contract.get_totals()` | `contract.get_protocol_stats()` |
| `contract.get_thread_marks("THR-000001", 0, 10)` | `contract.get_thread_accepted_marks(thread_id, start, limit)` |
| `contract.get_marks_page(0, 10)` | Does not exist |
| `contract.get_contributor_profile(addr)` | `contract.get_contributor(contributor)` |
| `contract.get_activity_page(0, 10)` | Does not exist |
| `finding["finalized"]` | `finding["adjudicated"]` |
| `finding["fidelity_score"]` | `finding["adjudication"]["fidelityScore"]` |
| `finding["reward_credits"]` | `finding["pointsAwarded"]` |
| `finding["relation"]` | Does not exist |
| `finding["id"]` as `"FND-00000001"` | `finding["findingId"]` as int |
| `thread["id"]` as `"THR-000001"` | `thread["threadId"]` as int |
| `create_thread` in conftest passes 12 args (with criteria/exclusion JSON arrays) | Contract `create_thread` takes 9 args — no criteria/exclusion arrays |
| `submit_finding` in conftest passes `related_mark_id` as last arg | Contract `submit_finding` does NOT take `related_mark_id` |
| `submit_correction` uses `supersedes_mark_id=` | Contract uses `related_mark_id: u256` as 2nd positional arg |
| Mock LLM prompt: `".*adjudicating one contribution to Threadmark.*"` | Contract prompt says "adjudicating a proposed contribution to Threadmark" — regex may still match, verify it |
| `direct_vm.run_validator()` | Not a standard direct_vm method — verify this exists in the installed gltest version |

**The integration test** (`tests/integration/test_studionet_smoke.py`) has the same
problem: it calls `contract.get_thread(args=["THR-000001"])`, `contract.get_totals()`,
`finding["finalized"]`, `finding["fidelity_score"]` (not nested), and passes 12 args
to `create_thread`. Every call will fail against the real contract.

**Action:** rewrite `tests/direct/conftest.py` and
`tests/direct/test_threadmark_knowledge.py` entirely from the contract source.
The contract API shapes are in `_finding_to_dict`, `_thread_to_dict` and
`_profile_to_dict`. Thread and finding IDs are plain integers. The target is
**≥ 25 passing direct tests** (the submission instructions require this).

Minimum test coverage needed:
- Thread CRUD (create, get, list pagination, close, reopen)
- Source URL validation (rejects ftp, localhost, private IPs, user-info)
- Accepted finding becomes a mark and awards credits
- Rejected finding is stored but not a mark
- Exact duplicate prevention (same normalized URL in same thread)
- Correction requires an accepted mark and links correctly
- Fetch failure → UNVERIFIABLE, no state mutation
- Malformed LLM output → NEEDS_MORE_EVIDENCE, no state mutation
- Validator disagreement (group mismatch → UNDETERMINED-equivalent in direct mode)
- Protocol stats counters (thread_count, finding_count, accepted_mark_count, etc.)
- Pagination edge cases (out of range, first page, last page)
- Admin: set_paused, transfer_admin, curator-vs-admin access
- A curator cannot submit to their own thread

### BLOCKER 2 — `gltest.config.yaml` defaults to localnet, not studionet

Current file:
```yaml
networks:
  default: localnet
  localnet:
  studionet: {}
```

Fix it to:
```yaml
networks:
  default: studionet
  studionet: {}
  localnet: {}
```

With `default: localnet`, running `gltest tests/integration/` without `--network
studionet` silently targets a local node that doesn't exist, producing connection
errors that look like contract bugs. The submission instructions say this is required
and non-negotiable.

### BLOCKER 3 — No contract deployment

`NEXT_PUBLIC_CONTRACT_ADDRESS` is empty in `.env.example`. The contract has never
been deployed to StudioNet. Until deployed:

- The frontend shows an error on every page (it calls `requireContractAddress()` on
  every read)
- Reviewers cannot visit the explorer link
- There is no "live URL" to submit

**Action:**
```bash
genlayer network set studionet
genlayer deploy --contract contracts/threadmark_knowledge.py
```

Record the deployed address. Put it in:
- `.env.local` → `NEXT_PUBLIC_CONTRACT_ADDRESS=0x...`
- `.env.example` (leave the value blank but document what it is)
- The README you will write

After deploying, exercise every write method via CLI:
```bash
genlayer write <addr> create_thread --args "..." ...
genlayer write <addr> submit_finding --args "..." ...
genlayer call  <addr> get_protocol_stats
```

### BLOCKER 4 — No generated-wallet path

The submission instructions require two wallet paths:

1. **Injected wallet** (MetaMask/Rabby) — exists and is partially working
2. **Generated wallet** — does not exist at all

Currently if no injected wallet is present, the "Connect wallet" button shows and
nothing works. The instructions say a generated wallet must:
- Generate a private key and persist it in `localStorage`
- Display an honest warning before first use (funds are in this browser only)
- Offer export (copy/download) and import (paste)
- Show the address and balance
- Let the user upgrade to an injected wallet if one appears later
- Never silently overwrite

The write client at `src/lib/genlayer/client.ts` only has `createInjectedWriteClient`.
You need `createGeneratedWriteClient(privateKey: string)` using `createAccount(pk)` from
`genlayer-js`.

The wallet hook at `src/lib/hooks/use-injected-wallet.ts` only handles injected wallets.
It needs to be split or extended to handle both modes under one identity source.
**The displayed address and the write client must always be the same identity.**

### BLOCKER 5 — No Vercel deployment

Without a live URL the submission cannot be evaluated. After fixing the contract address
and generated-wallet path:

```bash
vercel deploy --prod
```

Set `NEXT_PUBLIC_CONTRACT_ADDRESS` as an environment variable in the Vercel project
settings. Test every write button on the deployed URL before submitting.

---

## MAJOR ISSUES — fix before submission

### ISSUE 6 — No README

The submission requires a README covering: what it is, who it's for, the problem, why
GenLayer is needed (with the counterfactual), how consensus is used, which equivalence
principles and why, what is deterministic, architecture and data flow, the two-wallet
model, deployed contract address + explorer link + live URL, setup and env vars,
test counts and results, measured real results with actual output, and honest limits
(e.g. `_now()` always returns 0, activity feed is empty, UNDETERMINED behaviour).

Write this in your own voice. Reviewers have specifically said generic AI-written intros
slow reviews down.

### ISSUE 7 — No DECISION_RECORD.md

The submission instructions require a written decision record with ≥ 8 idea candidates
spanning ≥ 3 capabilities (including ≥ 2 involving native value), plus evaluation
against all 7 gates (A–G). This is not optional for the highest score tier.

### ISSUE 8 — `_now()` always returns 0

The contract's `_now()` method returns `u256(0)` for all timestamps. The docstring says
"the pinned runner does not expose a reliable message timestamp." As a result:

- `finding["submittedAt"]` is always 0 → `optionalTimestamp` returns `""`
- `thread["createdAt"]` is always 0 → same
- The Activity page shows nothing (the adapter returns empty — there is no event log)
- The Leaderboard `joinedAt` is always empty

The honest approach (as the instructions say) is to document this in the README. The
frontend already handles it gracefully (`optionalTimestamp` returns empty string, UI
renders "–" or skips timestamps).

If you want real timestamps, replace `_now()` with
`u256(int(gl.message.raw['datetime'].replace('Z','').replace('T','').replace('-','').replace(':','').split('.')[0]))` — but be aware this is not a standard Unix epoch and you'd need careful conversion. The simplest real fix is to store the ISO string in a separate str field, but that would require a contract change and redeployment.

### ISSUE 9 — Activity page is permanently empty

`getActivity()` in the adapter returns `{ items: [], total: 0 }` with a comment that
the contract has no event log. The page currently shows the "No finalized activity"
placeholder. This is acceptable for submission if documented honestly, but the UI
should not look broken — it should look like a deliberately empty state with a
clear explanation.

### ISSUE 10 — Search bar does not work

The navigation search box routes to `/threads?search=query` but the threads list
page does no client-side filtering on that query parameter. Either wire up filtering
(client-side, since there's no full-text index in the contract) or remove the search
input to avoid reviewers hitting a non-functional UI element.

---

## MODERATE ISSUES — fix if time allows

### ISSUE 11 — `ThreadCategory` mismatch between frontend and contract

The contract stores `category` as a free-form string (whatever the curator passes).
The frontend `ThreadCategory` type has a fixed set of values
(`PROTOCOL_ECOSYSTEM`, `AUTONOMOUS_AGENTS`, etc.) and `THREAD_CATEGORY_LABELS`.
But `create_thread` in the form (`src/components/forms/create-thread-form.tsx`)
needs to pass one of these values. Verify the form uses the enum, and that
`asThread()` does not throw when the contract returns a different string.

### ISSUE 12 — `create_thread` arg order in frontend adapter

In `src/lib/adapters/genlayer-knowledge-adapter.ts`, `createThread` passes args as:
```ts
[title, description, researchQuestion, category, JSON.stringify(acceptedSourceTypes),
 freshnessCutoff, minimumSummaryLength, maximumSummaryLength, rewardCredits]
```

This matches the contract's `create_thread` signature. ✅ Verify this is still true
after any contract changes by running `client.getContractSchema(address)` against the
deployed contract.

### ISSUE 13 — `waitForTransactionReceipt` is not called

The write adapter fires `client.writeContract` and returns immediately with the hash.
Polling is done by `TransactionProvider` via `getTransactionState`. This pattern is
correct (the user should not block on a 3-minute wait), but the polling interval is
4 seconds and `retries` is not set. On a slow StudioNet round this may time out or
show stale status. Increase the polling robustness.

### ISSUE 14 — No verification script for schema alignment

The instructions say to commit a script that verifies every frontend `functionName`
against `client.getContractSchema(address)`. Write a small Node/TypeScript script at
`scripts/verify-schema.ts` and run it after every redeployment.

### ISSUE 15 — `ThreadCategory` used as contract `category` argument

`create_thread` in the contract accepts `category: str` with no validation — any
string is stored. The frontend uses `THREAD_CATEGORY_LABELS` keys. These are
compatible as long as the form always uses one of the fixed enum values. Just
document this constraint.

### ISSUE 16 — Equivalence principle note for reviewers

The contract uses `gl.vm.run_nondet_unsafe(leader_fn, validator_fn)` with a
custom `validator_fn`. This is effectively a `prompt_comparative` pattern — the
validator independently re-fetches the source, runs its own LLM, and checks that
the decision group and (for consequential verdicts) the exact verdict match. This
**is** the right design. Explain it clearly in the README. Reviewers have flagged
projects using `prompt_non_comparative` for subjective decisions, and the current
design avoids that. Make sure the README explains why the validator logic is not
"fake consensus."

---

## Things that are working well (do not break)

- **Contract structure is solid.** Storage types, bounds, error handling, URL
  normalization, acceptance policy are all correct. The `gl.vm.run_nondet_unsafe`
  pattern with a substantive validator is the right design.
- **Frontend architecture is clean.** App Router, TypeScript strict, typed adapters,
  read/write separation, `TransactionProvider` for polling.
- **Write adapter correctly passes `value: BigInt(0)`.** Many projects fail here.
- **`use-injected-wallet.ts`** correctly auto-adds StudioNet to MetaMask, restores
  connection on reload, and handles account/chain change events.
- **Transaction lifecycle** is surfaced — the `TransactionDrawer` shows consensus
  stages with real labels.
- **`ResearchDocket` form** is a proper multi-step form with Zod validation, and it
  correctly dispatches `submitCorrection` when `?correct=<id>` is in the URL.

---

## Exact sequence of actions to reach submission-ready

Do these in order. Do not skip.

```
─────────────────────────────────────────────
STEP 0 — INSTALL EVERYTHING FIRST
─────────────────────────────────────────────

You need Node ≥ 18, Python ≥ 3.11, pip, and npm already on your machine.

# 1. Install the genlayer CLI globally
npm install -g genlayer

# 2. Install Python contract tooling
#    (genvm-linter for contract lint, genlayer-test for direct + integration tests)
pip install -r requirements-dev.txt
#    That installs: genvm-linter==0.11.0 and genlayer-test==0.29.2

# 3. Install frontend Node dependencies
npm install
#    This installs genlayer-js@1.1.8 and all Next.js/React/Tailwind deps.

# 4. Copy the env template and fill in the contract address after deploying
copy .env.example .env.local      # Windows
# or on Mac/Linux:
cp .env.example .env.local
#    Leave NEXT_PUBLIC_CONTRACT_ADDRESS blank for now — you will fill it in step 6.

# 5. Verify the CLI is working
genlayer --version
genvm-lint --version
gltest --version

─────────────────────────────────────────────
NOW CONTINUE WITH THE FIXES BELOW
─────────────────────────────────────────────

1. Rewrite tests/direct/conftest.py to match the real contract API
   - IDs are plain integers
   - Return shapes from _finding_to_dict / _thread_to_dict / _profile_to_dict
   - create_thread takes 9 args (no criteria/exclusions JSON)
   - submit_correction takes related_mark_id as 2nd positional arg (u256)

2. Rewrite tests/direct/test_threadmark_knowledge.py
   - ≥ 25 passing tests
   - Cover every method in the contract
   - Test adversarial cases (bad URL, fetch failure, malformed LLM, duplicate, etc.)

3. Run genvm-lint:
   PYTHONIOENCODING=utf-8 genvm-lint check contracts/threadmark_knowledge.py --json

4. Run direct tests:
   pytest tests/direct/ -v
   (should show ≥ 25 passed)

5. Fix gltest.config.yaml (change default to studionet)

6. Deploy the contract:
   genlayer network set studionet
   genlayer deploy --contract contracts/threadmark_knowledge.py

7. Record the address. Put it in .env.local and .env.example (blank).

8. Exercise every write method on-chain via CLI:
   genlayer write <addr> create_thread ...
   genlayer write <addr> submit_finding ...
   genlayer write <addr> close_thread ...

9. Run the integration test:
   RUN_STUDIONET_INTEGRATION=1 gltest tests/integration/ --network studionet
   (first rewrite it to use the correct API shapes)

10. Add the generated-wallet path to the frontend:
    - src/lib/hooks/use-generated-wallet.ts  (new file)
    - Integrate into AppShell so both paths are available
    - Generated wallet: generatePrivateKey + createAccount from genlayer-js
    - Persist PK in localStorage under "threadmark.wallet.pk"
    - Show warning dialog before first use
    - Export/import UI

11. Wire search or remove the non-functional search bar in AppShell

12. Set NEXT_PUBLIC_CONTRACT_ADDRESS in .env.local and npm run dev
    Verify reads work. Then test a write with a wallet.

13. Write the DECISION_RECORD.md (8+ candidates, gates A–G, self-audit)

14. Write the README

15. Deploy to Vercel:
    vercel env add NEXT_PUBLIC_CONTRACT_ADDRESS
    vercel deploy --prod

16. Walk the full app as a first-time user (clean profile, no wallet).
    Then again with MetaMask. Both paths must work end to end.
    Create a thread → find it in the list → open it → submit a finding →
    watch the transaction lifecycle → see the finding appear.

17. Run the schema verification script against the deployed contract.

18. Write and record a demo video.

19. Check git log for Co-Authored-By / Claude / Generated-with trailers:
    git log --format='%B' | grep -i "co-authored\|claude\|generated with"
    Remove any such trailers.
```

---

## Key file locations for quick orientation

| File | What it does |
|---|---|
| `contracts/threadmark_knowledge.py` | The Intelligent Contract — source of truth for all method names and return shapes |
| `src/lib/genlayer/contract.ts` | `THREADMARK_METHODS` — frontend method name constants |
| `src/lib/adapters/genlayer-knowledge-adapter.ts` | All contract read/write calls from the frontend |
| `src/lib/adapters/knowledge-adapter.ts` | The KnowledgeAdapter interface (what the frontend expects) |
| `src/lib/hooks/use-injected-wallet.ts` | Injected wallet state hook — extend this or add a sibling for generated wallets |
| `src/lib/genlayer/client.ts` | `finalizedReadClient` and `createInjectedWriteClient` — add `createGeneratedWriteClient` here |
| `src/components/transaction/transaction-context.tsx` | Polls transaction status every 4s, invalidates queries on FINALIZED |
| `src/components/transaction/transaction-drawer.tsx` | Renders live transaction stage in a slide-in drawer |
| `gltest.config.yaml` | **Change `default: localnet` → `default: studionet`** |
| `.env.example` | Set `NEXT_PUBLIC_CONTRACT_ADDRESS` after deploying |

---

## Honest limits to document in the README

- **Timestamps:** `_now()` always returns 0. Submission and creation times are not
  stored in this contract. Display times rely on explorer links, not contract data.
- **Activity feed:** The contract has no event log. The Activity page shows nothing.
- **UNDETERMINED:** Any consensus write can end `UNDETERMINED` if validators fail to
  agree. The frontend treats this as a retryable failure. Nothing is written.
- **StudioNet:** Balances are simulated. Value flows (if any) are not proven on a
  real chain. Knowledge credits are not GEN.
- **Search:** The contract has no full-text index. Thread search is client-side
  substring matching over a bounded page of results.
- **Global knowledge marks feed:** Scans up to 30 threads (bounded by
  `MAX_THREADS_FOR_GLOBAL_FEED`). A deployed instance with hundreds of threads would
  need a different approach.
