import { randomUUID } from 'node:crypto';
import { primary, replica } from './db.js';

// Each function names the pool it uses. Writes always use the primary.
// Reads use the replica unless a caller explicitly asks for the primary.

const COLUMNS = 'id, customer_id, status, total_cents, created_at';

function toOrder(row) {
  return {
    id: row.id,
    customerId: row.customer_id,
    status: row.status,
    totalCents: Number(row.total_cents), // BIGINT comes back from pg as a string
    createdAt: new Date(row.created_at).toISOString(),
  };
}

export async function createOrder({ customerId, totalCents }) {
  const { rows } = await primary.query(
    `INSERT INTO orders (id, customer_id, status, total_cents, created_at)
     VALUES ($1, $2, 'PLACED', $3, now())
     RETURNING ${COLUMNS}`,
    [randomUUID(), customerId, totalCents],
  );
  return toOrder(rows[0]);
}

export async function getOrder(id, { strong = false } = {}) {
  const pool = strong ? primary : replica;
  const { rows } = await pool.query(`SELECT ${COLUMNS} FROM orders WHERE id = $1`, [id]);
  return rows[0] ? toOrder(rows[0]) : null;
}

export async function listOrders(customerId, limit) {
  const { rows } = await replica.query(
    `SELECT ${COLUMNS} FROM orders
     WHERE customer_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [customerId, limit],
  );
  return rows.map(toOrder);
}

// Seconds since the replica last replayed a commit, or -1 if it has not replayed one yet.
// Caveat: on an idle primary this grows even when the replica is caught up.
export async function replicationLagSeconds() {
  const { rows } = await replica.query(
    `SELECT COALESCE(EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())), -1) AS lag_seconds`,
  );
  return Number(rows[0].lag_seconds); // EXTRACT returns numeric, which pg sends as a string
}
