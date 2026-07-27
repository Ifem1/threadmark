# Threadmark

Threadmark is **the living index of what changed**: a provenance-backed knowledge network where scouts submit evidence and a GenLayer Intelligent Contract adjudicates whether a finding is verifiable, relevant, faithful, informative, and genuinely new.

There is no mock adapter, fixture dataset, fake adjudication, placeholder API, conventional backend, or central approval panel. The UI reads finalized contract state through `genlayer-js` 1.1.8. Without `NEXT_PUBLIC_CONTRACT_ADDRESS`, it shows an explicit configuration state and never substitutes invented records.

## Trust model

1. A scout submits a source, summary, atomic claims, and novelty case in a wallet-signed transaction.
2. The contract’s leader independently retrieves the hostile web source and returns a constrained verdict and scores. Validators independently repeat the retrieval and judgment; verdicts must match and score differences must stay within explicit tolerances.
3. Accepted transactions enter GenLayer’s appeal/finality process. Finalized accepted findings become knowledge marks with source, contributor, decision, scores, reward credits, and correction links.

Threadmark is designed for **GenLayer StudioNet (chain 61999)**, a development environment. Knowledge credits are non-monetary and are not GEN. An accepted mark records validator-adjudicated judgment, not absolute or legally authoritative truth.

## Architecture

- `contracts/threadmark_knowledge.py`: pinned-runner GenVM Intelligent Contract with typed GenLayer storage, bounded pagination, URL normalization, deterministic validation/rewards, live web retrieval, defensive JSON parsing, and a custom leader/validator equivalence rule.
- `src/lib/adapters/knowledge-adapter.ts`: typed UI boundary.
- `src/lib/adapters/genlayer-knowledge-adapter.ts`: the only adapter implementation; maps finalized GenLayer records into domain types and real SDK statuses into product stages.
- `src/lib/genlayer/`: StudioNet chain config, generated-schema method map, client construction, and transaction status mapping.
- `src/components/transaction/`: one shared transaction drawer that polls submitted writes through leader evaluation, validator review, finality, finalization, or failure.
- `tests/direct/`: fast state, access, validation, reward, rollback, web/LLM-boundary, and validator-equivalence tests.
- `tests/integration/`: authorization-gated, no-mock StudioNet deployment and real consensus smoke flow.

All public contract reads use the SDK’s `latest-final` transaction-state variant. Pending state is displayed only for a transaction hash returned by a real write.

## Windows PowerShell setup

Requirements: Node.js 20+, npm, and Python 3.12.

```powershell
npm install
py -3.12 -m venv .venv
& .\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt
Copy-Item .env.example .env.local
npm run dev
```

Open `http://localhost:3000`.

Environment variables:

```dotenv
NEXT_PUBLIC_DATA_MODE=studionet
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
RUN_STUDIONET_INTEGRATION=0
```

Current StudioNet deployment:

- Contract: `0x30CF803AdA6F6db8167053d3858a2cf82d83F3d9`
- Deploy transaction: `0x2b51b556bd1549bcb5b4c0b104a3908130de57b925f10200e09d6e12e25b6cfd`
- Smoke create thread: `0x4dddf9566f9fcd8e692ed90ea2dc6be89364d00870b2ce647c6eed86e8325028`
- Smoke submit finding: `0xe70330f32f570298ff2493b98788c088ec38969bf118ce9ee40c90199e25be0a`
- Smoke close thread: `0x1f9d94ec2db175db13ce463a660f11e6312d566c9c3fff3c1cbb0d7b97efe6de`
- Observed stats after smoke: `threadCount=1`, `findingCount=1`, `acceptedMarkCount=1`, `totalCreditsAwarded=100`

`RUN_STUDIONET_INTEGRATION=1` explicitly authorizes the integration test to deploy a fresh contract and perform writes. Do not enable it merely to collect tests.

## Wallet model

Threadmark supports two write identities and keeps the displayed address aligned with the signer used by `writeContract`.

