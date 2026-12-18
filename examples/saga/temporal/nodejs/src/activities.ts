export interface Order {
  id: string;
  amount: number;
  address: string;
}

// Each function calls one service API. Temporal retries them, so they must be idempotent.
export async function reserveStock(order: Order): Promise<void> { /* call inventory API */ }
export async function releaseStock(order: Order): Promise<void> { /* call inventory API */ }
export async function chargePayment(order: Order): Promise<void> { /* call payment API */ }
export async function refundPayment(order: Order): Promise<void> { /* call payment API */ }
export async function scheduleShipping(order: Order): Promise<void> { /* call shipping API */ }
