using System.Security.Cryptography;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace PayloadClaimCheck.Util;

public static class Json
{
    /// camelCase names (matching the Java and Node.js examples). Null fields are left out.
    public static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web)
    {
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
    };
}

public static class Checksums
{
    /// Lowercase hex SHA-256, the same value the Java and Node.js examples produce.
    public static string Sha256Hex(byte[] bytes) =>
        Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();
}
