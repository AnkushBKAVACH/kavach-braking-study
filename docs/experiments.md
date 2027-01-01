# Engineering notebook · Cases 3–14

[Open the laboratory](https://ankushbkavach.github.io/kavach-braking-study/lab.html#3) · [Calculation module](../src/route.js) · [Experiments](../src/experiments.js) · [Tests](../tests/route.test.js)

## System boundary

The examples explore mathematical sensitivity. The controller, allowances and fault logic are project choices. They do not reproduce an onboard product. No radio inputs, actuator outputs, certified braking curves, safety factors or operational recommendations are included.

```mermaid
flowchart TD
  A[Train type and length] --> B[Equivalent response time]
  C[Brake percentage] --> D[Speed bands]
  E[Two route grades] --> F[Distance integration]
  D --> F
  B --> G[Target comparison]
  F --> G
  G --> H[Sampled decision]
  H --> I[Latched demand]
  I --> J[Delay and point mass]
  K[Injected fault] --> J
  K --> H
  J --> L[Speed and remaining distance]
  L --> H
  H --> M[Event trace]
```

The target comparison and dynamic run are separate experiments. Case 8 compares several targets at one speed. Cases 10 and 11 simulate a single stop. The filters in one case do not silently change another. A case link restores its preset.

## Model and units

**03 · Equivalent response.** The historical conversion equations follow SUBSET-026-3 v3.4.0 Appendix A.3.7–A.3.9 within the chosen study limits. See the [passenger model](design.md). Write x = length in hundreds of metres and y = max(4,x). For a stop target the times in seconds are as follows.

| Brake position | Service | Emergency |
|---|---|---|
| Passenger P | 3 + 1.5x + 0.10x² | 2.30 + 0.17y² |
| Freight P | 3 + 2.77x | 2.30 + 0.17y² |
| Freight G | 3 + 2.77y | 12 + 0.05x² |

The length range is 100–900 m. At 700 m the freight service curves coincide. Try 200 m and observe the floor in the G case. In Case 5 select each brake position to compare the emergency response too.

**04–05 · Integrating backwards.** Distance x along the route is positive before the final stop. The train moves towards decreasing x. Start at the target coordinate and its final speed. In each speed band, spend the available change in squared speed divided by 25.92 using the effective rate in m/s². Split exactly at the grade boundary if reached first. Add the equivalent delay distance at constant initial speed once. The rate is the basic rate times the effort fraction plus 9.81 × signed grade in per mille / 1100. This assumes 10% rotating mass and one representative gradient at a point. Train length does not average the gradient.

For example, at 72 km/h and λ 80%, the available quantity is 200 m²/s². The last 80 m on a 10‰ fall consumes 80 × (0.676 − 0.08918). The remainder uses the preceding rising grade. The delay adds 212 m for a 400 m passenger train.

**06 · Supervision.** At speed v in m/s let S and E be the two basic distances including equivalent delay. For this experiment only, permitted, warning, service and emergency boundaries are S + 12v, S + 9v, S + 6v and E. A bisection search inverts each monotone distance function over 0–120 km/h. The inverse table saturates at the study ceiling. No release speed, confidence correction or real supervision mode is modelled.

**07 · Uncertainty.** Evaluate the service curve at indicated speed plus the selected allowance and then add the position allowance. Only this case extends evaluation to 125 km/h. Where the first step has ended, the 120–125 km/h band uses the third polynomial. These allowances are deterministic sensitivity inputs, with no statistical interpretation.

**08 · Governing target.** For each active restriction, integrate from its target speed and add the restriction coordinate. For nonzero targets multiply equivalent time by 1.20 in P or 1.16 in G. If approach speed is already at or below the restriction, omit it. Select the largest start coordinate. At 90 km/h, change λ from 80% to 50% to change the governing restriction. The calculation does not propagate the train through sequential restrictions.

**09 · Degradation.** Compare baseline, extra delay alone, then extra delay combined with reduced basic rates. At 120 km/h, three extra seconds contribute 100 m, regardless of rate.

**10–11 · Feedback.** The train starts 200 m before the service threshold on level track. Every 0.1 s the model recomputes demand from actual remaining distance and speed. Service uses S + 6v plus the position allowance. Emergency uses E. Demand never decreases. During the equivalent delay, the previous effective brake remains active or the train coasts. Once active, the rate is sampled at the start of each interval. Advance by vΔt − aΔt²/2 and shorten the last interval to stop at zero speed. There is no traction, pressure build-up ramp, resistance, recovery or brake release. This is a sampled approximation. Timestep changes shift trigger times and band transitions. Distances shown to two decimal places are display values.

| Injection | Assumption | Evidence to examine |
|---|---|---|
| Service failure | No service response at its expected time | Confirmed failure requests EB unless EB was already demanded |
| Stale sensor | Synthetic invalid flag at 2 s | Emergency demand on invalid data |
| Weak brakes | 65% of nominal rate on both paths | Overshoot can persist despite escalation |
| Late response | Four additional seconds per demand | Compare event times with healthy run |

The CSV for Cases 3–9 contains the speed sweep and fixed inputs. Cases 10–11 export the selected trajectory, including demand and effective brake codes 0 coast, 1 service, 2 emergency. Negative remaining distance means overshoot. A positive stop margin can also be an undesirably early stop.

## 12 · Requirements and test evidence

From the repository root run `python3 verify.py` and `node --test tests/*.test.js` using Python 3.10+ and Node 18+. The Python command regenerates examples.csv. The tests check software behaviour within this model. No physical train measurements were used.

| ID | Requirement and acceptance check | Evidence |
|---|---|---|
| C01 | Larger threshold governs and overlap shift saturates | verify.py, integer and fractional sweeps |
| C02 | Preserve band continuity, cap service input, reject invalid values | tests/lambda.test.js L01–L05 |
| C03 | Apply the G floor correctly to a 200 m train | route.test.js C03 |
| C04 | Split at a grade break inside a speed band | C04, independent energy calculation |
| C05 | Reproduce level-track band sums from both directions | C05, 726 speed and percentage combinations |
| C06 | Invert the permitted boundary at 72 km/h | C06 |
| C07 | Include the upper band for a 122 km/h estimate | C07 |
| C08 | Change governing target at the stated settings | C08 |
| C09 | Separate delay and effort losses | C09 |
| C10 | End at zero speed with non-decreasing demand | C10, 100, 50 and 10 ms steps, 8 m numerical comparison tolerance |
| C11 | Detect the two discrete faults and expose the two overshoots | C11, default examples |
| C12 | Reject unsupported data and check plot values | C12 |
| C13 | Reproduce the four reference totals | C13 covers JavaScript only, [native runs pending](../matlab) |
| C14 | Preserve emergency dominance over all 24 combinations | C14 covers JavaScript only, [B proof pending](../formal) |

Cases 13 and 14 are independent exercises. The Simulink builder implements the fixed λ 80% static benchmark. The B machine covers demand arbitration only. Neither verifies the full feedback loop.
