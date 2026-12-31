# Railway braking lab

[**Run Case 2 · Lambda model**](https://ankushbkavach.github.io/kavach-braking-study/lambda.html)　|　[Case 1 · Overlap](https://ankushbkavach.github.io/kavach-braking-study/)　|　[System design and tests](docs/design.md)

**Two passenger trains approach a stop at 120 km/h. Both have a braked weight percentage of 80%. Why does one need 260 m more in this model?**

## Case 2 · From train data to braking curves

Keep train mass at 500 t and rated braked weight at 400 t. Change only the length. This controlled comparison isolates the contribution of equivalent build-up time.

| Length | Service time | Distance during build-up | Distance during deceleration | Service total | Emergency total |
|---:|---:|---:|---:|---:|---:|
| 400 m | 10.60 s | 353.33 m | 826.71 m | 1,180.04 m | 994.04 m |
| 700 m | 18.40 s | 613.33 m | 826.71 m | 1,440.04 m | 1,181.04 m |

The extra 7.8 seconds account for the entire **260 m** difference. [Try the two presets](https://ankushbkavach.github.io/kavach-braking-study/lambda.html), then set λ to 60% and look for the short speed band between 97.20 and 100 km/h.

### Explore the engineering

| Question | Where to look |
|---|---|
| How do train data become a speed profile? | [Architecture, equations and worked example](docs/design.md) |
| How are the band edges handled? | [Calculation module](src/lambda.js) |
| Can I reproduce the curve? | [Graph and CSV generation](src/view.js) |
| What happens at limits or with invalid inputs? | [Boundary tests](tests/lambda.test.js) |

Open **lambda.html** with the project folders intact or use the live page. Run both suites from the repository root with Node.js 18+ and Python 3.10+.

```sh
node --test tests/lambda.test.js
python3 verify.py
```

Case 2 explores a limited historical ETCS Lambda conversion for passenger trains on level track. Case 1 independently explores service intervention with fixed parameters. Neither example is validated for operational use.

## Case 1 · How much does overlap shift the brake point?

[Open the interactive graphs](https://ankushbkavach.github.io/kavach-braking-study/) · [View the comparison chart](KAVACH_Overlap.png) · [Download the example data](examples.csv)

At 70 km/h on level track, increasing overlap from 0 to 120 m shifts the calculated service intervention point **76.22 m towards the end of authority (EOA)**. What happens to the remaining 43.78 m? Only one of the two thresholds moves with overlap. Once it falls below the fixed threshold, the fixed one governs.

![Two level-track examples showing the intersection at 70 km/h and no intersection at 120 km/h](KAVACH_Overlap.png)

## Try three experiments

1. **Overlap** — Keep 70 km/h and level track. Compare 50, 100 and 120 m. Look for the intersection where the governing path changes.
2. **Speed** — Choose 120 km/h on level track. Compare 0 and 120 m of overlap. SBI1 already governs at zero overlap. Follow the speed curve through 70 km/h to see where the service deceleration changes.
3. **Gradient** — Compare a 1 in 100 fall (−10‰) with a 1 in 100 rise (+10‰) at the same speed and overlap. The falling gradient reduces effective deceleration and increases the distance required.

Move the pointer or touch a graph to read both paths. The ring marks the selected intervention threshold. Export CSV for the active sweep or save a scalable SVG for a presentation. Each graph varies one input in steps of 0.1 while holding the other two fixed. The overlap intersection is calculated directly.

## Level track results

Distances are in metres before the EOA. A larger distance means earlier intervention. Shift is measured towards the EOA from the zero-overlap result at the same speed and gradient.

| Speed (km/h) | Overlap (m) | SBI1 | SBI2 | FLOI | Shift |
|---:|---:|---:|---:|---:|---:|
| 70 | 0 | 385.05 | 461.27 | 461.27 | 0.00 |
| 70 | 50 | 385.05 | 411.27 | 411.27 | 50.00 |
| 70 | 100 | 385.05 | 361.27 | 385.05 | 76.22 |
| 70 | 120 | 385.05 | 341.27 | 385.05 | 76.22 |
| 120 | 0 | 1120.90 | 1022.22 | 1120.90 | 0.00 |
| 120 | 120 | 1120.90 | 902.22 | 1120.90 | 0.00 |

## Calculation

Convert speed to m/s using v = km/h ÷ 3.6. For each speed band, use (entry speed² − exit speed²) ÷ (2 × effective deceleration). Sum the band distances down to zero speed.

- Service deceleration is 0.6 m/s² above 70 km/h and 0.9 m/s² up to 70 km/h. Emergency deceleration is 1.0 m/s² throughout.
- Add 9.81 × signed gradient in ‰ ÷ 1100 to each deceleration, allowing 10% for rotating mass. Speed stays constant during the assumed delays.
- SBI1 = service distance + 9v.
- SBI2 = emergency distance + 14v − overlap, with delays of 5 s and 9 s.
- FLOI (first line of intervention) = max(SBI1, SBI2).
- The overlap at equality is SBI2 at zero overlap minus SBI1. A negative result means SBI1 governs for all non-negative overlaps.

This simplified stop-target model uses uniform grade and illustrative inputs. The 120 m default is a scenario choice. Overlap gives no additional movement authority. Negative distances lie beyond the EOA. These plots illustrate thresholds only and cannot be used for train operation or safety validation.

## Reproduce the checks

Open index.html locally in a browser. Run `python3 verify.py` with Python 3.10+ and Node.js 18+ to exercise the page calculation and regenerate the 24 example rows. The checks cover 282,051 whole-number input combinations plus fractional sweeps and crossover cases. Display rounding is applied after calculation. Extra CSV digits support comparison and give no indication of real-world accuracy.
