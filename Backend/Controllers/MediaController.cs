using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using reLeaf.Models;
using reLeaf.Services;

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

        /// <summary>
        /// MediaController sınıfı constructor'ı
        /// </summary>
        /// <param name="mediaService">Medya servis bağımlılığı</param>
        public MediaController(IMediaService mediaService)
        {
            _mediaService = mediaService;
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
                return StatusCode(StatusCodes.Status500InternalServerError, ex.Message);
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
                return StatusCode(StatusCodes.Status500InternalServerError, ex.Message);
            }
        }

        /// <summary>
        /// Yeni medya dosyası kaydı oluşturur
        /// </summary>
        /// <param name="media">Medya dosyası verileri</param>
        /// <returns>Oluşturulan medya kaydı</returns>
        [HttpPost]
        public async Task<ActionResult<Media>> CreateMedia(Media media)
        {
            try
            {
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
                return StatusCode(StatusCodes.Status500InternalServerError, ex.Message);
            }
        }

        /// <summary>
        /// Medya dosyasını siler
        /// </summary>
        /// <param name="id">Silinecek medya dosyasının ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpDelete("{id}")]
        public async Task<IActionResult> DeleteMedia(int id)
        {
            try
            {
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
                return StatusCode(StatusCodes.Status500InternalServerError, ex.Message);
            }
        }

        /// <summary>
        /// Bir medya dosyasını etkinliğe bağlar
        /// </summary>
        /// <param name="mediaId">Medya ID'si</param>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpPut("{mediaId}/event/{eventId}")]
        public async Task<IActionResult> AssignMediaToEvent(int mediaId, int eventId)
        {
            try
            {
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
                return StatusCode(StatusCodes.Status500InternalServerError, ex.Message);
            }
        }

        /// <summary>
        /// Medya dosyasının etkinlik bağlantısını kaldırır
        /// </summary>
        /// <param name="mediaId">Bağlantısı kaldırılacak medya ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpPut("{mediaId}/remove-from-event")]
        public async Task<IActionResult> RemoveMediaFromEvent(int mediaId)
        {
            try
            {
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
                return StatusCode(StatusCodes.Status500InternalServerError, ex.Message);
            }
        }
    }
} 