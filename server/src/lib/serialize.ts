export function toId(value: bigint | number): number {
  return typeof value === 'bigint' ? Number(value) : value;
}
