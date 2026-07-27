# Threadmark Decision Record

## Candidate Set

| # | Candidate | Main capability | Native value? | Notes |
|---|---|---|---|---|
| 1 | Threadmark: provenance-backed research findings | Live web fetch + LLM adjudication + custom validator equivalence | No | Curators open bounded research threads; contributors submit sources; validators decide whether evidence enters the record. |
| 2 | Escrowed bug-bounty adjudicator | Live repository/web evidence + native escrow | Yes | A sponsor escrows GEN, a finder submits evidence, validators judge exploit validity before release/refund. |
| 3 | Milestone payment verifier | Web/API evidence + native milestone payout | Yes | Contractors claim completion against GitHub, deployment, or docs evidence; validators release staged funds. |
| 4 | Rendered-page compliance monitor | Web render screenshots + image/text judgment | No | Validators inspect rendered pages for required disclosures or broken claims. |
| 5 | Receipt authenticity registry | Image input + OCR-style semantic comparison | No | Users submit receipt/document photos; validators compare visible facts against merchant or issuer evidence. |
| 6 | Semantic duplicate registry | Embeddings + adjudicated novelty | No | A VecDB-backed registry checks whether a new claim is materially distinct from prior accepted claims. |
| 7 | Community grant appeal board | Cross-contract governance + LLM adjudication | Yes | A rejected grant can post a bond; validators compare evidence and slash/refund based on appeal quality. |
| 8 | Incident timeline keeper | Live web/API evidence + append-only corrections | No | Maintainers submit incident updates; validators distinguish confirmed facts from speculation and preserve corrections. |
| 9 | Dataset citation quality index | Web fetch + repository/package metadata | No | Researchers submit datasets and claims; validators judge whether citations actually support downstream use. |

## Gate Evaluation

| Gate | Threadmark answer |
|---|---|
| A: Counterfactual | Without GenLayer, a backend operator or moderator panel decides which sources become knowledge marks and who earns credits. The trust boundary collapses into one party. |
| B: Distrusting parties | Curators want high-signal research records; contributors want credit for accepted findings; readers want evidence that neither side hand-picked outcomes. |
| C: Irreducibly semantic | The core question is whether a source supports a contributor summary, is relevant to a bounded question, and is materially new. A parser cannot decide that. |
| D: Contract-side evidence | The contract fetches the submitted URL inside the nondeterministic leader/validator path. User claims are treated as inputs, not facts. |
| E: Repeat use | Research communities, ecosystem teams, and protocol scouts repeatedly need a shared record of what changed and why it was accepted. |
| F: Beyond submission | The product can grow into public ecosystem research threads, changelog verification, contributor reputation, and correction trails. |
| G: Latency budget | Thread creation is deterministic and fast. The slow consensus step is only the evidence submission, surfaced through a transaction drawer rather than a blocking modal. |

## Why Threadmark

Threadmark won because GenLayer is central to the main action: evidence is fetched and judged by the Intelligent Contract, then settled through independent validator agreement. The app still works as a read-only index without a wallet, but the product only becomes meaningful when a wallet submits a finding and consensus decides whether it survives scrutiny.

The value-heavy candidates were strong, especially bug bounties and milestone payments, but they carry more edge cases around refunds, appeal timing, and simulated StudioNet balances. Threadmark keeps the economic effect deliberately non-monetary while still making validator judgment consequential through credits, reputation, and permanent accepted marks.

## Self-Audit

The candidates span at least four capability families: live web retrieval, native value, rendered/image evidence, embeddings, and cross-contract governance. Candidates 1, 8, and 9 are related because all produce adjudicated knowledge records; they differ by audience and evidence source, but they are the closest overlap.

If web access did not exist, I would have picked the semantic duplicate registry using embeddings, because novelty and equivalence are still useful consensus questions. If native value were mandatory, I would pick milestone payment verification over bug bounties because the expected evidence is less adversarial and easier for reviewers to reproduce.

Threadmark's honest weakness is that it is a knowledge-credit system, not a real GEN payout system. That is intentional for this version: it lets the project prove the consensus and provenance loop first, then add value movement once the refund and appeal surface is designed carefully.
