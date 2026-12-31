# KAVACH braking study | What does 100 m of overlap change?

**[Open the interactive calculator](https://ankushbkavach.github.io/kavach-braking-study/)**

For offline use, download [index.html](index.html) using the download button on GitHub. Open the saved file in a browser. It runs offline without a server, MATLAB or any external libraries.

1. Select **70 km/h · level** and move the overlap from 0 to 100 m. Watch the two lines cross.
2. Select **120 km/h · level**. Repeat the change. Why does the service threshold stay fixed?
3. Compare the rising and falling grades at 120 km/h. The service threshold differs by about 228 m.

![Two paths with different governing thresholds at 70 and 120 km/h](KAVACH_Overlap.png)

## What the graph represents

This is a fixed-speed calculation for one stopping target. All distances use the end of authority (EOA) as origin. Larger positive values mean earlier intervention on approach. The supervised location (SvL) in this example lies one overlap distance beyond the EOA. Overlap does not grant permission to pass the EOA.

| Speed | Overlap | SBI1 | SBI2 | First line of intervention (FLOI) |
|---|---:|---:|---:|---:|
| 70 km/h | 0 m | 385.05 m | 461.27 m | 461.27 m |
| 70 km/h | 100 m | 385.05 m | 361.27 m | 385.05 m |
| 120 km/h | 0 m | 1120.90 m | 1022.22 m | 1120.90 m |
| 120 km/h | 100 m | 1120.90 m | 922.22 m | 1120.90 m |

**The key result** is that only SBI2 moves with overlap in this example. The maximum of the two curves determines FLOI. Once SBI1 governs, increasing overlap cannot shift FLOI any further.

## Reproduce the arithmetic

Use speed v in m/s and signed uniform grade g in per mille, positive uphill. With 10% rotating mass the gradient contribution is 9.81g / 1100 m/s². Add this to each band deceleration. Sum (initial speed squared minus final speed squared) / (2 × effective deceleration) across applicable bands.

- Service brake distance S uses 0.9 m/s² through 70 km/h and 0.6 m/s² above it.
- Emergency brake distance E uses 1.0 m/s² to standstill at SvL.
- SBI1 = S + 9v. SBI2 = E − overlap + 5v + 9v.
- FLOI = max(SBI1, SBI2). Shift = FLOI at zero overlap − FLOI at selected overlap.

[examples.csv](examples.csv) contains 12 examples. To repeat the calculation checks, run **python verify.py** in this folder with Python 3.10+ and Node.js 18+ available. This rewrites examples.csv. It checks ordering, overlap behaviour and finite results for 282,051 integer combinations (10–120 km/h, 0–120 m and −10 to +10 per mille), independently recomputes 12 examples using four bands and compares three results with the draft figures.

## Systems engineering boundary

The study covers prediction only. To evaluate a physical stop, compare predicted threshold crossing, command time, measured brake development and actual position on a common timeline. A threshold calculation cannot establish where a train stopped.

Independent educational study based on IRISET/CoE, CoE/Kavach/2024/004 v0.1, September 2024, Draft for Field Trials, §§3.2.8.5 and 4.2.6, Table 10 and Figures 35, 38 and 41. Table 9 labels the delays differently. This study follows the worked example with service 9 s and emergency 5 s. These are example inputs only.

No real train data, operational commands, controller implementation, odometry uncertainty, release speed supervision or changing gradients are included. This is not an official implementation or safety validation. Do not use for driving, commissioning or operational decisions.
