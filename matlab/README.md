# Case 13 · Passenger stop in MATLAB and Simulink

Download the repository ZIP from GitHub, extract it and open this matlab directory as the MATLAB Current Folder. Use a writable working copy.

1. Enter `run_case13` in the Command Window. Confirm the four end points below and the two pairs of speed curves.
2. Enter `build_case13` with Simulink installed. The script creates a model, runs eight comparisons against passenger80 and saves PassengerStop80.slx only after the checks succeed. It refuses to overwrite a model of that name.
3. In the generated model double-click Speed_kmh and Length_m to explore speeds 0–120 km/h and lengths 100–900 m. Run the model again. View the two To Workspace outputs in the simulation output object. The two samples represent a static calculation, not train movement.
4. For a numerical check enter `[s,e,d,ts,te] = passenger80(120,400)`. Check distances in metres and times in seconds. Change the length to 700.

| Length | Service | Emergency | Basic distance | Service time | Emergency time |
|---:|---:|---:|---:|---:|---:|
| 400 | 1180.041316 | 994.041316 | 826.707982 | 10.60 | 5.02 |
| 700 | 1440.041316 | 1181.041316 | 826.707982 | 18.40 | 10.63 |

The example fixes λ at 80%, passenger P, level track and a stop target. The two-band calculation assumes the first breakpoint exceeds 100 km/h. Changing λ requires rebuilding the band selection. The block model assumes valid constant inputs. Native MATLAB and Simulink execution is pending. No prebuilt SLX is supplied.
