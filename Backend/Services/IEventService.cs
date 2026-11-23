using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using reLeaf.Models;

namespace reLeaf.Services
{
    /// <summary>
    /// Etkinlik işlemleri için servis arayüzü
    /// </summary>
    public interface IEventService
    {
        /// <summary>
        /// Tüm etkinlikleri medya ve katılımcılarla birlikte getirir
        /// </summary>
        Task<IEnumerable<Events>> GetAllEventsAsync();

        /// <summary>
        /// Belirtilen ID'ye sahip etkinliği medya ve katılımcılarla birlikte getirir
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        Task<Events?> GetEventByIdAsync(int eventId);

        /// <summary>
        /// Gelecek (tamamlanmamış) etkinlikleri tarih sırasına göre getirir
        /// </summary>
        Task<IEnumerable<Events>> GetUpcomingEventsAsync();

        /// <summary>
        /// Tamamlanmış etkinlikleri tarihlerine göre ters sırada getirir
        /// </summary>
        Task<IEnumerable<Events>> GetCompletedEventsAsync();

        /// <summary>
        /// Yeni bir etkinlik oluşturur
        /// </summary>
        /// <param name="eventItem">Oluşturulacak etkinlik verisi</param>
        Task<Events> CreateEventAsync(Events eventItem);

        /// <summary>
        /// Mevcut etkinlik bilgilerini günceller
        /// </summary>
        /// <param name="eventItem">Güncellenecek etkinlik verisi</param>
        Task<Events> UpdateEventAsync(Events eventItem);

        /// <summary>
        /// Etkinliği veritabanından siler
        /// </summary>
        /// <param name="eventId">Silinecek etkinliğin ID'si</param>
        Task<bool> DeleteEventAsync(int eventId);

        /// <summary>
        /// Etkinliği tamamlandı olarak işaretler
        /// </summary>
        /// <param name="eventId">Tamamlanacak etkinliğin ID'si</param>
        Task<bool> CompleteEventAsync(int eventId);

        /// <summary>
        /// Bir kullanıcıyı etkinliğe katılımcı olarak ekler
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <param name="userId">Kullanıcı ID'si</param>
        Task<bool> JoinEventAsync(int eventId, int userId);

        /// <summary>
        /// Bir kullanıcıyı etkinlik katılımcılarından çıkarır
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <param name="userId">Kullanıcı ID'si</param>
        Task<bool> LeaveEventAsync(int eventId, int userId);

        /// <summary>
        /// Etkinliğe katılan tüm kullanıcıları getirir
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        Task<IEnumerable<User>> GetEventParticipantsAsync(int eventId);

        /// <summary>
        /// Bir medya dosyasını etkinliğe ekler
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <param name="mediaId">Medya ID'si</param>
        Task<bool> AddMediaToEventAsync(int eventId, int mediaId);

        /// <summary>
        /// Etkinliğe ait tüm medya dosyalarını getirir
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        Task<IEnumerable<Media>> GetEventMediaAsync(int eventId);

        /// <summary>
        /// Etkinlik tamamlandığında katılımcılara puan atar
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        Task<bool> AssignPointsToParticipants(int eventId);

        /// <summary>
        /// Kullanıcının toplam puanını getirir
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        Task<int> GetUserTotalPoints(int userId);

        /// <summary>
        /// Kullanıcının katıldığı etkinlikleri getirir
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        Task<IEnumerable<Events>> GetUserEventsAsync(int userId);
    }
} 