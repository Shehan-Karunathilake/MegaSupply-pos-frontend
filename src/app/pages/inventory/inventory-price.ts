/** Inventory writes require an explicit cost and sale price of at least one cent. */
export function validInventoryPrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0.01;
}
