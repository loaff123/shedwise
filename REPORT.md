# Fitting a lift plan to two treadle banks

## The problem

A shed is the opening made by raising a set of shafts. A pick is one pass of the weft. A skeleton tie-up can replace a dedicated treadle for each shed with combinations of pedals. [Handwoven documents the treadle shortage](https://handwovenmagazine.com/how-to-adjust-a-tie-up-for-your-loom/) and [the differences between jack and countermarch mechanisms](https://handwovenmagazine.com/skeleton-tie-up-on-a-countermarch/). The model here applies only to independent rising shafts.

[Tim’s Treadle Reducer](https://www.cs.earlham.edu/~timm/treadle/) already tackles skeleton tie-ups. Its [worked scenario](https://www.cs.earlham.edu/~timm/treadle/example1.html) uses 8 shafts and reduces a 14-treadle requirement to 10. Tide exercises that capacity with an independently constructed interleaved twill design. No external draft or image is included. The contribution here is a local workflow combining explicit foot banks, pick-frequency costs, proof status and interactive inspection of incorrectly tied cords. There was no user study or head-to-head comparison with that site.

## Model and implementation

Shaft 1 is bit 0. A pedal mask contains all shafts attached to the pedal. One foot may select zero or one pedal from its assigned bank. The set union of the two selections must equal the requested lift on every pick. Shared shafts are allowed under this ideal jack-loom model. Pedal layout within each bank is arbitrary. The solver never swaps the threading or reorders picks.

The ordered objective is the number of picks using both feet, then the number of installed pedals, then the total number of shaft connections. Repeated picks count each time. There is no model of lateral travel, changing foot fatigue, treadle depth, yarn tension or load. Two-foot count measures a specific action, not ergonomic comfort.

- engine.mjs searches in a worker for the web app and synchronously for the CLI. It groups repeated lifts for search, then expands a plan and verifies it in input order. A direct press always dominates a pair for the same lift.
- draft.mjs handles the WIF structural subset, the tie sheet, float lengths and reconstruction. A float is a consecutive run on either face. Warp floats wrap across the end of the pick sequence into the first pick. A shaft that stays in one state for the full repeat is reported as unbound. Weft runs end at the two fabric edges. The model counts threads, without predicting physical length.
- studio.mjs keeps the solver result separate from the experimental cords. fabric.mjs draws end 1 at left and pick 1 at top. Different software may orient a draft differently. The overview compresses large drafts. Use the movable 48 × 48 detail view for individual crossings. A changed cord blocks export until restored, even if another pedal compensates.

## Why a completed search is conclusive

For capacities L and R, at most (L + 1)(R + 1) − 1 nonempty sheds are possible, including single presses. If every required lift fits directly, zero paired picks is optimal and each distinct lift requires its own pedal to attain zero.

Otherwise choose an uncovered lift M. In any feasible completion, either one pedal equals M or a left and right pair of proper nonempty subsets of M has union M. Enumerate every such decomposition, including overlaps, reusing present pedals and adding missing ones. A solution with a pedal equal to M and a redundant companion is included via the single-pedal branch. Thus some branch is a subset of every feasible completion. Duplicate pedals in one bank can never help. Across banks they are allowed. Memoisation uses sorted banks and only identifies bank swaps when capacities are equal.

With k slots free, at most k further lifts can gain dedicated pedals. Grant the k largest remaining frequencies for an optimistic bound on paired picks. Prune only if this already exceeds a verified candidate. When all lifts can be played, spare pedals only improve paired picks by becoming dedicated. Install the most frequent missing lifts, breaking ties by fewer cords. The secondary and tertiary objectives are compared across all completed branches.

The search is exponential. Default limits are 90,000 unique states and 3.6 million work units counting state entries and examined decompositions. A stopped search reports limit, never impossible or optimal. The stored eight-shaft stress example in results.json exhausted the state limit without a plan. Its feasibility is unresolved.

## Evidence

All four sample plans were checked with a separate WIF reader, PyWeaving 0.0.7. Its warp/weft identities matched all 6,096 requested crossings. These are digital comparisons. No loom trial or fabric sample was available.

| Draft | Distinct sheds | L + R | Paired / picks | Cords |
|---|---:|---:|---:|---:|
| Harbour | 10 | 3 + 3 | 8 / 44 | 12 |
| Lattice | 16 | 4 + 4 | 16 / 32 | 8 |
| Tide | 14 | 5 + 5 | 12 / 42 | 24 |
| Steps | 6 | 2 + 2 | 6 / 18 | 5 |

For Harbour the four least frequent lifts each occur twice. At most six can be direct, so at least eight picks must use both feet. The plan attains that bound. For Tide all 14 lifts occur three times. Four indirect lifts require at least 12 paired picks. Its plan meets the bound as well.

Independent complete bank enumeration tested 640 seeded 2–4 shaft problems and 7 fixtures, including 512 picks. Across 14,607,427 bank pairs, all 511 optimum and 136 impossible outcomes agreed. The replay check rejected a damaged tie, an incorrect foot instruction and a falsified cord count. Tests also include a conflicting liftplan, sinking shed, repeated shaft, missing cell, float seam, 300 random float comparisons and a no-solution case. A separate negative control on Harbour adds shaft 1 to R1, producing 64 mismatches over eight picks starting at pick 8.

### Baselines

Seed 380927 generates 240 synthetic four-shaft inputs. Each contains 4–12 distinct lifts chosen without replacement and 20 additional picks sampled from those lifts. Each bank independently has two or three slots. All methods see the same input once, on one CPU thread. The exact method can spend substantially more computation.

| Method | Feasible plans returned |
|---|---:|
| One complete lift per pedal | 60 |
| One shaft per pedal, testing all bank assignments including duplication | 13 |
| Most frequent first, alternate banks, upgrade paired picks with spare slots | 73 |
| Completed search | 139 |

All 73 greedy successes tied the exact result on paired picks. The gain here is 66 additional feasible plans. This sample does not estimate how frequently a real weaver would benefit. Greedy failure alone proves nothing. See [raw inputs, outcomes, timing and hard case](results.json).

On Linux, Node 24.22.3, AMD EPYC 9V74, 30 measured calls after six warm-ups gave a Harbour median of 0.20 ms and p95 of 0.82 ms. Greedy p95 was 0.028 ms but it found no Harbour solution. The repeated 512-pick case gave p95 of 1.53 ms. Timings exclude parsing, worker startup, rendering and export.

## Interchange and scope

The [UK National Archives WIF entry](https://pronom.nationalarchives.gov.uk/fmt/2072) describes the INI-style WIF 1.1 format. The [WeavePoint manual](https://www.avlusa.com/downloads/WeavePoint%20V6%20Manual%20%282004%29.pdf#page=20) describes liftplan and tie-up/treadling representations. Shedwise reads complete one-based structural tables and explicit section declarations. Up to 64 source pedals may be described. It rejects ambiguous, sparse and multi-shaft threading. Outputs use an original two-colour palette. Retain the original file for colours, yarn and other settings.

Playwright tests Chromium in English and Simplified Chinese at 1280 and 390 CSS pixels under the project subpath. The suite includes local WIF imports, download and reconstruction, edit rejection, overlapping file reads, keyboard use, invalid and dense drafts, requests, reload and selected axe WCAG rules. This is viewport emulation and automated inspection. Physical phones, screen reader use and commercial loom control software remain untested. Test-only dependencies are locked. The running app requires no third-party libraries.
