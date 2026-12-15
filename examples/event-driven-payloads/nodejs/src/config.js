// Every value can be overridden with an environment variable. Defaults match docker-compose.yml.
const env = process.env;

export const config = {
  port: Number(env.PORT ?? 8080),
  kafka: {
    brokers: (env.KAFKA_BROKERS ?? 'localhost:9092').split(','),
    topic: env.KAFKA_TOPIC ?? 'document-events',
    consumerGroup: env.CONSUMER_GROUP ?? 'document-processor',
  },
  // Payloads at or below this size travel inline. Larger ones use the claim-check path.
  inlineLimitBytes: Number(env.INLINE_LIMIT_BYTES ?? 262144),
  storage: {
    endpoint: env.S3_ENDPOINT ?? 'http://localhost:9000',
    region: env.S3_REGION ?? 'us-east-1',
    accessKeyId: env.S3_ACCESS_KEY ?? 'minioadmin',
    secretAccessKey: env.S3_SECRET_KEY ?? 'minioadmin',
    bucket: env.S3_BUCKET ?? 'payload-store',
  },
};
