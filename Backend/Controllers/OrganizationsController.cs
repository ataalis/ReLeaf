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
using Microsoft.Extensions.Logging;
using reLeaf.Data;
using reLeaf.DTOs.Organization;
using reLeaf.Models;
using reLeaf.Services;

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
        private readonly OrganizationReviewService _review;
        private readonly AccountService _accountService;
        private readonly ILogger<OrganizationsController> _logger;

        public OrganizationsController(ApplicationDbContext context, OrganizationReviewService review,
            AccountService accountService, ILogger<OrganizationsController> logger)
        {
            _context = context;
            _review = review;
            _accountService = accountService;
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

        // Onay bekleyen kuruluşu yalnızca kendi yöneticileri ve platform yöneticileri görür
        private async Task<bool> CanViewAsync(Organization org, int? callerId)
        {
            if (org.IsVerified) return true;
            if (callerId == null) return false;
            return await GetRoleAsync(org.OrganizationId, callerId) != null || await _review.IsPlatformAdminAsync(callerId.Value);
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
            if (!string.IsNullOrWhiteSpace(request.ApplicationNote)) target.ApplicationNote = request.ApplicationNote.Trim();

            var officialEmail = string.IsNullOrWhiteSpace(request.OfficialEmail) ? null : request.OfficialEmail.Trim();
            if (!string.Equals(target.OfficialEmail, officialEmail, StringComparison.OrdinalIgnoreCase))
            {
                target.OfficialEmail = officialEmail;
                target.OfficialEmailVerifiedAt = null;
            }
        }

        private IActionResult NoteRequired() => BadRequest(new
        {
            code = "ORG_NOTE_REQUIRED",
            message = "Kuruluşla ilişkinizi ve bunu nasıl doğrulayabileceğimizi yazın.",
        });

        // Web, seçili dili Accept-Language ile gönderir; diğer durumlarda e-postalar Türkçedir
        private bool IsEnglish => Request.Headers.AcceptLanguage.ToString().StartsWith("en", StringComparison.OrdinalIgnoreCase);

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
                    IsRejected = m.Organization.RejectedAt != null,
                    Role = m.Role,
                })
                .ToListAsync();
            return Ok(items);
        }

        /// <summary>
        /// Onaylanmamış kuruluşlar: platform yöneticisi onay bekleyenlerin hepsini, herkes kendi
        /// yöneticisi olduğu bekleyen ve reddedilen kuruluşları görür.
        /// </summary>
        [HttpGet("pending")]
        [Authorize]
        public async Task<ActionResult<PendingOrganizationsDto>> Pending()
        {
            var userId = GetCallerId();
            if (userId == null) return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });

            var canApprove = await _review.IsPlatformAdminAsync(userId.Value);
            var items = await _context.Organizations
                .AsNoTracking()
                .Where(o => !o.IsVerified)
                .Where(o => (canApprove && o.RejectedAt == null)
                    || _context.OrganizationMembers.Any(m => m.OrganizationId == o.OrganizationId && m.UserId == userId))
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
                    Website = o.Website,
                    ApplicationNote = o.ApplicationNote,
                    OfficialEmail = o.OfficialEmail,
                    OfficialEmailVerified = o.OfficialEmailVerifiedAt != null,
                    IsRejected = o.RejectedAt != null,
                    RejectionReason = o.RejectionReason,
                    IsMine = _context.OrganizationMembers.Any(m => m.OrganizationId == o.OrganizationId && m.UserId == userId),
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
            var myRole = members.FirstOrDefault(m => m.UserId == callerId)?.Role;
            var detail = new OrganizationDetailDto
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
                MyRole = myRole,
            };

            if (myRole != null || (callerId != null && await _review.IsPlatformAdminAsync(callerId.Value)))
            {
                detail.ApplicationNote = org.ApplicationNote;
                detail.OfficialEmail = org.OfficialEmail;
                detail.OfficialEmailVerified = org.OfficialEmailVerifiedAt != null;
                detail.IsRejected = org.RejectedAt != null;
                detail.RejectionReason = org.RejectionReason;
            }
            return Ok(detail);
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
        public async Task<IActionResult> Create([FromBody] OrganizationWriteRequest request)
        {
            var userId = GetCallerId();
            if (userId == null) return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });

            if (!await _context.Users.AnyAsync(u => u.UserId == userId && u.EmailVerifiedAt != null))
            {
                return StatusCode(StatusCodes.Status403Forbidden,
                    new { code = "EMAIL_NOT_VERIFIED", message = "Kuruluş açmak için önce e-posta adresinizi doğrulayın." });
            }

            if (string.IsNullOrWhiteSpace(request.ApplicationNote)) return NoteRequired();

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
            await _review.NotifyAdminsAsync(org);
            if (org.OfficialEmail != null) await _accountService.SendOrganizationEmailAsync(userId.Value, org, IsEnglish);
            return CreatedAtAction(nameof(Get), new { slug = org.Slug }, new { org.OrganizationId, org.Slug });
        }

        /// <summary>
        /// Kuruluş bilgilerini günceller (sahip ve yöneticiler). Adres (slug) değişmez. Reddedilmiş
        /// başvuru kaydedilince yeniden onaya gönderilmiş olur.
        /// </summary>
        [HttpPut("{slug}")]
        [Authorize]
        public async Task<IActionResult> Update(string slug, [FromBody] OrganizationWriteRequest request)
        {
            var org = await _context.Organizations.FirstOrDefaultAsync(o => o.Slug == slug);
            if (org == null) return NotFound(new { message = "Kuruluş bulunamadı." });
            var callerId = GetCallerId();
            if (await GetRoleAsync(org.OrganizationId, callerId) == null) return Forbid();
            if (!org.IsVerified && string.IsNullOrWhiteSpace(request.ApplicationNote) && org.ApplicationNote == null) return NoteRequired();

            var (oldName, oldType, oldWebsite, oldOfficialEmail) = (org.Name, org.Type, org.Website, org.OfficialEmail);
            ApplyRequest(org, request);

            // Onay kuruluşun kimliğine verilir: adı, türü ya da web sitesi değişirse yeniden onaya düşer
            var identityChanged = org.Name != oldName || org.Type != oldType || org.Website != oldWebsite;
            var needsReview = org.RejectedAt != null || (org.IsVerified && identityChanged);
            if (needsReview)
            {
                org.IsVerified = false;
                org.VerifiedAt = null;
                org.RejectedAt = null;
                org.RejectionReason = null;
            }
            await _context.SaveChangesAsync();

            if (needsReview) await _review.NotifyAdminsAsync(org);
            if (org.OfficialEmail != null && org.OfficialEmailVerifiedAt == null && org.OfficialEmail != oldOfficialEmail)
            {
                await _accountService.SendOrganizationEmailAsync(callerId!.Value, org, IsEnglish);
            }
            return NoContent();
        }

        /// <summary>Kuruluşu ya da başvurusunu kalıcı olarak kapatır (yalnızca sahipler). Etkinlikleri kişisel etkinlik olarak kalır.</summary>
        [HttpDelete("{slug}")]
        [Authorize]
        public async Task<IActionResult> Delete(string slug)
        {
            var org = await _context.Organizations.FirstOrDefaultAsync(o => o.Slug == slug);
            if (org == null) return NotFound(new { message = "Kuruluş bulunamadı." });
            var callerId = GetCallerId();
            if (await GetRoleAsync(org.OrganizationId, callerId) != OrganizationMember.RoleOwner) return Forbid();

            _context.Organizations.Remove(org);
            await _context.SaveChangesAsync();
            _logger.LogInformation("Kuruluş kapatıldı {Slug} UserId: {UserId}", slug, callerId);
            return NoContent();
        }

        /// <summary>Kurumsal adresi doğrulama bağlantısını yeniden gönderir (sahip ve yöneticiler)</summary>
        [HttpPost("{slug}/official-email")]
        [Authorize]
        public async Task<IActionResult> SendOfficialEmail(string slug)
        {
            var org = await _context.Organizations.AsNoTracking().FirstOrDefaultAsync(o => o.Slug == slug);
            if (org == null) return NotFound(new { message = "Kuruluş bulunamadı." });
            var callerId = GetCallerId();
            if (await GetRoleAsync(org.OrganizationId, callerId) == null) return Forbid();

            var error = await _accountService.SendOrganizationEmailAsync(callerId!.Value, org, IsEnglish);
            return error == null ? NoContent() : BadRequest(new { code = error, message = AccountService.ErrorMessage(error) });
        }

        /// <summary>Kurumsal adrese gelen bağlantıyı onaylar</summary>
        [HttpPost("verify-official-email")]
        [Authorize]
        public async Task<IActionResult> VerifyOfficialEmail([FromBody] VerifyEmailModel model)
        {
            var callerId = GetCallerId();
            if (callerId == null) return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });

            var (error, email) = await _accountService.ConfirmOrganizationEmailAsync(callerId.Value, model.Token);
            return error == null ? Ok(new { email }) : BadRequest(new { code = error, message = AccountService.ErrorMessage(error) });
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

        /// <summary>Kuruluşu onaylar, gerekçesiyle reddeder ya da onayını kaldırır (yalnızca platform yöneticileri)</summary>
        [HttpPatch("{slug}/verification")]
        [Authorize]
        public async Task<IActionResult> SetVerification(string slug, [FromBody] OrganizationVerificationRequest request)
        {
            var callerId = GetCallerId();
            if (callerId == null || !await _review.IsPlatformAdminAsync(callerId.Value)) return Forbid();

            var org = await _context.Organizations.FirstOrDefaultAsync(o => o.Slug == slug);
            if (org == null) return NotFound(new { message = "Kuruluş bulunamadı." });

            var reason = request.IsVerified || string.IsNullOrWhiteSpace(request.Reason) ? null : request.Reason.Trim();
            var newlyApproved = request.IsVerified && !org.IsVerified;

            org.IsVerified = request.IsVerified;
            org.VerifiedAt = request.IsVerified ? DateTime.UtcNow : null;
            org.RejectedAt = reason != null ? DateTime.UtcNow : null;
            org.RejectionReason = reason;
            await _context.SaveChangesAsync();
            if (newlyApproved || reason != null) await _review.NotifyOwnersAsync(org);
            _logger.LogInformation("Kuruluş doğrulaması {Slug}: {IsVerified} (UserId: {UserId})", slug, request.IsVerified, callerId);
            return NoContent();
        }
    }
}
