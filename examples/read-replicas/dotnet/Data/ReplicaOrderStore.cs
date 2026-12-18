using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using ReadReplicas.Models;

namespace ReadReplicas.Data;

// Every query here runs on the replica. It is a standby, so it cannot accept writes, and it
// can be a few seconds behind the primary. Use it for reads that can tolerate that.
public sealed class ReplicaOrderStore([FromKeyedServices("replica")] NpgsqlDataSource dataSource)
{
    public async Task<Order?> GetAsync(Guid id, CancellationToken ct)
    {
        await using var cmd = dataSource.CreateCommand("""
            SELECT id, customer_id, status, total_cents, created_at
            FROM orders WHERE id = $1
            """);
        cmd.Parameters.AddWithValue(id);

        await using var reader = await cmd.ExecuteReaderAsync(ct);
        return await reader.ReadAsync(ct) ? OrderRow.Read(reader) : null;
    }

    public async Task<List<Order>> ListByCustomerAsync(string customerId, int limit, CancellationToken ct)
    {
        await using var cmd = dataSource.CreateCommand("""
            SELECT id, customer_id, status, total_cents, created_at
            FROM orders WHERE customer_id = $1
            ORDER BY created_at DESC LIMIT $2
            """);
        cmd.Parameters.AddWithValue(customerId);
        cmd.Parameters.AddWithValue(limit);

        var orders = new List<Order>();
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            orders.Add(OrderRow.Read(reader));
        }
        return orders;
    }

    // Seconds since the replica last replayed a commit, or -1 if it has not replayed one yet.
    // Caveat: on an idle primary this grows even when the replica is caught up.
    public async Task<double> ReplicationLagSecondsAsync(CancellationToken ct)
    {
        await using var cmd = dataSource.CreateCommand("""
            SELECT COALESCE(EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())), -1)
            """);
        var value = await cmd.ExecuteScalarAsync(ct);
        return Convert.ToDouble(value);
    }
}
