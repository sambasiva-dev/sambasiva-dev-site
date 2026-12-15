using System.Text.Json;
using Confluent.Kafka;

// `dotnet run` publishes the demo events. `dotnet run -- consume` runs a consumer.
if (args.FirstOrDefault() == "consume")
{
    await ConsumeAsync();
}
else
{
    await PublishDemoAsync();
}

static async Task PublishDemoAsync()
{
    const string topic = "orders";
    var json = new JsonSerializerOptions(JsonSerializerDefaults.Web);

    var config = new ProducerConfig
    {
        BootstrapServers = "localhost:9092",
        // Use the same hash as the Java services. Clients that default to another hash
        // can send the same key to a different partition.
        Partitioner = Partitioner.Murmur2Random,
        EnableIdempotence = true,
        Acks = Acks.All,
    };
    using var producer = new ProducerBuilder<string, string>(config).Build();

    var events = new[]
    {
        new OrderEvent("order-1001", "customer-42", "OrderPlaced", 1, DateTimeOffset.UtcNow),
        new OrderEvent("order-1002", "customer-7", "OrderPlaced", 1, DateTimeOffset.UtcNow),
        new OrderEvent("order-1001", "customer-42", "OrderPaid", 2, DateTimeOffset.UtcNow),
        new OrderEvent("order-1001", "customer-42", "OrderShipped", 3, DateTimeOffset.UtcNow),
    };

    foreach (var evt in events)
    {
        // The key decides the partition. Same order, same partition, in publish order.
        var result = await producer.ProduceAsync(topic, new Message<string, string>
        {
            Key = evt.OrderId,
            Value = JsonSerializer.Serialize(evt, json),
        });
        Console.WriteLine($"{evt.OrderId} {evt.Type} -> partition {result.Partition.Value}, offset {result.Offset.Value}");
    }

    producer.Flush(TimeSpan.FromSeconds(10));
}

static async Task ConsumeAsync()
{
    const string topic = "orders";
    var json = new JsonSerializerOptions(JsonSerializerDefaults.Web);

    var config = new ConsumerConfig
    {
        BootstrapServers = "localhost:9092",
        GroupId = "order-processors",
        AutoOffsetReset = AutoOffsetReset.Earliest,
        // Commit only after the handler has finished with the event.
        EnableAutoCommit = false,
    };
    using var consumer = new ConsumerBuilder<string, string>(config).Build();
    consumer.Subscribe(topic);

    using var cts = new CancellationTokenSource();
    Console.CancelKeyPress += (_, e) =>
    {
        e.Cancel = true;
        cts.Cancel();
    };

    try
    {
        while (true)
        {
            var result = consumer.Consume(cts.Token);
            var evt = JsonSerializer.Deserialize<OrderEvent>(result.Message.Value, json)!;
            Console.WriteLine($"partition={result.Partition.Value} offset={result.Offset.Value} key={result.Message.Key} type={evt.Type} version={evt.Version}");

            // Handle the event here. If the process crashes before the commit, Kafka delivers the event again.
            consumer.Commit(result);
        }
    }
    catch (OperationCanceledException)
    {
        consumer.Close();
    }
}
