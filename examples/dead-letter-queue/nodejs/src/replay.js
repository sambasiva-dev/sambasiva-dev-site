import { config } from './config.js';
import { kafka, producer } from './kafka.js';

// Sends parked records back to the topic they came from.
//
// The replay takes a snapshot of the dead-letter topic first: the end offset of each partition.
// It processes only the records before those offsets. A record parked while the replay runs is
// left alone and waits for the next replay, so the replay cannot feed its own output back into itself.
export async function replayDeadLetters() {
  const ends = await endOffsets(config.kafka.deadLetterTopic);
  const pending = new Set([...ends].filter(([, end]) => end > 0).map(([partition]) => partition));
  if (pending.size === 0) {
    return 0;
  }

  const consumer = kafka.consumer({ groupId: config.kafka.replayGroup });
  await consumer.connect();
  await consumer.subscribe({ topic: config.kafka.deadLetterTopic, fromBeginning: true });

  let replayed = 0;
  let finish;
  const finished = new Promise(resolve => {
    finish = resolve;
  });
  // Safety net: a partition whose records were all committed earlier sends nothing, so stop after a quiet period.
  let idle = setTimeout(finish, config.replayIdleMs);

  await consumer.run({
    // Offsets are committed by hand, one record at a time, after the send succeeds.
    autoCommit: false,
    eachMessage: async ({ topic, partition, message }) => {
      const offset = Number(message.offset);
      const end = ends.get(partition) ?? 0;

      if (offset >= end) {
        // Parked after the snapshot. Leave it uncommitted for the next replay.
        pending.delete(partition);
        if (pending.size === 0) finish();
        return;
      }

      clearTimeout(idle);
      await producer.send({
        topic: originalTopic(message),
        messages: [{ key: message.key, value: message.value }],
      });
      await consumer.commitOffsets([{ topic, partition, offset: String(offset + 1) }]);
      replayed += 1;

      if (offset + 1 >= end) pending.delete(partition);
      if (pending.size === 0) finish();
      else idle = setTimeout(finish, config.replayIdleMs);
    },
  });

  await finished;
  clearTimeout(idle);
  await consumer.disconnect();
  return replayed;
}

// The end offset of each partition: the offset the next record will get.
async function endOffsets(topic) {
  const admin = kafka.admin();
  await admin.connect();
  try {
    const partitions = await admin.fetchTopicOffsets(topic);
    return new Map(partitions.map(({ partition, high }) => [partition, Number(high)]));
  } finally {
    await admin.disconnect();
  }
}

function originalTopic(message) {
  const header = message.headers?.['dlq.original-topic'];
  if (!header) {
    throw new Error('Record has no dlq.original-topic header');
  }
  return header.toString();
}
