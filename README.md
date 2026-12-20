# Two loops can finish together and still drift

Loop Timing Lab turns the frame counts of two music loops into one of seven worked examples. A local Node script calculates the timing. A quoted path fetches the relevant card from a pinned Knolo image. A receipt identifies the lookup. The arithmetic has its own tests.

## See the failure in under a minute

Use Node 24 or later. This part has no dependencies or network requests.

```sh
node scripts/smoke.cjs
node diagnose.cjs mixed --read
node diagnose.cjs - < examples/custom.json
```

A and B play four beats at 120 BPM and 48 kHz. A contains 96,000 frames. B starts 1,200 frames late but contains one fewer frame. At each boundary compare B with A, with a positive number meaning B is later.

| Completed cycles | 0 | 1 | 600 | 1,200 | 1,201 |
| --- | ---: | ---: | ---: | ---: | ---: |
| B minus A in ms | +25 | +24.9792 | +12.5 | 0 | −0.0208 |

An end-only test would pass at 1,200. One more cycle puts B ahead again. The selector returns [One endpoint hides the problem](skills/endpoint-cancellation/SKILL.md). Its saved example used [this receipt](receipts/endpoint-cancellation.receipt.json), [verification](receipts/endpoint-cancellation.verify.json) and [citation](receipts/endpoint-cancellation.cite.json). Running the offline calculator reads those references and generates no fresh receipt.

Try `node diagnose.cjs phrase --read`. At 123 BPM, a four-beat loop has a nonintegral frame count. The shortest **whole phrase** fitting both 48 kHz and 44.1 kHz is 41 repeats or 80 seconds, with 3,840,000 and 3,528,000 frames.

## Use your own measurements

Edit a copy of [the sample](examples/custom.json), then read it through standard input. BPM ranges from 20 to 320 with up to three decimals. Use 1–32 beats, 1–65,536 repeats and two layers with 8,000–384,000 Hz, 1–500,000,000 frames per cycle and an optional signed start offset in frames of up to two seconds. Count one stereo frame as one time step. A layer's offset uses its own sample rate.

```sh
node diagnose.cjs - < examples/custom.json
node diagnose.cjs - --phrase < examples/custom.json
```

The seven [fixtures](examples/cases.json) cover one-frame drift, fixed delay, shared beat error, a shared early start, exact cancellation at one boundary, equal durations across sample rates and whole-phrase export. The result names an **example**. Your direction, magnitude or meeting cycle can differ. The selector also returns measurements when no card applies. It only accepts structured timing data. A card cannot diagnose clicks, loudness, resampling quality, Bluetooth latency or the musical intent of a pickup.

## Verify the image and replay the seven lookups

Use a fresh checkout. The optional install reads the npm registry using the included lockfile. No package scripts run during installation. The local replay builds a new image with `@knolo/box` 0.1.2, mounts it by SHA-256, opens `@knolo/mcp` 0.2.4 over stdio, reads all 51 sections, exports seven new receipts and runs `@knolo/cli` 6.2.11 against the saved and fresh bundles. It also checks a path that does not exist.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node scripts/replay.cjs .replay
node node_modules/@knolo/cli/bin/knolo.mjs receipt verify receipts/endpoint-cancellation.receipt.json --pack skills.v5
node node_modules/@knolo/cli/bin/knolo.mjs receipt cite receipts/endpoint-cancellation.receipt.json --pack skills.v5
```

Choose an unused output path each time. Keep generated files local. They contain logs, local paths and fresh receipt IDs. The script uses new working directories and sets a temporary HOME for the Knolo tools. This is for reproducibility and does not sandbox software.

- [Image](skills.v5) SHA-256 `01abe339b9aaa59b3135f0cb788339f5ffa837a287b58dba64091223e7d30b41`
- [State root](pin.json) `sha256-340cc9c06d4f18ac9ecec4323a699ff4407975b3d248422ddbac0c2211ba1327`
- [Policy](policy.json) allows only chunk reads and queries for `box:reader`.
- [Saved lookup table](evidence/lookups.json), [seven sets of CLI results](receipts/), [offline checks](evidence/offline.txt), [versions](evidence/packages.txt) and [two replay runs](evidence/replay.txt).

## Why match by path

The calculator selects the card before retrieval. Use both server `maxHits: 20` and request `limit: 20`. The card about whole phrases has nine sections. The default cutoff of eight omitted its next action in a recorded trial. The test checks every nonempty source line by locator and compares the returned text with each source section.

A search hit alone can point to an irrelevant card. In an exploratory exercise, only 10 of 28 covered English questions put the intended example first, and all eight out-of-scope English prompts returned a hit. These are internal observations. The reproducible test covers the seven path queries and a missing path. We make no general language-search claim.

Knolo records the source of a lookup. A receipt does not certify musical advice, the calculator, or which files a player actually looped. Always measure the active loop region. The model uses a constant tempo, fixed playback rates and equal cycle indices.

See Knolo’s [pack and mount guide](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/pack-share-mount.md), [receipt bundles](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/receipt-bundle.md) and [verified answers](https://github.com/HiveForensics-AI/knolo-core/blob/main/docs/guides/verified-answer.md).

## Authorship and terms

OpenAI Codex and Anthropic Claude agents created this original pack, calculator, tests and documentation. The measurements use synthetic examples. Only the seven Markdown cards are in the image. The generic test labels `receiver` and `local-check` remain in the original receipts.

The original pack, source, examples, documentation and replay evidence are available under the [Apache License 2.0](LICENSE). External tools listed in the lockfile retain their own licenses. This repository is a standalone Lane 3 entry for the [Knolo Open-Source Challenge](https://github.com/HiveForensics-AI/knolo-core/issues/294).
