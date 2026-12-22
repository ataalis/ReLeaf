using System;
using System.Collections.Generic;
using System.Globalization;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using reLeaf.Data;
using reLeaf.DTOs.Organization;
using reLeaf.Models;

namespace reLeaf.Controllers
{
    /// <summary>
    /// Kuruluşlar: belediyeler, sivil toplum kuruluşları ve şirketler kendi sayfalarını açar,
    /// yöneticilerini ekler ve kuruluş adına etkinlik düzenler. Yeni kuruluş, platform yöneticisi
    /// (Platform:AdminEmails ayarı) onaylayana kadar yalnızca kendi yöneticilerine görünür.
    /// </summary>
    [ApiController]
    [Route("api/organizations")]
    public class OrganizationsController : ControllerBase
    {
        // Bir kullanıcının açabileceği kuruluş sayısı (sahte sayfa yağmurunu önler)
        private const int MaxOrganizationsPerUser = 5;

        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly ILogger<OrganizationsController> _logger;

        public OrganizationsController(ApplicationDbContext context, IConfiguration configuration, ILogger<OrganizationsController> logger)
        {
            _context = context;
            _configuration = configuration;
            _logger = logger;
        }

        private int? GetCallerId()
        {
            var claim = User.FindFirst("UserId")?.Value;
            return int.TryParse(claim, out var id) ? id : null;
        }

        private async Task<string?> GetRoleAsync(int organizationId, int? userId)
        {
            if (userId == null) return null;
            return await _context.OrganizationMembers
                .Where(m => m.OrganizationId == organizationId && m.UserId == userId)
                .Select(m => m.Role)
                .FirstOrDefaultAsync();
        }

        private async Task<bool> IsPlatformAdminAsync(int userId)
        {
            var adminEmails = _configuration.GetSection("Platform:AdminEmails").Get<string[]>() ?? Array.Empty<string>();
            if (adminEmails.Length == 0) return false;
            // Doğrulanmamış adres yetki vermez: admin adresiyle başkası hesap açmış olabilir
            var email = await _context.Users.Where(u => u.UserId == userId && u.EmailVerifiedAt != null).Select(u => u.Email).FirstOrDefaultAsync();
            return email != null && adminEmails.Any(a => string.Equals(a, email, StringComparison.OrdinalIgnoreCase));
        }

        // Onay bekleyen kuruluşu yalnızca kendi yöneticileri ve platform yöneticileri görür
        private async Task<bool> CanViewAsync(Organization org, int? callerId)
        {
            if (org.IsVerified) return true;
            if (callerId == null) return false;
            return await GetRoleAsync(org.OrganizationId, callerId) != null || await IsPlatformAdminAsync(callerId.Value);
        }

        /// <summary>Kuruluş adından adres parçası üretir: "Ocean Cleanup Türkiye" → "ocean-cleanup-turkiye"</summary>
        internal static string Slugify(string name)
        {
            var text = name.Trim()
                .Replace("ı", "i").Replace("İ", "i")
                .Replace("ş", "s").Replace("Ş", "s")
                .Replace("ğ", "g").Replace("Ğ", "g")
                .ToLowerInvariant()
                .Normalize(NormalizationForm.FormD);
            var builder = new StringBuilder();
            foreach (var c in text)
            {
                if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
                {
                    builder.Append(c);
                }
            }
            var slug = Regex.Replace(builder.ToString(), "[^a-z0-9]+", "-").Trim('-');
            if (slug.Length > 60) slug = slug[..60].Trim('-');
            return string.IsNullOrEmpty(slug) ? "org" : slug;
        }

        private async Task<string> UniqueSlugAsync(string name)
        {
            var baseSlug = Slugify(name);
            var slug = baseSlug;
            for (var i = 2; await _context.Organizations.AnyAsync(o => o.Slug == slug); i++)
            {
                slug = $"{baseSlug}-{i}";
            }
            return slug;
        }

        private static void ApplyRequest(Organization target, OrganizationWriteRequest request)
        {
            target.Name = request.Name.Trim();
            target.Type = request.Type;
            target.Description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();
            target.Website = string.IsNullOrWhiteSpace(request.Website) ? null : request.Website.Trim();
            target.CountryCode = string.IsNullOrWhiteSpace(request.CountryCode) ? null : request.CountryCode.Trim().ToUpperInvariant();
            target.City = string.IsNullOrWhiteSpace(request.City) ? null : request.City.Trim();
        }

