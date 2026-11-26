export const lakeEnergy = Object.freeze({
  silence: 399,
  darkness: 287,
  transfer: 1,
});

export function lakeEnergyAt(step) {
  if (!Number.isInteger(step) || step < 0 || step > 2) {
    throw new RangeError('Expected a lake energy step from 0 to 2');
  }
  const transfer = step > 0 ? lakeEnergy.transfer : 0;
  const silence = lakeEnergy.silence + transfer;
  const darkness = lakeEnergy.darkness - transfer;
  return { silence, darkness, combined: step === 2 ? silence + darkness : null };
}
