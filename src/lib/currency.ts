export function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount);
  const safe = Number.isFinite(num) ? num : 0;
  return (
    '₹' +
    safe.toLocaleString('en-IN', {
      minimumFractionDigits: Number.isInteger(safe) ? 0 : 2,
      maximumFractionDigits: 2,
    })
  );
}
