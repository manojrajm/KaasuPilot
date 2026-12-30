// Keep ticks in whole paise, with a zero baseline for both gains and losses.
function roundLimit(value: number) {
  if (!value) return 0;
  const unit = Math.max(2, 10 ** (Math.floor(Math.log10(value)) - 1) * 5);
  return Math.ceil(value / unit) * unit;
}

export function cashFlowScale(values: number[], height: number) {
  const loss = -Math.min(0, ...values);
  const gain = Math.max(0, ...values);
  // Reserve room for the zero label when one side is much smaller.
  const bottom = loss ? -roundLimit(Math.max(loss, gain / 4)) : 0;
  const top = gain ? roundLimit(Math.max(gain, loss / 4)) : loss ? 0 : 100;
  const ticks = bottom && top ? [top, 0, bottom] : [top, Math.round((top + bottom) / 2), bottom];
  const y = (amount: number) => height * (top - amount) / (top - bottom);
  return { ticks, y };
}
