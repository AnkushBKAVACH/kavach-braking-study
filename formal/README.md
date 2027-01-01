# Case 14 · Classical B demand arbitration

1. Create a Classical B project in Atelier B. Add the existing BrakeDemand.mch component, then run syntax and type checks.
2. Generate proof obligations. Check initialisation and invariant preservation for Sample. Launch the automatic prover, then inspect any unproved obligations interactively.
3. Record the Atelier B version, machine revision, total obligations, discharged obligations and remaining goals in your local review log. No proof run is claimed here.
4. Compare the [24 transitions](https://ankushbkavach.github.io/kavach-braking-study/lab.html#14) with the JavaScript demand function. The table is executable evidence for the Boolean rule only.

## Proof argument for review

Initially coast with no requests satisfies both equivalences. Parallel assignment saves the old mode in prior. Consider the three mutually exclusive branches.

- The first guard is exactly the emergency predicate over the saved mode and the new inputs. It excludes the coast predicate and preserves an existing emergency demand.
- If that guard is false but service is latched or requested, the coast predicate is false and no failure is active. The only remaining mode is service.
- If both guards are false, the old mode must be coast and both requests are false. A failure flag alone cannot request braking. The new mode is coast.

Each assignment uses a member of MODE and Boolean inputs. No transition decreases demand. This argument covers only the discrete arbitration rule. The model has no reset, release, timing, plant, sensor validity logic or proof of stopping distance. Stale data are mapped to an emergency request by the caller.
