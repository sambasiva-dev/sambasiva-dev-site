using Npgsql;
using ReadReplicas.Models;

namespace ReadReplicas.Data;

// Reads one order from a result set. Every query that uses it selects these five columns, in this order.
internal static class OrderRow
{
    public static Order Read(NpgsqlDataReader reader) => new(
        Id: reader.GetGuid(0),
        CustomerId: reader.GetString(1),
        Status: reader.GetString(2),
        TotalCents: reader.GetInt64(3),
        CreatedAt: reader.GetFieldValue<DateTimeOffset>(4));
}
