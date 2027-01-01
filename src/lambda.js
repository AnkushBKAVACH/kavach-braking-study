// Passenger P, level track, stop target. Basic quantities only.
// SUBSET-026-3 v3.4.0, A.3.7–A.3.9. See docs/design.md.
'use strict';

function brakeProfile(percent, length, service, ceiling = 120) {
  const input = service ? Math.min(percent, 135) : percent;
  const limit = 16.85 * input ** 0.428;
  const hundreds = (service ? length : Math.max(400, length)) / 100;
  const seconds = service
    ? 3 + 1.5 * hundreds + 0.10 * hundreds ** 2
    : 2.30 + 0.17 * hundreds ** 2;

  // Clip at the requested ceiling (120 or 125). Skip any band hidden by the first step.
  const candidates = [
    [Math.min(ceiling, limit), 0.0075 * input + 0.076],
    [100, ((-6.30e-7 * input + 6.10e-5) * input + 4.72e-3) * input + 0.0663],
    [120, ((2.73e-7 * input - 4.54e-6) * input + 5.14e-3) * input + 0.1300],
    [ceiling, ((5.58e-8 * input - 6.76e-6) * input + 5.81e-3) * input + 0.0479]
  ];
  let start = 0;
  const bands = [];
  for (const [end, rate] of candidates) {
    if (end <= start) continue;
    bands.push({start, end, rate});
    start = end;
  }
  return {input, limit, seconds, bands};
}

function evaluateTrain(mass, brakedWeight, length, speed) {
  if (![mass, brakedWeight, length, speed].every(Number.isFinite) ||
      mass <= 0 || length < 100 || length > 900 || speed < 0 || speed > 120)
    throw new RangeError('Check train mass, length and speed.');
  const percent = 100 * brakedWeight / mass;
  if (!(percent >= 50 && percent <= 160))
    throw new RangeError('Choose braked weight between 50% and 160% of mass.');

  function evaluate(service) {
    const profile = brakeProfile(percent, length, service);
    let distance = 0;
    const bands = profile.bands.map(band => {
      const upper = Math.min(speed, band.end);
      const metres = Math.max(0, upper ** 2 - band.start ** 2) / (25.92 * band.rate);
      distance += metres;
      return {...band, metres};
    });
    const delay = speed / 3.6 * profile.seconds;
    return {...profile, bands, distance, delay, total: distance + delay};
  }
  return {percent, service: evaluate(true), emergency: evaluate(false)};
}

if (typeof module !== 'undefined') module.exports = {evaluateTrain, brakeProfile};
