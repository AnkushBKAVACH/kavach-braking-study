# From train data to a stopping-distance estimate

[Run Case 2](https://ankushbkavach.github.io/kavach-braking-study/lambda.html) · [Model](../src/lambda.js) · [Tests](../tests/lambda.test.js)

## System boundary

The question is how train data affect basic braking performance on level track. The output is a distance estimate for a single initial speed and a stop target. The browser repeats the calculation for every 0.1 km/h to draw the curves.

```mermaid
flowchart TD
  W[Rated braked weight and train mass] --> R[Brake percentage]
  R --> S[Service input capped at 135%]
  R --> E[Emergency input]
  S --> P[Build separate speed profiles]
  E --> P
  V[Approach speed] --> D[Sum band distances]
  P --> D
  L[Train length and passenger P position] --> T[Equivalent times]
  V --> B[Distance during build-up]
  T --> B
  B --> O[Separate service and emergency totals]
  D --> O
  O --> C[Graph and calculation trace]
  O --> F[CSV]
```

Case 1 starts from prescribed rates and compares two intervention thresholds relative to an end of authority. Case 2 estimates two basic stopping distances relative to one target. Feeding these totals directly into Case 1 would double-count delay and mix two different models.

## Calculation review

- **Input** — λ = 100 × summed rated braked weight in tonnes / train mass in tonnes. An 80% value does not mean that 80% of the brakes work.
- **Conversion** — Let p be the appropriate percentage for each path. The first step ends at 16.85 × p^0.428 km/h and has rate 0.0075p + 0.076 m/s². Above that boundary, apply the applicable cubic up to 100 and 120 km/h. Skip empty bands. Coefficients are in [brakeProfile](../src/lambda.js).
- **Integration** — Each traversed band contributes (upper speed² − lower speed²)/(25.92 × rate) metres for speeds in km/h. The factor 25.92 equals 2 × 3.6². The solver uses unrounded band edges.
- **Equivalent time** — With x = length in hundreds of metres, service time is 3 + 1.5x + 0.10x² seconds. Emergency time is 2.30 + 0.17 × max(4,x)² seconds. These lumped times approximate brake response.
- **Distance** — Add initial speed in m/s times equivalent time to the integrated distance. The graph places the target on the right. Each point represents a fresh initial condition.

## A review question

At λ 60%, is it sufficient to use the brake rate at 120 km/h for the entire stop? Compare the three contributions below for a train 400 m long.

| From → to (km/h) | Basic rate (m/s²) | Contribution (m) |
|---|---:|---:|
| 120 → 100 | 0.481024 | 352.90 |
| 100 → 97.1961 | 0.433020 | 49.26 |
| 97.1961 → 0 | 0.526000 | 692.91 |

The integrated distance is 1,095.07 m. Using only the initial rate gives about 1,155 m. The narrow middle band still contributes more than 49 m. Service build-up adds another 353.33 m to the integrated result.

## Requirements and verification

These identifiers describe this project's own requirements. Run the [test suite](../tests/lambda.test.js) with Node.js.

| ID | Behaviour | Acceptance check |
|---|---|---|
| L01 | Separate the percentage inputs | At λ 150% service uses 135 and emergency uses 150 |
| L02 | Apply length floor only to emergency time | 200 and 400 m produce 5.02 s emergency time |
| L03 | Integrate partial bands | Compare three contributions independently and check continuity at both boundaries |
| L04 | Preserve zero and increasing distance | Seven profiles at 1,201 speeds each |
| L05 | Reject unsupported inputs | Raise a range error, hide results and disable export in the UI |

The automated L05 test covers the calculation error. To check the interface manually, enter zero mass, confirm that results disappear and export is disabled, then restore 500 t. For a CSV check, compare the final row to the 120 km/h values with the same inputs.

## Scope and reading

The study limits are passenger P, 100–900 m, λ 50–160%, 0–120 km/h, level track and zero target speed. These are project limits. No correction factors for uncertainty, adhesion or braking reliability are included. There is no train control, command logic, odometry supervision or field validation.

- [European Union Agency for Railways, Introduction to ETCS braking curves](https://www.era.europa.eu/system/files/2022-11/Introduction%20to%20ETCS%20braking%20curves.pdf) explains how Lambda trains are characterised.
- ERA / UNISIG / EEIG ERTMS Users Group, SUBSET-026-3 version 3.4.0, Appendix A.3.7–A.3.9 supplies the historical conversion equations used for this limited example. No claim of current specification compliance or equivalence to a deployed system is made.
