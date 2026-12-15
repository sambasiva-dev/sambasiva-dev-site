const { Kafka } = require('kafkajs');

const kafka = new Kafka({ clientId: 'order-processor', brokers: ['localhost:9092'] });
const consumer = kafka.consumer({ groupId: 'order-processors' });

// Start several copies of this script. Kafka splits the partitions among the running copies.
async function handle(event) {
  console.log(`${event.orderId} -> ${event.type} (v${event.version})`);
}

async function main() {
  await consumer.connect();
  await consumer.subscribe({ topic: 'orders', fromBeginning: true });

  await consumer.run({
    // kafkajs calls eachMessage one record at a time for each partition, in offset order.
    eachMessage: async ({ partition, message }) => {
      const event = JSON.parse(message.value.toString());
      console.log(`partition=${partition} offset=${message.offset} key=${message.key.toString()}`);

      // When this promise resolves, kafkajs marks the offset as processed and commits it.
      await handle(event);
    },
  });
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
