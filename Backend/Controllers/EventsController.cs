using System;
using System.Collections.Generic;
using System.Linq;
using System.Linq.Expressions;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using reLeaf.Data;
using reLeaf.Models;
using System.ComponentModel.DataAnnotations;
using System.IO;
using reLeaf.Services;
using reLeaf.DTOs.Event;

namespace reLeaf.Controllers
{
    /// <summary>
    /// Etkinlik işlemleri için API controller
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class EventsController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<EventsController> _logger;
        private readonly IEventService _eventService;

        private const int MinParticipantsForPoints = 2;

        // Web formundaki sınırla (EventForm.js, MAX_YEARS_AHEAD) aynı olmalı
        private const int MaxYearsAhead = 3;

        private const int MaxPageSize = 100;

        private const string InvalidPeriodMessage = "Geçersiz liste. upcoming ya da past olmalı.";

        private const double EarthRadiusKm = 6371;
        private const double RadiansPerDegree = Math.PI / 180;

        /// <summary>
        /// EventsController sınıfı constructor'ı
        /// </summary>
        /// <param name="context">DbContext bağımlılığı</param>
        /// <param name="logger">Logger bağımlılığı</param>
        /// <param name="eventService">EventService bağımlılığı</param>
        public EventsController(ApplicationDbContext context, ILogger<EventsController> logger, IEventService eventService)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
            _eventService = eventService;
        }

        private int? GetCallerId()
        {
            var claim = User.FindFirst("UserId")?.Value;
            return int.TryParse(claim, out var id) ? id : null;
        }

        // Etkinlik tarihleri her yerde UTC tutulur ve karşılaştırılır
        private static DateTime ToUtc(DateTime value) => value.Kind == DateTimeKind.Local
            ? value.ToUniversalTime()
            : DateTime.SpecifyKind(value, DateTimeKind.Utc);

        private static bool HasStarted(Events @event) => @event.EventDate <= DateTime.UtcNow;

        /// <summary>
        /// Yeni seçilen tarih geçersizse kullanıcıya gösterilecek mesajı, geçerliyse null döndürür
        /// </summary>
        private static string? ValidateNewDate(DateTime eventDate)
        {
            var now = DateTime.UtcNow;
            if (ToUtc(eventDate) <= now)
            {
                return "Etkinlik tarihi ve saati geçmişte olamaz.";
            }
            // Formda gün seçildiği için son günün tamamı kabul edilir
            if (ToUtc(eventDate) > now.AddYears(MaxYearsAhead).AddDays(1))
            {
                return $"Etkinlik en fazla {MaxYearsAhead} yıl sonrasına oluşturulabilir.";
            }
            return null;
        }

        private static void ApplyRequest(Events target, EventWriteRequest request)
        {
            target.Title = request.Title;
            target.Description = request.Description;
            target.Location = request.Location;
            target.EventDate = ToUtc(request.EventDate!.Value);
            target.Latitude = request.Latitude!.Value;
            target.Longitude = request.Longitude!.Value;
            target.EventType = request.EventType;
            target.OrganizationId = request.OrganizationId;
        }

        /// <summary>
        /// Etkinliği düzenleyen kişi ya da etkinlik bir kuruluş adınaysa o kuruluşun yöneticileri
        /// etkinliği düzenleyebilir, silebilir ve tamamlayabilir.
        /// </summary>
        private async Task<bool> CanManageEventAsync(Events @event, int userId)
        {
            if (@event.CreatedBy == userId) return true;
            return @event.OrganizationId != null
                && await _context.OrganizationMembers.AnyAsync(m => m.OrganizationId == @event.OrganizationId && m.UserId == userId);
        }

        /// <summary>
        /// Kuruluş adına etkinlik yalnızca onaylanmış kuruluşun yöneticileri tarafından açılabilir.
        /// </summary>
        private async Task<bool> CanActForOrganizationAsync(int? organizationId, int userId)
        {
            return organizationId == null
                || await _context.OrganizationMembers.AnyAsync(m => m.OrganizationId == organizationId && m.UserId == userId && m.Organization.IsVerified);
        }

        // Onay bekleyen kuruluşun bilgisi etkinliklerde herkese gösterilmez. Yalnızca yanıtı
        // etkiler; bu metottan sonra SaveChanges çağrılmamalı.
        private static void HidePendingOrganization(Events @event)
        {
            if (@event.Organization?.IsVerified == false) @event.Organization = null;
        }

        /// <summary>
        /// Etkinliğe fotoğraf yalnızca etkinliği yönetenler ve katılımcılar ekleyebilir
        /// </summary>
        private async Task<bool> CanAddMediaAsync(Events @event, int userId)
        {
            return await CanManageEventAsync(@event, userId)
                || await _context.EventParticipants.AnyAsync(p => p.EventId == @event.EventId && p.UserId == userId);
        }

        /// <summary>
        /// "Sonra" fotoğrafı ancak etkinlik başladıktan ya da tamamlandıktan sonra eklenebilir.
        /// </summary>
        private static bool AfterPhotosAllowed(Events @event) =>
            @event.IsCompleted || HasStarted(@event);

        private static object? ValidatePhase(Events @event, string phase)
        {
            if (!Media.IsValidPhase(phase))
            {
                return new { code = "MEDIA_PHASE_INVALID", message = "Geçersiz fotoğraf türü. before, after ya da general olmalı." };
            }
            if (phase == Media.PhaseAfter && !AfterPhotosAllowed(@event))
            {
                return new { code = "MEDIA_AFTER_TOO_EARLY", message = "Sonra fotoğrafları etkinlik başladıktan sonra eklenebilir." };
            }
            return null;
        }

        /// <summary>
        /// Etkinlik fotoğrafının önce/sonra/genel etiketini değiştirir (yalnızca organizatör)
        /// </summary>
        [HttpPatch("{eventId}/media/{mediaId}/phase")]
        [Authorize]
        public async Task<IActionResult> UpdateMediaPhase(int eventId, int mediaId, [FromBody] MediaPhaseRequest request)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                {
                    return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
                }

                var @event = await _context.Events.FindAsync(eventId);
                if (@event == null)
                {
                    return NotFound(new { message = $"ID: {eventId} olan etkinlik bulunamadı." });
                }

                if (!await CanManageEventAsync(@event, userId.Value))
                {
                    return Forbid();
                }

                var media = await _context.Media.FirstOrDefaultAsync(m => m.MediaId == mediaId && m.EventId == eventId);
                if (media == null)
                {
                    return NotFound(new { message = "Fotoğraf bu etkinlikte bulunamadı." });
                }

                var phase = (request.Phase ?? string.Empty).Trim().ToLowerInvariant();
                var phaseError = ValidatePhase(@event, phase);
                if (phaseError != null)
                {
                    return BadRequest(phaseError);
                }

                media.MediaType = phase;

                // Etiketi değişen fotoğraf artık uymadığı vitrin tarafından çıkarılır
                if (@event.ShowcaseBeforeMediaId == mediaId && phase != Media.PhaseBefore) @event.ShowcaseBeforeMediaId = null;
                if (@event.ShowcaseAfterMediaId == mediaId && phase != Media.PhaseAfter) @event.ShowcaseAfterMediaId = null;

                await _context.SaveChangesAsync();
                return Ok(media);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Fotoğraf etiketi güncellenirken hata oluştu EventId: {EventId}, MediaId: {MediaId}", eventId, mediaId);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Etkinliğin önce/sonra vitrin çiftini belirler (yalnızca organizatör). Boş değer vitrini temizler.
        /// </summary>
        [HttpPut("{id}/showcase")]
        [Authorize]
        public async Task<IActionResult> UpdateShowcase(int id, [FromBody] ShowcaseRequest request)
        {
            try
            {
                var userId = GetCurrentUserId();
                if (userId == null)
                {
                    return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
                }

                var @event = await _context.Events.FindAsync(id);
                if (@event == null)
                {
                    return NotFound(new { message = $"ID: {id} olan etkinlik bulunamadı." });
                }

                if (!await CanManageEventAsync(@event, userId.Value))
                {
                    return Forbid();
                }

                if (request.BeforeMediaId.HasValue && !await _context.Media.AnyAsync(m =>
                        m.MediaId == request.BeforeMediaId && m.EventId == id && m.MediaType == Media.PhaseBefore))
                {
                    return BadRequest(new { code = "SHOWCASE_INVALID", message = "Vitrin için seçilen fotoğraf bu etkinliğin bir önce fotoğrafı olmalı." });
                }

                if (request.AfterMediaId.HasValue && !await _context.Media.AnyAsync(m =>
                        m.MediaId == request.AfterMediaId && m.EventId == id && m.MediaType == Media.PhaseAfter))
                {
                    return BadRequest(new { code = "SHOWCASE_INVALID", message = "Vitrin için seçilen fotoğraf bu etkinliğin bir sonra fotoğrafı olmalı." });
                }

                @event.ShowcaseBeforeMediaId = request.BeforeMediaId;
                @event.ShowcaseAfterMediaId = request.AfterMediaId;
                await _context.SaveChangesAsync();

                return Ok(new { showcaseBeforeMediaId = @event.ShowcaseBeforeMediaId, showcaseAfterMediaId = @event.ShowcaseAfterMediaId });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Vitrin güncellenirken hata oluştu EventId: {EventId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        private int? GetCurrentUserId()
        {
            var userIdStr = User.FindFirst("UserId")?.Value;
            return int.TryParse(userIdStr, out var userId) ? userId : null;
        }

        /// <summary>
        /// Tüm etkinlikleri listeler
        /// </summary>
        /// <returns>Etkinlik listesi</returns>
        [HttpGet]
        public async Task<ActionResult<IEnumerable<Events>>> GetEvents()
        {
            try
            {
                _logger.LogInformation("Tüm etkinlikler istendi");
                var events = await _context.Events
                    .Include(e => e.MediaList)
                    .Include(e => e.Participants)
                    .Include(e => e.Organization)
                    .ToListAsync();
                
                // Null durumları için kontrol
                events = events ?? new List<Events>();
                events.ForEach(HidePendingOrganization);
                int eventCount = events.Count();
                
                _logger.LogInformation("{Count} etkinlik bulundu", eventCount);
                return Ok(events);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlikleri getirirken hata oluştu");
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinlikleri getirirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// ID'ye göre etkinlik getirir
        /// </summary>
        /// <param name="id">Etkinlik ID'si</param>
        /// <returns>Etkinlik detayları</returns>
        [HttpGet("{id}")]
        public async Task<ActionResult<Events>> GetEvent(int id)
        {
            try
            {
                _logger.LogInformation("Etkinlik istendi ID: {EventId}", id);
                
                var @event = await _context.Events
                    .Include(e => e.MediaList)
                    .Include(e => e.Participants)
                    .Include(e => e.Creator)
                    .Include(e => e.Organization)
                    .FirstOrDefaultAsync(e => e.EventId == id);

                if (@event == null)
                {
                    _logger.LogWarning("Etkinlik bulunamadı ID: {EventId}", id);
                    return NotFound(new { message = $"ID: {id} olan etkinlik bulunamadı." });
                }

                HidePendingOrganization(@event);
                _logger.LogInformation("Etkinlik bulundu ID: {EventId}", id);
                return @event;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlik getirirken hata oluştu ID: {EventId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinliği getirirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Yaklaşan (gelecek) etkinlikleri listeler
        /// </summary>
        /// <returns>Yaklaşan etkinlik listesi</returns>
        [HttpGet("upcoming")]
        public async Task<ActionResult<IEnumerable<Events>>> GetUpcomingEvents()
        {
            try
            {
                _logger.LogInformation("Yaklaşan etkinlikler istendi");
                var now = DateTime.UtcNow;
                var events = await _context.Events
                    .Include(e => e.MediaList)
                    .Include(e => e.Participants)
                    .Include(e => e.Organization)
                    .Where(e => e.EventDate > now && !e.IsCompleted)
                    .OrderBy(e => e.EventDate)
                    .ToListAsync();
                
                // Null durumları için kontrol
                events = events ?? new List<Events>();
                events.ForEach(HidePendingOrganization);
                int eventCount = events.Count();
                
                _logger.LogInformation("{Count} yaklaşan etkinlik bulundu", eventCount);
                return Ok(events);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Yaklaşan etkinlikleri getirirken hata oluştu");
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Yaklaşan etkinlikleri getirirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        private static bool IsValidPeriod(string period) => period == "upcoming" || period == "past";

        /// <summary>
        /// Yaklaşan ya da geçmiş etkinliklerden filtrelere uyanlar (sırasız)
        /// </summary>
        private IQueryable<Events> FilterEvents(string period, EventFilterQuery filter)
        {
            var now = DateTime.UtcNow;
            Expression<Func<Events, bool>> inPeriod = period == "upcoming"
                ? e => e.EventDate > now && !e.IsCompleted
                : e => e.EventDate <= now || e.IsCompleted;
            var query = _context.Events.AsNoTracking().Where(inPeriod);

            if (filter.Types.Count > 0)
            {
                var types = filter.Types;
                query = query.Where(e => types.Contains(e.EventType));
            }
            if (filter.From != null)
            {
                var from = ToUtc(filter.From.Value);
                query = query.Where(e => e.EventDate >= from);
            }
            if (filter.To != null)
            {
                var to = ToUtc(filter.To.Value);
                query = query.Where(e => e.EventDate < to);
            }
            if (filter.Latitude != null && filter.Longitude != null && filter.RadiusKm != null)
            {
                // Haversine: uzaklığın kendisi yerine sin² değeri karşılaştırılır, böylece
                // yuvarlama hatası veritabanında tanımsız bir arcsin/arccos hesabına yol açmaz.
                var latitude = filter.Latitude.Value;
                var longitude = filter.Longitude.Value;
                var cosLatitude = Math.Cos(latitude * RadiansPerDegree);
                var limit = Math.Pow(Math.Sin(filter.RadiusKm.Value / EarthRadiusKm / 2), 2);
                query = query.Where(e =>
                    Math.Pow(Math.Sin(((double)e.Latitude - latitude) * RadiansPerDegree / 2), 2)
                    + cosLatitude * Math.Cos((double)e.Latitude * RadiansPerDegree)
                        * Math.Pow(Math.Sin(((double)e.Longitude - longitude) * RadiansPerDegree / 2), 2)
                    <= limit);
            }
            return query;
        }

        /// <summary>
        /// Etkinlikleri sayfa sayfa listeler: yaklaşanlar en yakından, geçmiştekiler en yeniden başlar
        /// </summary>
        /// <param name="period">upcoming ya da past</param>
        /// <param name="afterDate">Önceki sayfanın son etkinliğinin tarihi (ilk sayfada boş)</param>
        /// <param name="afterId">Önceki sayfanın son etkinliğinin kimliği (ilk sayfada boş)</param>
        /// <param name="take">Sayfadaki etkinlik sayısı (en fazla 100)</param>
        /// <param name="filter">Tür, tarih ve uzaklık filtreleri</param>
        [HttpGet("page")]
        public async Task<ActionResult<EventPageDto>> GetEventPage(
            string period = "upcoming", DateTime? afterDate = null, int? afterId = null, int take = 20,
            [FromQuery] EventFilterQuery? filter = null)
        {
            if (!IsValidPeriod(period))
            {
                return BadRequest(new { message = InvalidPeriodMessage });
            }

            try
            {
                var upcoming = period == "upcoming";
                take = Math.Clamp(take, 1, MaxPageSize);
                var query = FilterEvents(period, filter ?? new EventFilterQuery());

                // Sıra numarası yerine son etkinlikten devam edilir; arada etkinlik eklenir ya da
                // başlarsa liste kaymaz, hiçbir etkinlik atlanmaz ya da iki kez gelmez.
                if (afterDate != null && afterId != null)
                {
                    var date = ToUtc(afterDate.Value);
                    Expression<Func<Events, bool>> afterCursor = upcoming
                        ? e => e.EventDate > date || (e.EventDate == date && e.EventId > afterId)
                        : e => e.EventDate < date || (e.EventDate == date && e.EventId < afterId);
                    query = query.Where(afterCursor);
                }

                query = upcoming
                    ? query.OrderBy(e => e.EventDate).ThenBy(e => e.EventId)
                    : query.OrderByDescending(e => e.EventDate).ThenByDescending(e => e.EventId);

                // Bir fazlası istenir: gelirse sonraki sayfa vardır
                var items = await query
                    .Take(take + 1)
                    .Select(e => new EventSummaryDto
                    {
                        EventId = e.EventId,
                        EventDate = e.EventDate,
                        Title = e.Title,
                        Location = e.Location,
                        EventType = e.EventType,
                        IsCompleted = e.IsCompleted,
                        ParticipantCount = e.Participants.Count,
                        // Kapak: organizatörün seçtiği "sonra" fotoğrafı, yoksa ilk yüklenen
                        CoverPath = e.MediaList
                            .OrderBy(m => m.MediaId == e.ShowcaseAfterMediaId ? 0 : 1)
                            .ThenBy(m => m.MediaId)
                            .Select(m => m.FilePath)
                            .FirstOrDefault()
                    })
                    .ToListAsync();

                var hasMore = items.Count > take;
                if (hasMore) items.RemoveAt(take);
                return Ok(new EventPageDto { Items = items, HasMore = hasMore });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlik sayfası getirilirken hata oluştu Period: {Period}", period);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Etkinlikleri getirirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Filtrelere uyan etkinlik sayısı
        /// </summary>
        /// <param name="period">upcoming ya da past</param>
        /// <param name="filter">Tür, tarih ve uzaklık filtreleri</param>
        [HttpGet("count")]
        public async Task<ActionResult<EventCountDto>> GetEventCount(
            string period = "upcoming", [FromQuery] EventFilterQuery? filter = null)
        {
            if (!IsValidPeriod(period))
            {
                return BadRequest(new { message = InvalidPeriodMessage });
            }

            try
            {
                return Ok(new EventCountDto { Count = await FilterEvents(period, filter ?? new EventFilterQuery()).CountAsync() });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlik sayısı alınırken hata oluştu Period: {Period}", period);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Etkinlik sayısı alınırken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Hem önce hem sonra fotoğrafı olan en yeni etkinliğin karşılaştırması; böyle bir etkinlik yoksa 204
        /// </summary>
        [HttpGet("latest-comparison")]
        public async Task<ActionResult<EventComparisonDto>> GetLatestComparison()
        {
            try
            {
                // Organizatörün seçtiği çift, yoksa ilk "önce" ve son "sonra" (web'deki beforeAfter.js ile aynı)
                var comparison = await _context.Events.AsNoTracking()
                    .Where(e => e.MediaList.Any(m => m.MediaType == Media.PhaseBefore)
                        && e.MediaList.Any(m => m.MediaType == Media.PhaseAfter))
                    .OrderByDescending(e => e.EventDate).ThenByDescending(e => e.EventId)
                    .Select(e => new EventComparisonDto
                    {
                        EventId = e.EventId,
                        Title = e.Title,
                        ParticipantCount = e.Participants.Count,
                        BeforePath = e.MediaList
                            .Where(m => m.MediaType == Media.PhaseBefore)
                            .OrderBy(m => m.MediaId == e.ShowcaseBeforeMediaId ? 0 : 1)
                            .ThenBy(m => m.MediaId)
                            .Select(m => m.FilePath)
                            .First(),
                        AfterPath = e.MediaList
                            .Where(m => m.MediaType == Media.PhaseAfter)
                            .OrderBy(m => m.MediaId == e.ShowcaseAfterMediaId ? 0 : 1)
                            .ThenByDescending(m => m.MediaId)
                            .Select(m => m.FilePath)
                            .First()
                    })
                    .FirstOrDefaultAsync();
                if (comparison == null) return NoContent();
                return Ok(comparison);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Önce/sonra karşılaştırması getirilirken hata oluştu");
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Karşılaştırma getirilirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Tamamlanmış etkinlikleri listeler
        /// </summary>
        /// <returns>Tamamlanmış etkinlik listesi</returns>
        [HttpGet("completed")]
        public async Task<ActionResult<IEnumerable<Events>>> GetCompletedEvents()
        {
            try
            {
                _logger.LogInformation("Tamamlanan etkinlikler istendi");
                var events = await _context.Events
                    .Include(e => e.MediaList)
                    .Include(e => e.Participants)
                    .Include(e => e.Organization)
                    .Where(e => e.IsCompleted)
                    .OrderByDescending(e => e.EventDate)
                    .ToListAsync();
                
                // Null durumları için kontrol
                events = events ?? new List<Events>();
                events.ForEach(HidePendingOrganization);
                int eventCount = events.Count();
                
                _logger.LogInformation("{Count} tamamlanan etkinlik bulundu", eventCount);
                return Ok(events);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Tamamlanan etkinlikleri getirirken hata oluştu");
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Tamamlanan etkinlikleri getirirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Yeni etkinlik oluşturur
        /// </summary>
        /// <param name="eventData">Etkinlik verileri</param>
        /// <returns>Oluşturulan etkinlik</returns>
        [HttpPost]
        [Authorize]
        public async Task<ActionResult<Events>> CreateEvent([FromBody] EventWriteRequest request)
        {
            try
            {
                _logger.LogInformation("Etkinlik oluşturma isteği alındı");
                
                if (request == null)
                {
                    _logger.LogWarning("Geçersiz etkinlik verisi: Veri null");
                    return BadRequest(new { message = "Etkinlik verisi gereklidir." });
                }

                // Ekleyen kullanıcı kimliğini al
                var userId = User.FindFirst("UserId")?.Value;
                
                if (string.IsNullOrEmpty(userId))
                {
                    _logger.LogWarning("Etkinlik oluşturma başarısız: Kullanıcı kimliği bulunamadı");
                    return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
                }

                // Kullanıcı ID'sini sayıya çevir
                if (!int.TryParse(userId, out int userIdInt))
                {
                    _logger.LogWarning("Etkinlik oluşturma başarısız: Geçersiz kullanıcı kimliği formatı: {UserId}", userId);
                    return BadRequest(new { message = "Geçersiz kullanıcı kimliği formatı." });
                }

                var dateError = ValidateNewDate(request.EventDate!.Value);
                if (dateError != null)
                {
                    return BadRequest(new { message = dateError });
                }

                if (!await CanActForOrganizationAsync(request.OrganizationId, userIdInt))
                {
                    return StatusCode(StatusCodes.Status403Forbidden,
                        new { code = "ORG_NOT_MEMBER", message = "Bu kuruluş adına etkinlik açamazsınız: yöneticisi değilsiniz ya da kuruluş henüz onaylanmadı." });
                }

                var eventData = new Events { CreatedBy = userIdInt, IsCompleted = false };
                ApplyRequest(eventData, request);

                // Etkinliği veritabanına ekle
                _context.Events.Add(eventData);
                await _context.SaveChangesAsync();

                // Etkinliği oluşturan kullanıcıyı katılımcı olarak ekle
                var participant = new EventParticipants
                {
                    EventId = eventData.EventId,
                    UserId = userIdInt,
                    JoinedAt = DateTime.Now
                };
                
                _context.EventParticipants.Add(participant);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Etkinlik başarıyla oluşturuldu ID: {EventId}, oluşturan kullanıcı katılımcı olarak eklendi UserId: {UserId}", eventData.EventId, userIdInt);
                return CreatedAtAction(nameof(GetEvent), new { id = eventData.EventId }, eventData);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlik oluştururken hata oluştu");
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinlik oluştururken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Etkinlik bilgilerini günceller
        /// </summary>
        /// <param name="id">Etkinlik ID'si</param>
        /// <param name="eventData">Güncellenecek etkinlik verileri</param>
        /// <returns>Güncellenen etkinlik</returns>
        [HttpPut("{id}")]
        [Authorize]
        public async Task<IActionResult> UpdateEvent(int id, [FromBody] EventWriteRequest request)
        {
            try
            {
                _logger.LogInformation("Etkinlik güncelleme isteği alındı ID: {EventId}", id);
                
                if (request == null)
                {
                    _logger.LogWarning("Geçersiz etkinlik verisi: Veri null");
                    return BadRequest(new { message = "Etkinlik verisi gereklidir." });
                }

                var existingEvent = await _context.Events.FindAsync(id);
                
                if (existingEvent == null)
                {
                    _logger.LogWarning("Etkinlik güncelleme başarısız: Etkinlik bulunamadı ID: {EventId}", id);
                    return NotFound(new { message = $"ID: {id} olan etkinlik bulunamadı." });
                }

                // Kullanıcı kimliğini al
                var userIdStr = User.FindFirst("UserId")?.Value;
                if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
                {
                    _logger.LogWarning("Etkinlik güncelleme başarısız: Kullanıcı kimliği bulunamadı");
                    return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
                }

                // Etkinlik sahibi ya da kuruluş yöneticisi kontrolü
                if (!await CanManageEventAsync(existingEvent, userId))
                {
                    _logger.LogWarning("Etkinlik güncelleme başarısız: Yetkisiz erişim, UserId: {UserId}, EventId: {EventId}", userId, id);
                    return Forbid();
                }

                // Kuruluş değiştiriliyorsa yeni kuruluşun da yöneticisi olmak gerekir
                if (request.OrganizationId != existingEvent.OrganizationId
                    && !await CanActForOrganizationAsync(request.OrganizationId, userId))
                {
                    return StatusCode(StatusCodes.Status403Forbidden,
                        new { code = "ORG_NOT_MEMBER", message = "Bu kuruluş adına etkinlik açamazsınız: yöneticisi değilsiniz ya da kuruluş henüz onaylanmadı." });
                }

                if (existingEvent.IsCompleted)
                {
                    return BadRequest(new { message = "Tamamlanmış bir etkinlik düzenlenemez." });
                }

                // Tarih değişmediyse eski kayıtlar da düzenlenebilsin diye yeniden denetlenmez
                if (ToUtc(request.EventDate!.Value) != existingEvent.EventDate)
                {
                    var dateError = ValidateNewDate(request.EventDate.Value);
                    if (dateError != null)
                    {
                        return BadRequest(new { message = dateError });
                    }
                }

                // Yalnızca düzenlenebilir alanlar mevcut kayda aktarılır
                ApplyRequest(existingEvent, request);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Etkinlik başarıyla güncellendi ID: {EventId}", id);
                return NoContent();
            }
            catch (DbUpdateConcurrencyException ex)
            {
                _logger.LogError(ex, "Etkinlik güncellenirken eşzamanlılık hatası oluştu ID: {EventId}", id);
                return StatusCode(StatusCodes.Status409Conflict, 
                    new { message = "Etkinlik başka bir kullanıcı tarafından değiştirilmiş olabilir. Lütfen sayfayı yenileyip tekrar deneyin." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlik güncellenirken hata oluştu ID: {EventId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinlik güncellenirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Etkinliği siler
        /// </summary>
        /// <param name="id">Silinecek etkinliğin ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpDelete("{id}")]
        [Authorize]
        public async Task<IActionResult> DeleteEvent(int id)
        {
            try
            {
                _logger.LogInformation("Etkinlik silme isteği alındı ID: {EventId}", id);
                
                var @event = await _context.Events.FindAsync(id);
                
                if (@event == null)
                {
                    _logger.LogWarning("Etkinlik silme başarısız: Etkinlik bulunamadı ID: {EventId}", id);
                    return NotFound(new { message = $"ID: {id} olan etkinlik bulunamadı." });
                }

                // Kullanıcı kimliğini al
                var userIdStr = User.FindFirst("UserId")?.Value;
                if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
                {
                    _logger.LogWarning("Etkinlik silme başarısız: Kullanıcı kimliği bulunamadı");
                    return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
                }

                // Etkinlik sahibi ya da kuruluş yöneticisi kontrolü
                if (!await CanManageEventAsync(@event, userId))
                {
                    _logger.LogWarning("Etkinlik silme başarısız: Yetkisiz erişim, UserId: {UserId}, EventId: {EventId}", userId, id);
                    return Forbid();
                }

                // Silinirse katılımcıların bu etkinlikten kazandığı puanlar da silinirdi
                if (@event.IsCompleted)
                {
                    return BadRequest(new { message = "Tamamlanmış bir etkinlik silinemez, katılımcıların puanları da silinirdi." });
                }

                _context.Events.Remove(@event);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Etkinlik başarıyla silindi ID: {EventId}", id);
                return NoContent();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlik silinirken hata oluştu ID: {EventId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinlik silinirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Etkinliği tamamlandı olarak işaretler ve katılımcılara puan verir
        /// </summary>
        /// <param name="id">Tamamlanacak etkinliğin ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpPatch("{id}/complete")]
        [Authorize]
        public async Task<IActionResult> CompleteEvent(int id)
        {
            try
            {
                _logger.LogInformation("Etkinlik tamamlama isteği alındı ID: {EventId}", id);
                
                var callerId = GetCallerId();
                var @event = await _context.Events.AsNoTracking().FirstOrDefaultAsync(e => e.EventId == id);
                if (@event == null)
                {
                    return NotFound(new { message = "Etkinlik bulunamadı." });
                }

                // Etkinliği yalnızca düzenleyen kişi ya da kuruluş yöneticisi tamamlayabilir
                if (callerId == null || !await CanManageEventAsync(@event, callerId.Value))
                {
                    _logger.LogWarning("Etkinlik tamamlama başarısız: Yetkisiz erişim, UserId: {UserId}, EventId: {EventId}", callerId, id);
                    return Forbid();
                }

                if (!HasStarted(@event))
                {
                    return BadRequest(new { message = "Etkinlik henüz başlamadığı için tamamlanamaz." });
                }

                // Etkinliği tamamla
                var completeResult = await _eventService.CompleteEventAsync(id);
                if (!completeResult)
                {
                    return NotFound(new { message = "Etkinlik bulunamadı." });
                }

                // Tek kişilik etkinlik açıp tamamlayarak puan toplanmasını önler
                var participantCount = await _context.EventParticipants.CountAsync(p => p.EventId == id);
                if (participantCount < MinParticipantsForPoints)
                {
                    return Ok(new { message = $"Etkinlik tamamlandı. Puan verilmesi için en az {MinParticipantsForPoints} katılımcı gerektiğinden puan dağıtılmadı." });
                }

                // Katılımcılara puan ver
                var pointsResult = await _eventService.AssignPointsToParticipants(id);
                if (!pointsResult)
                {
                    return BadRequest(new { message = "Puanlar dağıtılırken bir hata oluştu." });
                }

                return Ok(new { message = "Etkinlik tamamlandı ve katılımcılara puanlar verildi." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlik tamamlanırken hata oluştu ID: {EventId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinlik tamamlanırken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Bir kullanıcıyı etkinliğe katılımcı olarak ekler
        /// </summary>
        /// <param name="id">Etkinlik ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpPost("{id}/join")]
        [Authorize]
        public async Task<IActionResult> JoinEvent(int id)
        {
            try
            {
                _logger.LogInformation("Etkinliğe katılma isteği alındı ID: {EventId}", id);
                
                // Kullanıcı kimliğini al
                var userIdStr = User.FindFirst("UserId")?.Value;
                
                if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
                {
                    _logger.LogWarning("Etkinliğe katılma başarısız: Kullanıcı kimliği bulunamadı");
                    return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
                }

                var @event = await _context.Events
                    .Include(e => e.Participants)
                    .FirstOrDefaultAsync(e => e.EventId == id);
                
                if (@event == null)
                {
                    _logger.LogWarning("Etkinliğe katılma başarısız: Etkinlik bulunamadı ID: {EventId}", id);
                    return NotFound(new { message = $"ID: {id} olan etkinlik bulunamadı." });
                }

                if (@event.IsCompleted)
                {
                    _logger.LogWarning("Etkinliğe katılma başarısız: Etkinlik tamamlanmış ID: {EventId}", id);
                    return BadRequest(new { message = "Tamamlanmış bir etkinliğe katılamazsınız." });
                }

                // Etkinliğe gelmeyenlerin sonradan katılıp puan almasını önler
                if (HasStarted(@event))
                {
                    return BadRequest(new { message = "Etkinliğin başlama saati geçtiği için katılım kapandı." });
                }

                // Participants null ise initialize et
                @event.Participants = @event.Participants ?? new List<EventParticipants>();

                // Kullanıcı zaten katılımcı mı kontrol et
                if (@event.Participants.Any(p => p.UserId == userId))
                {
                    _logger.LogWarning("Etkinliğe katılma başarısız: Kullanıcı zaten katılımcı ID: {EventId}, UserId: {UserId}", id, userId);
                    return BadRequest(new { message = "Bu etkinliğe zaten katıldınız." });
                }

                // Kullanıcı nesnesini al
                var user = await _context.Users.FindAsync(userId);
                
                if (user == null)
                {
                    _logger.LogWarning("Etkinliğe katılma başarısız: Kullanıcı bulunamadı UserId: {UserId}", userId);
                    return NotFound(new { message = "Kullanıcı bulunamadı." });
                }

                // Kullanıcıyı etkinliğe ekle
                var participant = new EventParticipants
                {
                    EventId = id,
                    UserId = userId,
                    JoinedAt = DateTime.Now
                };
                
                @event.Participants.Add(participant);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Kullanıcı etkinliğe başarıyla katıldı ID: {EventId}, UserId: {UserId}", id, userId);
                return Ok(new { message = "Etkinliğe başarıyla katıldınız." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinliğe katılırken hata oluştu ID: {EventId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinliğe katılırken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Bir kullanıcıyı etkinlik katılımcılarından çıkarır
        /// </summary>
        /// <param name="id">Etkinlik ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpPost("{id}/leave")]
        [Authorize]
        public async Task<IActionResult> LeaveEvent(int id)
        {
            try
            {
                _logger.LogInformation("Etkinlikten ayrılma isteği alındı ID: {EventId}", id);
                
                // Kullanıcı kimliğini al
                var userIdStr = User.FindFirst("UserId")?.Value;
                
                if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
                {
                    _logger.LogWarning("Etkinlikten ayrılma başarısız: Kullanıcı kimliği bulunamadı");
                    return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
                }

                var @event = await _context.Events
                    .Include(e => e.Participants)
                    .FirstOrDefaultAsync(e => e.EventId == id);
                
                if (@event == null)
                {
                    _logger.LogWarning("Etkinlikten ayrılma başarısız: Etkinlik bulunamadı ID: {EventId}", id);
                    return NotFound(new { message = $"ID: {id} olan etkinlik bulunamadı." });
                }

                // Participants null ise initialize et
                if (@event.Participants == null)
                {
                    _logger.LogWarning("Etkinlikten ayrılma başarısız: Katılımcı listesi null ID: {EventId}", id);
                    return BadRequest(new { message = "Bu etkinliğe katılmadınız." });
                }

                // Kullanıcının katılımcı olup olmadığını kontrol et
                var userParticipant = @event.Participants.FirstOrDefault(p => p.UserId == userId);
                
                if (userParticipant == null)
                {
                    _logger.LogWarning("Etkinlikten ayrılma başarısız: Kullanıcı katılımcı değil ID: {EventId}, UserId: {UserId}", id, userId);
                    return BadRequest(new { message = "Bu etkinliğe katılmadınız." });
                }

                if (@event.IsCompleted || HasStarted(@event))
                {
                    return BadRequest(new { message = "Etkinliğin başlama saati geçtiği için ayrılamazsınız." });
                }

                // Kullanıcıyı etkinlikten çıkar
                @event.Participants.Remove(userParticipant);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Kullanıcı etkinlikten başarıyla ayrıldı ID: {EventId}, UserId: {UserId}", id, userId);
                return Ok(new { message = "Etkinlikten başarıyla ayrıldınız." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlikten ayrılırken hata oluştu ID: {EventId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinlikten ayrılırken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Bir etkinliğin katılımcılarını listeler
        /// </summary>
        /// <param name="id">Etkinlik ID'si</param>
        /// <returns>Kullanıcı listesi</returns>
        [HttpGet("{id}/participants")]
        public async Task<IActionResult> GetEventParticipants(int id)
        {
            try
            {
                _logger.LogInformation("Etkinlik katılımcıları istendi ID: {EventId}", id);
                
                var @event = await _context.Events
                    .Include(e => e.Participants)
                        .ThenInclude(p => p.User)
                            .ThenInclude(u => u.ProfileMedia)
                    .FirstOrDefaultAsync(e => e.EventId == id);
                
                if (@event == null)
                {
                    _logger.LogWarning("Etkinlik katılımcıları getirme başarısız: Etkinlik bulunamadı ID: {EventId}", id);
                    return NotFound(new { message = $"ID: {id} olan etkinlik bulunamadı." });
                }

                // Participants null ise boş liste döndür
                var participants = @event.Participants ?? new List<EventParticipants>();
                
                // Bu uç nokta herkese açık: yalnızca görünür profil alanları döner
                // (e-posta ve şifre hash'i gibi alanlar dışarıda kalır).
                var users = participants
                    .Where(p => p.User != null)
                    .Select(p => new
                    {
                        userId = p.User.UserId,
                        name = p.User.Name,
                        surname = p.User.Surname,
                        profileImage = p.User.ProfileMedia?.FilePath,
                        joinDate = p.JoinedAt
                    })
                    .ToList();
                int userCount = users.Count();
                
                _logger.LogInformation("Etkinlik {EventId} için {Count} katılımcı bulundu", id, userCount);
                return Ok(users);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlik katılımcılarını getirirken hata oluştu ID: {EventId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinlik katılımcılarını getirirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Etkinliğe medya ekler
        /// </summary>
        /// <param name="id">Etkinlik ID'si</param>
        /// <param name="file">Medya dosyası</param>
        /// <returns>İşlem sonucu</returns>
        [HttpPost("{id}/media")]
        [Authorize]
        [RequestSizeLimit(UploadStorage.MaxRequestBytes)]
        public async Task<ActionResult<Media>> AddMediaToEvent(int id, IFormFile file, [FromForm] string? phase)
        {
            try
            {
                _logger.LogInformation("Etkinliğe medya ekleme isteği alındı ID: {EventId}", id);
                
                if (file == null || file.Length == 0)
                {
                    _logger.LogWarning("Etkinliğe medya ekleme başarısız: Dosya boş ID: {EventId}", id);
                    return BadRequest(new { message = "Dosya yüklenemedi." });
                }

                var @event = await _context.Events.FindAsync(id);
                
                if (@event == null)
                {
                    _logger.LogWarning("Etkinliğe medya ekleme başarısız: Etkinlik bulunamadı ID: {EventId}", id);
                    return NotFound(new { message = $"ID: {id} olan etkinlik bulunamadı." });
                }

                // Kullanıcı kimliğini al
                var userIdStr = User.FindFirst("UserId")?.Value;
                
                if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
                {
                    _logger.LogWarning("Etkinliğe medya ekleme başarısız: Kullanıcı kimliği bulunamadı");
                    return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
                }

                if (!await CanAddMediaAsync(@event, userId))
                {
                    _logger.LogWarning("Etkinliğe medya ekleme başarısız: Katılımcı değil ID: {EventId}, UserId: {UserId}", id, userId);
                    return Forbid();
                }

                phase = string.IsNullOrWhiteSpace(phase) ? Media.PhaseGeneral : phase.Trim().ToLowerInvariant();
                var phaseError = ValidatePhase(@event, phase);
                if (phaseError != null)
                {
                    return BadRequest(phaseError);
                }

                string publicPath;
                try
                {
                    publicPath = await UploadStorage.SaveImageAsync(file, "events");
                }
                catch (ArgumentException ex)
                {
                    return BadRequest(new { message = ex.Message });
                }

                // Medya verisini oluştur
                var media = new Media
                {
                    FilePath = publicPath,
                    MediaType = phase,
                    UploadedAt = DateTime.Now,
                    EventId = id,
                    UserId = userId
                };

                _context.Media.Add(media);
                await _context.SaveChangesAsync();

                _logger.LogInformation("Medya etkinliğe başarıyla eklendi ID: {EventId}, MediaId: {MediaId}", id, media.MediaId);
                return CreatedAtAction("GetMedia", "Media", new { id = media.MediaId }, media);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinliğe medya eklerken hata oluştu ID: {EventId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinliğe medya eklerken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Bir etkinliğin medyalarını listeler
        /// </summary>
        /// <param name="id">Etkinlik ID'si</param>
        /// <returns>Medya listesi</returns>
        [HttpGet("{id}/media")]
        public async Task<ActionResult<IEnumerable<Media>>> GetEventMedia(int id)
        {
            try
            {
                _logger.LogInformation("Etkinlik medyaları istendi ID: {EventId}", id);
                
                var @event = await _context.Events
                    .Include(e => e.MediaList)
                    .FirstOrDefaultAsync(e => e.EventId == id);
                
                if (@event == null)
                {
                    _logger.LogWarning("Etkinlik medyaları getirme başarısız: Etkinlik bulunamadı ID: {EventId}", id);
                    return NotFound(new { message = $"ID: {id} olan etkinlik bulunamadı." });
                }

                // MediaList null ise boş liste döndür
                var mediaList = @event.MediaList ?? new List<Media>();
                int mediaCount = mediaList.Count();
                
                _logger.LogInformation("Etkinlik {EventId} için {Count} medya bulundu", id, mediaCount);
                return Ok(mediaList);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Etkinlik medyalarını getirirken hata oluştu ID: {EventId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Etkinlik medyalarını getirirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Mevcut bir medya dosyasını etkinliğe ekler
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <param name="mediaId">Medya ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpPost("{eventId}/media/{mediaId}")]
        [Authorize]
        public async Task<IActionResult> AddExistingMediaToEvent(int eventId, int mediaId, [FromQuery] string? phase)
        {
            try
            {
                _logger.LogInformation("Mevcut medya etkinliğe ekleme isteği alındı EventId: {EventId}, MediaId: {MediaId}", eventId, mediaId);
                
                // Etkinlik var mı kontrol et
                var @event = await _context.Events.FindAsync(eventId);
                if (@event == null)
                {
                    _logger.LogWarning("Medya etkinliğe ekleme başarısız: Etkinlik bulunamadı ID: {EventId}", eventId);
                    return NotFound(new { message = $"ID: {eventId} olan etkinlik bulunamadı." });
                }

                // Medya var mı kontrol et
                var media = await _context.Media.FindAsync(mediaId);
                if (media == null)
                {
                    _logger.LogWarning("Medya etkinliğe ekleme başarısız: Medya bulunamadı ID: {MediaId}", mediaId);
                    return NotFound(new { message = $"ID: {mediaId} olan medya bulunamadı." });
                }

                // Kullanıcı kimliğini al
                var userIdStr = User.FindFirst("UserId")?.Value;
                if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out int userId))
                {
                    _logger.LogWarning("Medya etkinliğe ekleme başarısız: Kullanıcı kimliği bulunamadı");
                    return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
                }

                // Yalnızca medyanın sahibi, katıldığı ya da düzenlediği bir etkinliğe bağlayabilir
                if (media.UserId != userId || !await CanAddMediaAsync(@event, userId))
                {
                    _logger.LogWarning("Medya etkinliğe ekleme başarısız: Yetkisiz erişim UserId: {UserId}, MediaUserId: {MediaUserId}", userId, media.UserId);
                    return Forbid();
                }

                // İsteğe bağlı önce/sonra etiketi; verilmezse fotoğrafın türü değişmez
                if (!string.IsNullOrWhiteSpace(phase))
                {
                    phase = phase.Trim().ToLowerInvariant();
                    var phaseError = ValidatePhase(@event, phase);
                    if (phaseError != null)
                    {
                        return BadRequest(phaseError);
                    }
                    media.MediaType = phase;
                }

                // Medyayı etkinliğe bağla
                media.EventId = eventId;
                await _context.SaveChangesAsync();

                _logger.LogInformation("Medya etkinliğe başarıyla eklendi EventId: {EventId}, MediaId: {MediaId}", eventId, mediaId);
                return Ok(new { message = "Medya etkinliğe başarıyla eklendi." });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Medya etkinliğe eklerken hata oluştu EventId: {EventId}, MediaId: {MediaId}", eventId, mediaId);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Medya etkinliğe eklerken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Kullanıcının katıldığı etkinlikleri getirir
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        /// <returns>Kullanıcının katıldığı etkinlikler</returns>
        [HttpGet("users/{userId}/events")]
        [Authorize]
        public async Task<IActionResult> GetUserEvents(int userId)
        {
            try
            {
                _logger.LogInformation("Kullanıcının etkinlikleri istendi. UserId: {UserId}", userId);
                
                var events = await _eventService.GetUserEventsAsync(userId);
                
                if (events == null || !events.Any())
                {
                    _logger.LogInformation("Kullanıcı için etkinlik bulunamadı. UserId: {UserId}", userId);
                    return Ok(new List<Events>()); // Boş liste dön
                }

                _logger.LogInformation("Kullanıcının {Count} etkinliği bulundu. UserId: {UserId}", events.Count(), userId);
                return Ok(events);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Kullanıcının etkinlikleri getirilirken hata oluştu. UserId: {UserId}", userId);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Kullanıcının etkinlikleri getirilirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Kullanıcının toplam puanını getirir
        /// </summary>
        [HttpGet("users/{userId}/points")]
        public async Task<IActionResult> GetUserPoints(int userId)
        {
            try
            {
                var points = await _eventService.GetUserTotalPoints(userId);
                return Ok(new { totalPoints = points });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Kullanıcı puanları getirilirken hata oluştu UserId: {UserId}", userId);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Puanlar getirilirken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }
    }
} 
