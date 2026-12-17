using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using reLeaf.Data;
using reLeaf.Models;
using Microsoft.Extensions.Logging;
using Microsoft.AspNetCore.Http;
using System.IO;

namespace reLeaf.Services
{
    /// <summary>
    /// Medya dosyaları için servis uygulaması
    /// </summary>
    public class MediaService : IMediaService
    {
        private readonly ApplicationDbContext _context;
        private readonly ILogger<MediaService> _logger;

        /// <summary>
        /// MediaService sınıfı constructor'ı
        /// </summary>
        /// <param name="context">Veritabanı context'i</param>
        /// <param name="logger">Logger servisi</param>
        public MediaService(ApplicationDbContext context, ILogger<MediaService> logger)
        {
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Belirtilen ID'ye sahip medya dosyasını ilişkili verilerle birlikte getirir
        /// </summary>
        /// <param name="mediaId">Medya ID'si</param>
        public async Task<Media?> GetMediaByIdAsync(int mediaId)
        {
            // Medyayı ID'ye göre bul ve ilişkili verileri dahil et
            return await _context.Media
                .Include(m => m.User)
                .Include(m => m.Event)
                .FirstOrDefaultAsync(m => m.MediaId == mediaId);
        }

        /// <summary>
        /// Bir kullanıcının yüklediği tüm medya dosyalarını getirir
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        public async Task<IEnumerable<Media>> GetUserMediaAsync(int userId)
        {
            // Kullanıcının yüklediği tüm medya dosyalarını bul
            return await _context.Media
                .Where(m => m.UserId == userId)
                .Include(m => m.Event)
                .ToListAsync();
        }

        /// <summary>
        /// Yeni bir medya dosyası kaydı oluşturur
        /// </summary>
        /// <param name="media">Oluşturulacak medya verisi</param>
        /// <exception cref="KeyNotFoundException">Kullanıcı veya etkinlik bulunamazsa fırlatılır</exception>
        public async Task<Media> CreateMediaAsync(Media media)
        {
            // Kullanıcının varlığını kontrol et
            var user = await _context.Users.FindAsync(media.UserId);
            if (user == null)
            {
                throw new KeyNotFoundException($"ID: {media.UserId} ile kullanıcı bulunamadı.");
            }

            // Eğer bir etkinliğe bağlanacaksa, etkinliğin varlığını kontrol et
            if (media.EventId.HasValue)
            {
                var eventItem = await _context.Events.FindAsync(media.EventId.Value);
                if (eventItem == null)
                {
                    throw new KeyNotFoundException($"ID: {media.EventId} ile etkinlik bulunamadı.");
                }
            }

            // Yeni medyayı ekle ve kaydet
            _context.Media.Add(media);
            await _context.SaveChangesAsync();
            return media;
        }

        /// <summary>
        /// Medya bir etkinliğin önce/sonra vitrinindeyse vitrinden çıkarır (kaydetmez).
        /// </summary>
        private async Task ClearShowcaseReferencesAsync(int mediaId)
        {
            var events = await _context.Events
                .Where(e => e.ShowcaseBeforeMediaId == mediaId || e.ShowcaseAfterMediaId == mediaId)
                .ToListAsync();
            foreach (var ev in events)
            {
                if (ev.ShowcaseBeforeMediaId == mediaId) ev.ShowcaseBeforeMediaId = null;
                if (ev.ShowcaseAfterMediaId == mediaId) ev.ShowcaseAfterMediaId = null;
            }
        }

        /// <summary>
        /// Medya dosyasını veritabanından siler
        /// </summary>
        /// <param name="mediaId">Silinecek medya dosyasının ID'si</param>
        /// <returns>İşlem başarılıysa true, medya bulunamazsa false</returns>
        public async Task<bool> DeleteMediaAsync(int mediaId)
        {
            // Silinecek medyayı bul
            var media = await _context.Media.FindAsync(mediaId);
            
            if (media == null)
            {
                return false;
            }

            // Kullanıcıların profil resmi olarak kullanılıyorsa ilişkiyi kaldır
            var usersWithThisProfilePic = await _context.Users
                .Where(u => u.ProfileMediaId == mediaId)
                .ToListAsync();
                
            foreach (var user in usersWithThisProfilePic)
            {
                user.ProfileMediaId = null;
            }

            await ClearShowcaseReferencesAsync(mediaId);

            // Medyayı sil ve kaydet
            _context.Media.Remove(media);
            await _context.SaveChangesAsync();

            // Dosyayı diskten de sil; başka bir kayıt aynı dosyayı kullanıyorsa dokunma
            var stillUsed = await _context.Media.AnyAsync(m => m.FilePath == media.FilePath)
                || await _context.Observations.AnyAsync(o => o.FilePath == media.FilePath);
            if (!stillUsed)
            {
                try
                {
                    UploadStorage.Delete(media.FilePath);
                }
                catch (IOException ex)
                {
                    _logger.LogWarning(ex, "Medya dosyası diskten silinemedi: {FilePath}", media.FilePath);
                }
            }
            
            return true;
        }

        /// <summary>
        /// Bir medya dosyasını bir etkinliğe bağlar
        /// </summary>
        /// <param name="mediaId">Medya ID'si</param>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <returns>İşlem başarılıysa true, medya veya etkinlik bulunamazsa false</returns>
        public async Task<bool> AssignMediaToEventAsync(int mediaId, int eventId)
        {
            // Medya ve etkinliğin varlığını kontrol et
            var media = await _context.Media.FindAsync(mediaId);
            var eventItem = await _context.Events.FindAsync(eventId);
            
            if (media == null || eventItem == null)
            {
                return false;
            }

            // Medyayı etkinliğe bağla ve kaydet
            media.EventId = eventId;
            await _context.SaveChangesAsync();
            
            return true;
        }

        /// <summary>
        /// Medya dosyasının etkinlik bağlantısını kaldırır
        /// </summary>
        /// <param name="mediaId">Bağlantısı kaldırılacak medya ID'si</param>
        /// <returns>İşlem başarılıysa true, medya bulunamazsa false</returns>
        public async Task<bool> RemoveMediaFromEventAsync(int mediaId)
        {
            // Bağlantısı kaldırılacak medyayı bul
            var media = await _context.Media.FindAsync(mediaId);
            
            if (media == null)
            {
                return false;
            }

            await ClearShowcaseReferencesAsync(mediaId);

            // Etkinlik bağlantısını kaldır ve kaydet
            media.EventId = null;
            if (Media.IsValidPhase(media.MediaType)) media.MediaType = Media.PhaseGeneral;
            await _context.SaveChangesAsync();
            
            return true;
        }

        /// <summary>
        /// Varsayılan kullanıcı profil resmi oluşturur veya getirir
        /// </summary>
        /// <returns>Varsayılan profil resmi</returns>
        public async Task<Media> GetOrCreateDefaultProfileImageAsync()
        {
            try 
            {
                _logger.LogInformation("Varsayılan profil resmi getiriliyor");
                
                // Önce varsayılan profil resminin var olup olmadığını kontrol et
                var defaultImage = await _context.Media
                    .FirstOrDefaultAsync(m => m.MediaType == "profile" && m.FilePath == "/images/default-profile.png");

                if (defaultImage != null)
                {
                    _logger.LogInformation("Mevcut varsayılan profil resmi bulundu: {MediaId}", defaultImage.MediaId);
                    return defaultImage;
                }

                _logger.LogInformation("Varsayılan profil resmi bulunamadı, yenisi oluşturuluyor");

                // Varsayılan resim yoksa oluştur
                var media = new Media
                {
                    FilePath = "/images/default-profile.png",
                    MediaType = "profile",
                    UploadedAt = DateTime.Now
                };

                _context.Media.Add(media);
                await _context.SaveChangesAsync();
                
                _logger.LogInformation("Yeni varsayılan profil resmi oluşturuldu: {MediaId}", media.MediaId);
                return media;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Varsayılan profil resmi oluşturulurken hata oluştu");
                throw; // Hatayı yukarı fırlat
            }
        }

        public async Task<string> UploadBadgeImageAsync(IFormFile file)
        {
            return await UploadStorage.SaveImageAsync(file, "badges");
        }
    }
} 