        // Kuruluşları etkinlik sayılarıyla birlikte listeler
        private IQueryable<OrganizationSummaryDto> SummaryQuery(IQueryable<Organization> source)
        {
            var now = DateTime.UtcNow;
            return source.Select(o => new OrganizationSummaryDto
            {
                OrganizationId = o.OrganizationId,
                Name = o.Name,
                Slug = o.Slug,
                Type = o.Type,
                CountryCode = o.CountryCode,
                City = o.City,
                IsVerified = o.IsVerified,
                EventCount = _context.Events.Count(e => e.OrganizationId == o.OrganizationId),
                UpcomingEventCount = _context.Events.Count(e => e.OrganizationId == o.OrganizationId && !e.IsCompleted && e.EventDate >= now),
            });
        }

        /// <summary>Onaylanmış kuruluşların dizini. ?type=municipality&amp;q=ankara&amp;country=TR ile süzülür.</summary>
        [HttpGet]
        public async Task<ActionResult<IEnumerable<OrganizationSummaryDto>>> List(
            [FromQuery] string? type, [FromQuery] string? q, [FromQuery] string? country)
        {
            var query = _context.Organizations.AsNoTracking().Where(o => o.IsVerified);
            if (!string.IsNullOrWhiteSpace(type)) query = query.Where(o => o.Type == type);
            if (!string.IsNullOrWhiteSpace(country)) query = query.Where(o => o.CountryCode == country.ToUpper());
            if (!string.IsNullOrWhiteSpace(q))
            {
                var term = q.Trim();
                query = query.Where(o => o.Name.Contains(term) || (o.City != null && o.City.Contains(term)));
            }

            var items = await SummaryQuery(query)
                .OrderByDescending(o => o.EventCount)
                .ThenBy(o => o.Name)
                .Take(200)
                .ToListAsync();
            return Ok(items);
        }

        /// <summary>Kişinin yöneticisi olduğu kuruluşlar</summary>
        [HttpGet("mine")]
        [Authorize]
        public async Task<ActionResult<IEnumerable<MyOrganizationDto>>> Mine()
        {
            var userId = GetCallerId();
            if (userId == null) return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });

