export function advanceFixedSteps(accumulator, frameSeconds, { step = 1 / 60, maxSteps = 15 } = {}) {
  let remaining = Math.max(0, accumulator) + Math.max(0, frameSeconds);
  const steps = Math.min(maxSteps, Math.floor((remaining + 1e-9) / step));
  remaining = Math.max(0, remaining - steps * step);
  let dropped = false;
  if (remaining >= step) {
    dropped = true;
    remaining %= step;
  }
  return { accumulator: remaining, steps, dropped };
}

export function probabilityForRate(ratePerSecond, stepSeconds) {
  return 1 - Math.exp(-Math.max(0, ratePerSecond) * Math.max(0, stepSeconds));
}
