using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using reLeaf.Models;

namespace reLeaf.Services
{
    /// <summary>
    /// E-postayla gönderilen 6 haneli, tek kullanımlık kodlar. Yalnızca bellekte ve sunucu anahtarıyla
    /// alınmış özet olarak tutulur; sunucu yeniden başlarsa kullanıcı yeni kod ister. Birden fazla
    /// sunucu çalışacaksa ortak bir depoya taşınmalı.
    /// </summary>
    public class EmailCodes
    {
        public static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(15);
        private static readonly TimeSpan ResendInterval = TimeSpan.FromMinutes(1);
        private const int MaxAttempts = 5;
        // Kod başına 5 deneme yetmez: sürekli yeni kod isteyerek tahmin sürdürülebilirdi
        private const int MaxPerHour = 5;
        private const int MaxPerDay = 10;

        private readonly IMemoryCache _cache;
        private readonly IConfiguration _configuration;
        private readonly object _lock = new();

        public EmailCodes(IMemoryCache cache, IConfiguration configuration)
        {
            _cache = cache;
            _configuration = configuration;
        }

        /// <summary>Kodun hangi hesap durumu ve adres için verildiği</summary>
        public sealed record Issued(int SessionVersion, string CurrentEmail, string TargetEmail);

        private sealed class Entry
        {
            public required byte[] Hash { get; init; }
            public required Issued Issued { get; init; }
            public int FailedAttempts { get; set; }
        }

        /// <summary>
        /// Yeni kod üretir, aynı amaçla verilmiş eskisi geçersiz olur. Gönderim sınırı dolduysa
        /// kod yerine hata kodu döner.
        /// </summary>
        public (string? Error, string? Code) Create(string purpose, User user, string targetEmail)
        {
            lock (_lock)
            {
                var now = DateTime.UtcNow;
                var sentKey = $"email-code-sent:{purpose}:{user.UserId}";
                var sent = _cache.Get<List<DateTime>>(sentKey) ?? new List<DateTime>();
                sent.RemoveAll(at => at <= now.AddDays(-1));
                if (sent.Count > 0 && sent[^1] > now - ResendInterval) return (AccountService.RecentlySent, null);
                if (sent.Count >= MaxPerDay || sent.FindAll(at => at > now.AddHours(-1)).Count >= MaxPerHour)
                {
                    return (AccountService.TooManyCodes, null);
                }
                sent.Add(now);
                _cache.Set(sentKey, sent, TimeSpan.FromDays(1));

                var code = RandomNumberGenerator.GetInt32(1_000_000).ToString("D6");
                _cache.Set(CodeKey(purpose, user.UserId), new Entry
                {
                    Hash = Hash(purpose, user.UserId, code),
                    Issued = new Issued(user.SessionVersion, user.Email, targetEmail),
                }, Lifetime);
                return (null, code);
            }
        }

        /// <summary>Kod doğruysa onu tüketir ve ne için verildiğini döndürür; yanlış ya da süresi dolmuşsa null</summary>
        public Issued? Use(string purpose, int userId, string code)
        {
            lock (_lock)
            {
                var key = CodeKey(purpose, userId);
                if (!_cache.TryGetValue(key, out Entry? entry) || entry == null) return null;
                if (CryptographicOperations.FixedTimeEquals(entry.Hash, Hash(purpose, userId, code)))
                {
                    _cache.Remove(key);
                    return entry.Issued;
                }
                if (++entry.FailedAttempts >= MaxAttempts) _cache.Remove(key);
                return null;
            }
        }

        private static string CodeKey(string purpose, int userId) => $"email-code:{purpose}:{userId}";

        // Yalnızca 1 milyon olasılık var; anahtarsız özet denenerek çözülebilirdi.
        // Jwt:Secret'in dolu olduğu uygulama açılırken denetlenir (Program.cs)
        private byte[] Hash(string purpose, int userId, string code) => HMACSHA256.HashData(
            Encoding.UTF8.GetBytes(_configuration["Jwt:Secret"]!),
            Encoding.UTF8.GetBytes($"email-code:{purpose}:{userId}:{code}"));
    }
}