            var items = await _context.OrganizationMembers
                .AsNoTracking()
                .Where(m => m.UserId == userId)
                .OrderBy(m => m.Organization.Name)
                .Select(m => new MyOrganizationDto
                {
                    OrganizationId = m.OrganizationId,
                    Name = m.Organization.Name,
                    Slug = m.Organization.Slug,
                    Type = m.Organization.Type,
                    IsVerified = m.Organization.IsVerified,
                    Role = m.Role,
                })
                .ToListAsync();
            return Ok(items);
        }

        /// <summary>
        /// Onay bekleyen kuruluşlar: platform yöneticisi hepsini, diğer kullanıcılar yalnızca
        /// yöneticisi oldukları kuruluşları görür.
        /// </summary>
        [HttpGet("pending")]
        [Authorize]
        public async Task<ActionResult<PendingOrganizationsDto>> Pending()
        {
            var userId = GetCallerId();
            if (userId == null) return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });

            var canApprove = await IsPlatformAdminAsync(userId.Value);
            var query = _context.Organizations.AsNoTracking().Where(o => !o.IsVerified);
            if (!canApprove)
            {
                query = query.Where(o => _context.OrganizationMembers.Any(m => m.OrganizationId == o.OrganizationId && m.UserId == userId));
            }

            var items = await query
                .OrderBy(o => o.CreatedAt)
                .Select(o => new PendingOrganizationDto
                {
                    OrganizationId = o.OrganizationId,
                    Name = o.Name,
                    Slug = o.Slug,
                    Type = o.Type,
                    CountryCode = o.CountryCode,
                    City = o.City,
                    CreatedAt = o.CreatedAt,
                    CreatedByName = _context.Users.Where(u => u.UserId == o.CreatedBy).Select(u => u.Name + " " + u.Surname).FirstOrDefault(),
                })
                .ToListAsync();
            return Ok(new PendingOrganizationsDto { CanApprove = canApprove, Items = items });
        }

        /// <summary>Kuruluş sayfası: bilgiler, istatistikler ve yöneticiler</summary>
        [HttpGet("{slug}")]
        public async Task<ActionResult<OrganizationDetailDto>> Get(string slug)
        {
            var org = await _context.Organizations.AsNoTracking().FirstOrDefaultAsync(o => o.Slug == slug);
            if (org == null || !await CanViewAsync(org, GetCallerId())) return NotFound(new { message = "Kuruluş bulunamadı." });

            var now = DateTime.UtcNow;
            var events = _context.Events.Where(e => e.OrganizationId == org.OrganizationId);
            var stats = new OrganizationStatsDto
            {
                EventCount = await events.CountAsync(),
                CompletedEventCount = await events.CountAsync(e => e.IsCompleted),
                UpcomingEventCount = await events.CountAsync(e => !e.IsCompleted && e.EventDate >= now),
                ParticipationCount = await _context.EventParticipants.CountAsync(p => p.Event.OrganizationId == org.OrganizationId),
            };

            var members = await _context.OrganizationMembers
                .AsNoTracking()
                .Where(m => m.OrganizationId == org.OrganizationId)
                .OrderBy(m => m.Role == OrganizationMember.RoleOwner ? 0 : 1)
                .ThenBy(m => m.JoinedAt)
                .Select(m => new OrganizationMemberDto
                {
                    UserId = m.UserId,
                    Name = m.User.Name,
                    Surname = m.User.Surname,
                    Role = m.Role,
                    JoinedAt = m.JoinedAt,
                })
                .ToListAsync();

            var callerId = GetCallerId();
            return Ok(new OrganizationDetailDto
            {
                OrganizationId = org.OrganizationId,
                Name = org.Name,
                Slug = org.Slug,
                Type = org.Type,
                CountryCode = org.CountryCode,
                City = org.City,
                IsVerified = org.IsVerified,
                VerifiedAt = org.VerifiedAt,
                Description = org.Description,
                Website = org.Website,
                CreatedAt = org.CreatedAt,
                EventCount = stats.EventCount,
                UpcomingEventCount = stats.UpcomingEventCount,
                Stats = stats,
                Members = members,
                MyRole = members.FirstOrDefault(m => m.UserId == callerId)?.Role,
            });
        }

        /// <summary>Kuruluşun etkinlikleri (yaklaşan ve geçmiş)</summary>
        [HttpGet("{slug}/events")]
        public async Task<IActionResult> GetEvents(string slug)
        {
            var org = await _context.Organizations.AsNoTracking().FirstOrDefaultAsync(o => o.Slug == slug);
            if (org == null || !await CanViewAsync(org, GetCallerId())) return NotFound(new { message = "Kuruluş bulunamadı." });

            var events = await _context.Events
                .AsNoTracking()
                .Include(e => e.MediaList)
                .Include(e => e.Participants)
                .Where(e => e.OrganizationId == org.OrganizationId)
                .OrderByDescending(e => e.EventDate)
                .ToListAsync();
            return Ok(events);
        }

        /// <summary>Yeni kuruluş başvurusu; açan kişi kuruluşun sahibi olur. Onaylanana kadar herkese açık değildir.</summary>
        [HttpPost]
        [Authorize]
        public async Task<ActionResult<OrganizationDetailDto>> Create([FromBody] OrganizationWriteRequest request)
        {
            var userId = GetCallerId();
            if (userId == null) return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });

            if (!await _context.Users.AnyAsync(u => u.UserId == userId && u.EmailVerifiedAt != null))
            {
                return StatusCode(StatusCodes.Status403Forbidden,
                    new { code = "EMAIL_NOT_VERIFIED", message = "Kuruluş açmak için önce e-posta adresinizi doğrulayın." });
            }

            var ownedCount = await _context.OrganizationMembers
                .CountAsync(m => m.UserId == userId && m.Role == OrganizationMember.RoleOwner);
            if (ownedCount >= MaxOrganizationsPerUser)
            {
                return BadRequest(new { code = "ORG_LIMIT", message = $"En fazla {MaxOrganizationsPerUser} kuruluş açabilirsiniz." });
            }

            var org = new Organization { CreatedBy = userId.Value, IsVerified = false };
            ApplyRequest(org, request);
            org.Slug = await UniqueSlugAsync(org.Name);

            await using var transaction = await _context.Database.BeginTransactionAsync();
            _context.Organizations.Add(org);
            await _context.SaveChangesAsync();
            _context.OrganizationMembers.Add(new OrganizationMember
            {
                OrganizationId = org.OrganizationId,
                UserId = userId.Value,
                Role = OrganizationMember.RoleOwner,
            });
            await _context.SaveChangesAsync();
            await transaction.CommitAsync();

            _logger.LogInformation("Kuruluş oluşturuldu {Slug} UserId: {UserId}", org.Slug, userId);
            return CreatedAtAction(nameof(Get), new { slug = org.Slug }, new { org.OrganizationId, org.Slug });
        }

        /// <summary>Kuruluş bilgilerini günceller (sahip ve yöneticiler). Adres (slug) değişmez.</summary>
        [HttpPut("{slug}")]
        [Authorize]
        public async Task<IActionResult> Update(string slug, [FromBody] OrganizationWriteRequest request)
        {
            var org = await _context.Organizations.FirstOrDefaultAsync(o => o.Slug == slug);
            if (org == null) return NotFound(new { message = "Kuruluş bulunamadı." });
            if (await GetRoleAsync(org.OrganizationId, GetCallerId()) == null) return Forbid();

            // Onaylanmış kuruluşun adı değişirse kuruluş yeniden onaya düşer
            if (org.IsVerified && !string.Equals(org.Name, request.Name.Trim(), StringComparison.Ordinal))
            {
                org.IsVerified = false;
                org.VerifiedAt = null;
            }

            ApplyRequest(org, request);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        /// <summary>Kayıtlı bir kullanıcıyı e-postasıyla kuruluşa yönetici olarak ekler (yalnızca sahipler)</summary>
        [HttpPost("{slug}/members")]
        [Authorize]
        public async Task<IActionResult> AddMember(string slug, [FromBody] OrganizationMemberRequest request)
        {
            var org = await _context.Organizations.AsNoTracking().FirstOrDefaultAsync(o => o.Slug == slug);
            if (org == null) return NotFound(new { message = "Kuruluş bulunamadı." });
            if (await GetRoleAsync(org.OrganizationId, GetCallerId()) != OrganizationMember.RoleOwner) return Forbid();

            var email = request.Email.Trim();
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (user == null || user.Email.EndsWith(reLeaf.Models.User.DeletedEmailSuffix, StringComparison.OrdinalIgnoreCase))
            {
                return NotFound(new { code = "ORG_MEMBER_NOT_FOUND", message = "Bu e-posta ile kayıtlı bir kullanıcı bulunamadı." });
            }

            if (user.EmailVerifiedAt == null)
            {
                return BadRequest(new { code = "ORG_MEMBER_NOT_VERIFIED", message = "Bu kişi e-posta adresini henüz doğrulamamış." });
            }

            var existing = await _context.OrganizationMembers
                .FirstOrDefaultAsync(m => m.OrganizationId == org.OrganizationId && m.UserId == user.UserId);
            if (existing != null)
            {
                existing.Role = request.Role;
            }
            else
            {
                _context.OrganizationMembers.Add(new OrganizationMember
                {
                    OrganizationId = org.OrganizationId,
                    UserId = user.UserId,
                    Role = request.Role,
                });
            }
            await _context.SaveChangesAsync();
            return NoContent();
        }

        /// <summary>Yöneticiyi kuruluştan çıkarır. Sahipler herkesi, herkes kendini çıkarabilir; son sahip çıkamaz.</summary>
        [HttpDelete("{slug}/members/{userId:int}")]
        [Authorize]
        public async Task<IActionResult> RemoveMember(string slug, int userId)
        {
            var org = await _context.Organizations.AsNoTracking().FirstOrDefaultAsync(o => o.Slug == slug);
            if (org == null) return NotFound(new { message = "Kuruluş bulunamadı." });

            var callerId = GetCallerId();
            var callerRole = await GetRoleAsync(org.OrganizationId, callerId);
            if (callerRole != OrganizationMember.RoleOwner && callerId != userId) return Forbid();

            var member = await _context.OrganizationMembers
                .FirstOrDefaultAsync(m => m.OrganizationId == org.OrganizationId && m.UserId == userId);
            if (member == null) return NotFound(new { message = "Yönetici bulunamadı." });

            if (member.Role == OrganizationMember.RoleOwner)
            {
                var owners = await _context.OrganizationMembers
                    .CountAsync(m => m.OrganizationId == org.OrganizationId && m.Role == OrganizationMember.RoleOwner);
                if (owners <= 1)
                {
                    return BadRequest(new { code = "ORG_LAST_OWNER", message = "Kuruluşun son sahibi çıkarılamaz. Önce başka bir sahip ekleyin." });
                }
            }

            _context.OrganizationMembers.Remove(member);
            await _context.SaveChangesAsync();
            return NoContent();
        }

        /// <summary>Kuruluşu onaylar ya da onayını kaldırır (yalnızca platform yöneticileri)</summary>
        [HttpPatch("{slug}/verification")]
        [Authorize]
        public async Task<IActionResult> SetVerification(string slug, [FromBody] OrganizationVerificationRequest request)
        {
            var callerId = GetCallerId();
            if (callerId == null || !await IsPlatformAdminAsync(callerId.Value)) return Forbid();

            var org = await _context.Organizations.FirstOrDefaultAsync(o => o.Slug == slug);
            if (org == null) return NotFound(new { message = "Kuruluş bulunamadı." });

            org.IsVerified = request.IsVerified;
            org.VerifiedAt = request.IsVerified ? DateTime.UtcNow : null;
            await _context.SaveChangesAsync();
            _logger.LogInformation("Kuruluş doğrulaması {Slug}: {IsVerified} (UserId: {UserId})", slug, request.IsVerified, callerId);
            return NoContent();
        }
    }
}
