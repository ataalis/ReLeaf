using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using reLeaf.Models;
using reLeaf.Services;
using Microsoft.AspNetCore.Authorization;

namespace reLeaf.Controllers
{
    /// <summary>
    /// Medya dosyaları için API controller
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class MediaController : ControllerBase
    {
        private readonly IMediaService _mediaService;
        private readonly ApplicationDbContext _context;
        private readonly ILogger<MediaController> _logger;

        /// <summary>
        /// MediaController sınıfı constructor'ı
        /// </summary>
        /// <param name="mediaService">Medya servis bağımlılığı</param>
        /// <param name="context">Veritabanı context'i (yetki kontrolleri için)</param>
        public MediaController(IMediaService mediaService, ApplicationDbContext context, ILogger<MediaController> logger)
        {
            _mediaService = mediaService;
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Token'daki kullanıcı kimliğini döndürür; yoksa null
        /// </summary>
        private int? GetCallerId()
        {
            var claim = User.FindFirst("UserId")?.Value;
            return int.TryParse(claim, out var id) ? id : null;
        }

        /// <summary>
        /// ID'ye göre medya dosyası getirir
        /// </summary>
        /// <param name="id">Medya ID'si</param>
        /// <returns>Medya dosyası detayları</returns>
        [HttpGet("{id}")]
        public async Task<ActionResult<Media>> GetMedia(int id)
        {
            try
            {
                // ID'ye göre medya dosyasını bul
                var media = await _mediaService.GetMediaByIdAsync(id);
                
                if (media == null)
                {
                    // Medya dosyası bulunamazsa 404 hatası döndür
                    return NotFound($"ID: {id} ile medya bulunamadı.");
                }
                
                return Ok(media);
            }
            catch (Exception ex)
            {
                // Hata durumunda 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Bir kullanıcının tüm medya dosyalarını listeler
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        /// <returns>Medya dosyaları listesi</returns>
        [HttpGet("user/{userId}")]
        public async Task<ActionResult<IEnumerable<Media>>> GetUserMedia(int userId)
        {
            try
            {
                // Kullanıcının medya dosyalarını getir
                var mediaList = await _mediaService.GetUserMediaAsync(userId);
                return Ok(mediaList);
            }
            catch (Exception ex)
            {
                // Hata durumunda 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Yeni medya dosyası kaydı oluşturur
        /// </summary>
        /// <param name="media">Medya dosyası verileri</param>
        /// <returns>Oluşturulan medya kaydı</returns>
        [HttpPost]
        [Authorize]
        public async Task<ActionResult<Media>> CreateMedia(Media media)
        {
            try
            {
                var callerId = GetCallerId();
                if (callerId == null)
                {
                    return Unauthorized();
                }

                // Kayıt her zaman isteği yapan kullanıcı adına oluşturulur
                media.UserId = callerId.Value;
                media.MediaId = 0;

                // Dosya yolu yalnızca sunucunun yükleme klasörünü gösterebilir
                if (string.IsNullOrWhiteSpace(media.FilePath)
                    || !media.FilePath.StartsWith("/uploads/", StringComparison.Ordinal)
                    || media.FilePath.Contains("..", StringComparison.Ordinal)
                    || media.FilePath.Contains('\\'))
                {
                    return BadRequest("Geçersiz dosya yolu.");
                }

                // Başkasına ait bir dosya sahiplenilemez
                if (await _context.Media.AnyAsync(m => m.FilePath == media.FilePath && m.UserId != callerId.Value)
                    || await _context.Observations.AnyAsync(o => o.FilePath == media.FilePath && o.UserId != callerId.Value))
                {
                    return Forbid();
                }

                // Etkinliğe bağlanacaksa kullanıcı o etkinliğin katılımcısı olmalı
                if (media.EventId.HasValue && !await CanAttachToEventAsync(callerId.Value, media.EventId.Value))
                {
                    return Forbid();
                }

                // Yeni medya kaydı oluştur
                var newMedia = await _mediaService.CreateMediaAsync(media);
                // 201 Created yanıtı ve medyayı görüntüleme URL'i ile döndür
                return CreatedAtAction(nameof(GetMedia), new { id = newMedia.MediaId }, newMedia);
            }
            catch (KeyNotFoundException ex)
            {
                // Kullanıcı veya etkinlik bulunamazsa 404 hatası döndür
                return NotFound(ex.Message);
            }
            catch (Exception ex)
            {
                // Hata durumunda 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Medya dosyasını siler
        /// </summary>
        /// <param name="id">Silinecek medya dosyasının ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpDelete("{id}")]
        [Authorize]
        public async Task<IActionResult> DeleteMedia(int id)
        {
            try
            {
                // Yalnızca medyanın sahibi silebilir
                var ownership = await CheckOwnershipAsync(id);
                if (ownership != null)
                {
                    return ownership;
                }

                // Medyayı sil
                var result = await _mediaService.DeleteMediaAsync(id);
                
                if (!result)
                {
                    // Medya bulunamazsa 404 hatası döndür
                    return NotFound($"ID: {id} ile medya bulunamadı.");
                }
                
                // Başarılı silme için 204 No Content döndür
                return NoContent();
            }
            catch (Exception ex)
            {
                // Hata durumunda 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Bir medya dosyasını etkinliğe bağlar
        /// </summary>
        /// <param name="mediaId">Medya ID'si</param>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpPut("{mediaId}/event/{eventId}")]
        [Authorize]
        public async Task<IActionResult> AssignMediaToEvent(int mediaId, int eventId)
        {
            try
            {
                // Yalnızca medyanın sahibi, katıldığı ya da düzenlediği bir etkinliğe bağlayabilir
                var ownership = await CheckOwnershipAsync(mediaId);
                if (ownership != null)
                {
                    return ownership;
                }
                if (!await CanAttachToEventAsync(GetCallerId()!.Value, eventId))
                {
                    return Forbid();
                }

                // Medyayı etkinliğe bağla
                var result = await _mediaService.AssignMediaToEventAsync(mediaId, eventId);
                
                if (!result)
                {
                    // Medya veya etkinlik bulunamazsa 404 hatası döndür
                    return NotFound("Medya veya etkinlik bulunamadı.");
                }
                
                // Başarılı bağlama için 200 OK döndür
                return Ok();
            }
            catch (Exception ex)
            {
                // Hata durumunda 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Medya dosyasının etkinlik bağlantısını kaldırır
        /// </summary>
        /// <param name="mediaId">Bağlantısı kaldırılacak medya ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpPut("{mediaId}/remove-from-event")]
        [Authorize]
        public async Task<IActionResult> RemoveMediaFromEvent(int mediaId)
        {
            try
            {
                var callerId = GetCallerId();
                if (callerId == null)
                {
                    return Unauthorized();
                }

                var media = await _context.Media.AsNoTracking().FirstOrDefaultAsync(m => m.MediaId == mediaId);
                if (media == null)
                {
                    return NotFound($"ID: {mediaId} ile medya bulunamadı.");
                }

                // Medyanın sahibi ya da bağlı olduğu etkinliğin düzenleyicisi kaldırabilir
                var isEventOwner = media.EventId.HasValue && await _context.Events
                    .AnyAsync(e => e.EventId == media.EventId.Value && e.CreatedBy == callerId.Value);
                if (media.UserId != callerId.Value && !isEventOwner)
                {
                    return Forbid();
                }

                // Medyanın etkinlik bağlantısını kaldır
                var result = await _mediaService.RemoveMediaFromEventAsync(mediaId);
                
                if (!result)
                {
                    // Medya bulunamazsa 404 hatası döndür
                    return NotFound($"ID: {mediaId} ile medya bulunamadı.");
                }
                
                // Başarılı işlem için 200 OK döndür
                return Ok();
            }
            catch (Exception ex)
            {
                // Hata durumunda 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// İsteği yapan kullanıcının medyanın sahibi olduğunu doğrular.
        /// Sorun yoksa null, varsa döndürülecek hata yanıtını verir.
        /// </summary>
        private async Task<IActionResult?> CheckOwnershipAsync(int mediaId)
        {
            var callerId = GetCallerId();
            if (callerId == null)
            {
                return Unauthorized();
            }

            var ownerId = await _context.Media
                .Where(m => m.MediaId == mediaId)
                .Select(m => (int?)m.UserId)
                .FirstOrDefaultAsync();

            if (ownerId == null)
            {
                return NotFound($"ID: {mediaId} ile medya bulunamadı.");
            }

            return ownerId == callerId ? null : Forbid();
        }

        /// <summary>
        /// Kullanıcı etkinliğin düzenleyicisi ya da katılımcısıysa true döner
        /// </summary>
        private async Task<bool> CanAttachToEventAsync(int userId, int eventId)
        {
            return await _context.Events.AnyAsync(e => e.EventId == eventId && e.CreatedBy == userId)
                || await _context.EventParticipants.AnyAsync(p => p.EventId == eventId && p.UserId == userId);
        }
    }
}