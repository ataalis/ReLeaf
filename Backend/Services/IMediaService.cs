using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using reLeaf.Models;
using Microsoft.AspNetCore.Http;

namespace reLeaf.Services
{
    /// <summary>
    /// Medya dosyaları için servis arayüzü
    /// </summary>
    public interface IMediaService
    {
        /// <summary>
        /// Belirtilen ID'ye sahip medya dosyasını ilişkili verilerle birlikte getirir
        /// </summary>
        /// <param name="mediaId">Medya ID'si</param>
        Task<Media?> GetMediaByIdAsync(int mediaId);

        /// <summary>
        /// Bir kullanıcının yüklediği tüm medya dosyalarını getirir
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        Task<IEnumerable<Media>> GetUserMediaAsync(int userId);

        /// <summary>
        /// Yeni bir medya dosyası kaydı oluşturur
        /// </summary>
        /// <param name="media">Oluşturulacak medya verisi</param>
        Task<Media> CreateMediaAsync(Media media);

        /// <summary>
        /// Medya dosyasını veritabanından siler
        /// </summary>
        /// <param name="mediaId">Silinecek medya dosyasının ID'si</param>
        Task<bool> DeleteMediaAsync(int mediaId);

        /// <summary>
        /// Bir medya dosyasını bir etkinliğe bağlar
        /// </summary>
        /// <param name="mediaId">Medya ID'si</param>
        /// <param name="eventId">Etkinlik ID'si</param>
        Task<bool> AssignMediaToEventAsync(int mediaId, int eventId);

        /// <summary>
        /// Medya dosyasının etkinlik bağlantısını kaldırır
        /// </summary>
        /// <param name="mediaId">Bağlantısı kaldırılacak medya ID'si</param>
        Task<bool> RemoveMediaFromEventAsync(int mediaId);

        /// <summary>
        /// Varsayılan kullanıcı profil resmi oluşturur veya getirir.
        /// Eğer varsayılan profil resmi zaten varsa onu döndürür, yoksa yeni bir tane oluşturur.
        /// </summary>
        /// <returns>Varsayılan profil resmi medya nesnesi</returns>
        Task<Media> GetOrCreateDefaultProfileImageAsync();

        Task<string> UploadBadgeImageAsync(IFormFile file);
    }
} 