using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using ReadReplicas.Models;

namespace ReadReplicas.Data;

// Every query here runs on the primary. Writes must go here, and so must reads that
// need the newest data (the X-Consistency: strong path in Program.cs).
public sealed class PrimaryOrderStore([FromKeyedServices("primary")] NpgsqlDataSource dataSource)
{
    public async Task<Order> CreateAsync(string customerId, long totalCents, CancellationToken ct)
    {
        await using var cmd = dataSource.CreateCommand("""
            INSERT INTO orders (id, customer_id, status, total_cents, created_at)
            VALUES ($1, $2, 'PLACED', $3, now())
            RETURNING id, customer_id, status, total_cents, created_at
            """);
        cmd.Parameters.AddWithValue(Guid.NewGuid());
        cmd.Parameters.AddWithValue(customerId);
        cmd.Parameters.AddWithValue(totalCents);

        await using var reader = await cmd.ExecuteReaderAsync(ct);
        await reader.ReadAsync(ct);
        return OrderRow.Read(reader);
    }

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
}