- **Injected wallet:** MetaMask, Rabby, or another EIP-1193 wallet. The app requests accounts, switches/adds StudioNet, and writes with that account.
- **Generated wallet:** if no injected wallet is available, the app can generate a browser-local private key under `threadmark.wallet.pk`. It shows a warning before first use, supports copy/download export, paste import, and never overwrites an existing generated key without confirmation.

StudioNet is gasless for this project path. The generated wallet balance display is best-effort because the SDK exposes chain balance through the client, not through the contract.

## Quality gates

```powershell
& .\.venv\Scripts\genvm-lint.exe check contracts\threadmark_knowledge.py --json
& .\.venv\Scripts\python.exe -m pytest tests\direct -v
npm run lint
npm run typecheck
npm run build
npm run verify:schema   # after NEXT_PUBLIC_CONTRACT_ADDRESS is set
```

Current local result: `41 passed` for `tests/direct` on Windows with `genlayer-test==0.29.2`.

The real StudioNet test is intentionally side-effect gated:

```powershell
$env:RUN_STUDIONET_INTEGRATION = "1"
& .\.venv\Scripts\gltest.exe tests\integration -v -s --network studionet
Remove-Item Env:RUN_STUDIONET_INTEGRATION
```

It uses real web retrieval and validator consensus. A skipped test is not an integration pass.

## StudioNet deployment handoff

Deployment is an external state change and is not performed automatically.

```powershell
npm install --global genlayer
genlayer network set studionet
genlayer network info
genlayer account
genlayer deploy --contract contracts\threadmark_knowledge.py
```

StudioNet is gasless; a `0 GEN` balance is expected. After deployment, do not assume lifecycle finality means execution success:

```powershell
genlayer receipt <TX_HASH> --stdout --stderr
genlayer receipt <TX_HASH> --status FINALIZED
genlayer schema <CONTRACT_ADDRESS>
genlayer code <CONTRACT_ADDRESS>
genlayer call <CONTRACT_ADDRESS> get_totals
```

Only after the receipt shows execution success should the deployed address be added to `.env.local` as `NEXT_PUBLIC_CONTRACT_ADDRESS`. Restart the Next.js process after changing public environment variables. The repository intentionally keeps `.env.example` blank:

```dotenv
NEXT_PUBLIC_CONTRACT_ADDRESS=
```

## Routes

| Route | Purpose |
|---|---|
| `/` | Living index, finalized marks, active briefs, ledger, trust model |
| `/threads` | Searchable/filterable research catalogue |
| `/threads/[threadId]` | Brief, timeline, structured knowledge map, rejected record |
| `/threads/new` | Wallet-backed curator docket |
| `/submit` | Multi-stage research docket and real write |
| `/findings/[findingId]` | Finding, verdict, scores, consensus, provenance |
| `/knowledge` | Finalized accepted record |
| `/knowledge/[markId]` | Permanent-style knowledge record and correction action |
| `/contributors/[address]` | Separated reputation dimensions and finding history |
| `/leaderboard` | Quality-oriented contributor rankings |
| `/activity` | Dense finalized contract activity ledger |
| `/about` | Product limits, two-layer GenLayer architecture, security model |

## Design system

The interface is an “editorial intelligence terminal”: archive-paper surfaces, visible rules, serif research records, monospace provenance, stamped verdicts, asymmetrical evidence rails, and restrained vermilion accents. Newsreader, Space Grotesk, and IBM Plex Mono load through `next/font`. The layout is keyboard navigable, reduced-motion aware, and verified without horizontal overflow at 360px.

## Current boundaries

- Semantic duplicate context is deliberately bounded to the latest 20 accepted marks in a thread.
- The contract rejects local/private sources conservatively and currently rejects bracketed IPv6 hosts.
- Corrections append new records; they do not rewrite history.
- Rewards are deterministic knowledge credits only. No native GEN payout is implemented.
- Arbitrary finalized records do not contain their own transaction hash because GenVM does not expose a safe self-transaction-hash storage primitive. The UI tracks hashes for writes it submits and links those to the StudioNet explorer.
