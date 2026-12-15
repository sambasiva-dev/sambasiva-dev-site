import { config } from './config.js';
import { producer } from './kafka.js';

// Parks a record that could not be processed. The key and raw value are copied unchanged,
// so a replay sends back exactly what arrived. The headers say what failed and how often.
export async function parkRecord(topic, partition, message, error, attempts) {
  await producer.send({
    topic: config.kafka.deadLetterTopic,
    messages: [
      {
        key: message.key,
        value: message.value,
        headers: {
          'dlq.original-topic': topic,
          'dlq.original-partition': String(partition),
          'dlq.original-offset': message.offset,
          'dlq.consumer-group': config.kafka.consumerGroup,
          'dlq.error-class': error.name,
          'dlq.error-message': error.message,
          'dlq.attempts': String(attempts),
          'dlq.failed-at': new Date().toISOString(),
        },
      },
    ],
  });
}
