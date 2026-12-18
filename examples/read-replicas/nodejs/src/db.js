import pg from 'pg';
import { config } from './config.js';

// One pool per database. Each pool keeps its own connections, so the primary and the replica
// are configured separately. The code that imports a pool decides where its queries run.
export const primary = createPool(config.primaryUrl, 'primary');
export const replica = createPool(config.replicaUrl, 'replica');

function createPool(connectionString, name) {
  const pool = new pg.Pool({ connectionString, max: config.poolSize });
  // An idle client can fail (for example, after a failover). Without this listener Node
  // would treat the error as unhandled and exit.
  pool.on('error', (err) => console.error(`${name} pool: idle client error`, err.message));
  return pool;
}

export async function closePools() {
  await Promise.all([primary.end(), replica.end()]);
}
