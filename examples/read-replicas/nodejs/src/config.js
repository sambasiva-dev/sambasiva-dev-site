// Settings come from the environment. The defaults match docker-compose.yml on localhost.
export const config = {
  port: Number(process.env.PORT ?? 3000),
  primaryUrl: process.env.PRIMARY_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:15432/orders',
  replicaUrl: process.env.REPLICA_DATABASE_URL ?? 'postgres://postgres:postgres@localhost:15433/orders',
  poolSize: Number(process.env.POOL_SIZE ?? 10),
};
