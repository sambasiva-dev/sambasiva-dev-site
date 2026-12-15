const { Kafka } = require('kafkajs');

const kafka = new Kafka({ clientId: 'order-api', brokers: ['localhost:9092'] });
const producer = kafka.producer();

// The key decides the partition. Every event for one order lands in the same partition.
async function publish(event) {
  await producer.send({
    topic: 'orders',
    messages: [{ key: event.orderId, value: JSON.stringify(event) }],
  });
}

async function main() {
  await producer.connect();

  // Sent one after another, so the events for each order are published in order.
  await publish({ orderId: 'order-1001', customerId: 'customer-42', type: 'OrderPlaced', version: 1 });
  await publish({ orderId: 'order-1002', customerId: 'customer-7', type: 'OrderPlaced', version: 1 });
  await publish({ orderId: 'order-1001', customerId: 'customer-42', type: 'OrderPaid', version: 2 });
  await publish({ orderId: 'order-1001', customerId: 'customer-42', type: 'OrderShipped', version: 3 });

  await producer.disconnect();
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
