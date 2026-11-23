using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using reLeaf.Data;
using reLeaf.Models;
using Microsoft.Extensions.Logging;

namespace reLeaf.Services
{
    /// <summary>
    /// Etkinlik işlemleri için servis uygulaması
    /// </summary>
    public class EventService : IEventService
    {
        private readonly ApplicationDbContext _context;
        private const int DEFAULT_EVENT_POINTS = 100; // Sabit puan değeri
        private readonly ILogger<EventService> _logger;

        /// <summary>
        /// EventService sınıfı constructor'ı
        /// </summary>
        /// <param name="context">Veritabanı context'i</param>
        /// <param name="logger">Logger instance</param>
        public EventService(ApplicationDbContext context, ILogger<EventService> logger)
        {
            _context = context;
            _logger = logger;
        }

        /// <summary>
        /// Tüm etkinlikleri medya ve katılımcılarla birlikte getirir
        /// </summary>
        public async Task<IEnumerable<Events>> GetAllEventsAsync()
        {
            // Etkinlikleri medya ve katılımcılarla birlikte getir
            return await _context.Events
                .Include(e => e.MediaList)
                .Include(e => e.Participants)
                .ToListAsync();
        }

        /// <summary>
        /// Belirtilen ID'ye sahip etkinliği medya ve katılımcılarla birlikte getirir
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        public async Task<Events?> GetEventByIdAsync(int eventId)
        {
            // Etkinliği ID'ye göre bul, medya ve katılımcılarla birlikte getir
            return await _context.Events
                .Include(e => e.MediaList)
                .Include(e => e.Participants)
                .FirstOrDefaultAsync(e => e.EventId == eventId);
        }

        /// <summary>
        /// Gelecek (tamamlanmamış) etkinlikleri tarih sırasına göre getirir
        /// </summary>
        public async Task<IEnumerable<Events>> GetUpcomingEventsAsync()
        {
            var currentDate = DateTime.Now;
            
            // Bugünden sonraki ve tamamlanmamış etkinlikleri tarih sırasına göre getir
            return await _context.Events
                .Where(e => e.EventDate > currentDate && !e.IsCompleted)
                .Include(e => e.MediaList)
                .Include(e => e.Participants)
                .OrderBy(e => e.EventDate)
                .ToListAsync();
        }

        /// <summary>
        /// Tamamlanmış etkinlikleri tarihlerine göre ters sırada getirir
        /// </summary>
        public async Task<IEnumerable<Events>> GetCompletedEventsAsync()
        {
            // Tamamlanmış etkinlikleri en yeniden en eskiye doğru sırala
            return await _context.Events
                .Where(e => e.IsCompleted)
                .Include(e => e.MediaList)
                .Include(e => e.Participants)
                .OrderByDescending(e => e.EventDate)
                .ToListAsync();
        }

        /// <summary>
        /// Yeni bir etkinlik oluşturur
        /// </summary>
        /// <param name="eventItem">Oluşturulacak etkinlik verisi</param>
        public async Task<Events> CreateEventAsync(Events eventItem)
        {
            // Yeni etkinliği ekle ve kaydet
            _context.Events.Add(eventItem);
            await _context.SaveChangesAsync();
            return eventItem;
        }

        /// <summary>
        /// Mevcut etkinlik bilgilerini günceller
        /// </summary>
        /// <param name="eventItem">Güncellenecek etkinlik verisi</param>
        /// <exception cref="KeyNotFoundException">Etkinlik bulunamazsa fırlatılır</exception>
        public async Task<Events> UpdateEventAsync(Events eventItem)
        {
            // Güncellenecek etkinliği bul
            var existingEvent = await _context.Events.FindAsync(eventItem.EventId);
            
            if (existingEvent == null)
            {
                throw new KeyNotFoundException($"ID: {eventItem.EventId} ile etkinlik bulunamadı.");
            }

            // Değerleri güncelle ve kaydet
            _context.Entry(existingEvent).CurrentValues.SetValues(eventItem);
            await _context.SaveChangesAsync();
            
            return existingEvent;
        }

        /// <summary>
        /// Etkinliği veritabanından siler
        /// </summary>
        /// <param name="eventId">Silinecek etkinliğin ID'si</param>
        /// <returns>İşlem başarılıysa true, etkinlik bulunamazsa false</returns>
        public async Task<bool> DeleteEventAsync(int eventId)
        {
            // Silinecek etkinliği bul
            var eventItem = await _context.Events.FindAsync(eventId);
            
            if (eventItem == null)
            {
                return false;
            }

            // Etkinliği sil ve değişiklikleri kaydet
            _context.Events.Remove(eventItem);
            await _context.SaveChangesAsync();
            
            return true;
        }

        /// <summary>
        /// Etkinliği tamamlandı olarak işaretler
        /// </summary>
        /// <param name="eventId">Tamamlanacak etkinliğin ID'si</param>
        /// <returns>İşlem başarılıysa true, etkinlik bulunamazsa false</returns>
        public async Task<bool> CompleteEventAsync(int eventId)
        {
            // Tamamlanacak etkinliği bul
            var eventItem = await _context.Events.FindAsync(eventId);
            
            if (eventItem == null)
            {
                return false;
            }

            // Etkinliği tamamlandı olarak işaretle ve kaydet
            eventItem.IsCompleted = true;
            await _context.SaveChangesAsync();
            
            return true;
        }

        /// <summary>
        /// Bir kullanıcıyı etkinliğe katılımcı olarak ekler
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <param name="userId">Kullanıcı ID'si</param>
        /// <returns>İşlem başarılıysa true, etkinlik veya kullanıcı bulunamazsa false</returns>
        public async Task<bool> JoinEventAsync(int eventId, int userId)
        {
            // Etkinlik ve kullanıcı varlığını kontrol et
            var eventItem = await _context.Events.FindAsync(eventId);
            var user = await _context.Users.FindAsync(userId);
            
            if (eventItem == null || user == null)
            {
                return false;
            }
            
            // Kullanıcı zaten katılmış mı kontrol et
            var existingParticipant = await _context.EventParticipants
                .FirstOrDefaultAsync(ep => ep.EventId == eventId && ep.UserId == userId);
                
            if (existingParticipant != null)
            {
                return true; // Zaten katılmış
            }
            
            // Yeni katılımcı oluştur ve kaydet
            var participant = new EventParticipants
            {
                EventId = eventId,
                UserId = userId
            };
            
            _context.EventParticipants.Add(participant);
            await _context.SaveChangesAsync();
            
            return true;
        }

        /// <summary>
        /// Bir kullanıcıyı etkinlik katılımcılarından çıkarır
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <param name="userId">Kullanıcı ID'si</param>
        /// <returns>İşlem başarılıysa true, katılımcı bulunamazsa false</returns>
        public async Task<bool> LeaveEventAsync(int eventId, int userId)
        {
            // Etkinlik katılımcısını bul
            var participant = await _context.EventParticipants
                .FirstOrDefaultAsync(ep => ep.EventId == eventId && ep.UserId == userId);
                
            if (participant == null)
            {
                return false;
            }
            
            // Katılımcıyı sil ve kaydet
            _context.EventParticipants.Remove(participant);
            await _context.SaveChangesAsync();
            
            return true;
        }

        /// <summary>
        /// Etkinliğe katılan tüm kullanıcıları getirir
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        public async Task<IEnumerable<User>> GetEventParticipantsAsync(int eventId)
        {
            // Etkinliğin katılımcılarını kullanıcı bilgileriyle birlikte getir
            return await _context.EventParticipants
                .Where(ep => ep.EventId == eventId)
                .Select(ep => ep.User)
                .Include(u => u.ProfileMedia)
                .ToListAsync();
        }

        /// <summary>
        /// Bir medya dosyasını etkinliğe ekler
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <param name="mediaId">Medya ID'si</param>
        /// <returns>İşlem başarılıysa true, etkinlik veya medya bulunamazsa false</returns>
        public async Task<bool> AddMediaToEventAsync(int eventId, int mediaId)
        {
            // Etkinlik ve medyanın varlığını kontrol et
            var eventItem = await _context.Events.FindAsync(eventId);
            var media = await _context.Media.FindAsync(mediaId);
            
            if (eventItem == null || media == null)
            {
                return false;
            }
            
            // Medyayı etkinliğe bağla ve kaydet
            media.EventId = eventId;
            await _context.SaveChangesAsync();
            
            return true;
        }

        /// <summary>
        /// Etkinliğe ait tüm medya dosyalarını getirir
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        public async Task<IEnumerable<Media>> GetEventMediaAsync(int eventId)
        {
            // Etkinliğe ait medya dosyalarını getir
            return await _context.Media
                .Where(m => m.EventId == eventId)
                .ToListAsync();
        }

        /// <summary>
        /// Etkinlik tamamlandığında katılımcılara puan atar
        /// </summary>
        /// <param name="eventId">Etkinlik ID'si</param>
        /// <returns>İşlem başarılıysa true, etkinlik bulunamazsa veya tamamlanmamışsa false</returns>
        public async Task<bool> AssignPointsToParticipants(int eventId)
        {
            try
            {
                // Etkinliği kontrol et
                var @event = await _context.Events
                    .Include(e => e.Participants)
                    .FirstOrDefaultAsync(e => e.EventId == eventId);

                if (@event == null)
                {
                    _logger.LogWarning("Puan atanacak etkinlik bulunamadı. EventId: {EventId}", eventId);
                    return false;
                }

                if (!@event.IsCompleted)
                {
                    _logger.LogWarning("Tamamlanmamış etkinliğe puan atanamaz. EventId: {EventId}", eventId);
                    return false;
                }

                // Etkinliğin katılımcılarını al
                var participants = await _context.EventParticipants
                    .Where(ep => ep.EventId == eventId)
                    .ToListAsync();

                if (!participants.Any())
                {
                    _logger.LogWarning("Etkinlikte puan atanacak katılımcı bulunamadı. EventId: {EventId}", eventId);
                    return false;
                }

                // Her katılımcıya puan ata
                foreach (var participant in participants)
                {
                    // Kullanıcının bu etkinlikten daha önce puan alıp almadığını kontrol et
                    var existingPoints = await _context.EventPoints
                        .AnyAsync(ep => ep.EventId == eventId && ep.UserId == participant.UserId);

                    if (!existingPoints)
                    {
                        var eventPoints = new EventPoints
                        {
                            EventId = eventId,
                            UserId = participant.UserId,
                            PointsEarned = DEFAULT_EVENT_POINTS,
                            EarnedAt = DateTime.UtcNow
                        };

                        _context.EventPoints.Add(eventPoints);
                        _logger.LogInformation("Kullanıcıya puan atandı. UserId: {UserId}, EventId: {EventId}, Points: {Points}",
                            participant.UserId, eventId, DEFAULT_EVENT_POINTS);
                    }
                }

                await _context.SaveChangesAsync();
                return true;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Katılımcılara puan atanırken hata oluştu. EventId: {EventId}", eventId);
                return false;
            }
        }

        /// <summary>
        /// Kullanıcının toplam puanını getirir
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        /// <returns>Kullanıcının toplam puanı</returns>
        public async Task<int> GetUserTotalPoints(int userId)
        {
            return await _context.EventPoints
                .Where(ep => ep.UserId == userId)
                .SumAsync(ep => ep.PointsEarned);
        }

        /// <summary>
        /// Kullanıcının katıldığı etkinlikleri getirir
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        public async Task<IEnumerable<Events>> GetUserEventsAsync(int userId)
        {
            try
            {
                // Kullanıcının katıldığı etkinlikleri, medya ve diğer katılımcılarla birlikte getir
                var events = await _context.EventParticipants
                    .Where(ep => ep.UserId == userId)
                    .Include(ep => ep.Event)
                        .ThenInclude(e => e.MediaList)
                    .Include(ep => ep.Event)
                        .ThenInclude(e => e.Participants)
                            .ThenInclude(p => p.User)
                    .Select(ep => ep.Event)
                    .OrderByDescending(e => e.EventDate)
                    .ToListAsync();

                return events;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Kullanıcının etkinlikleri getirilirken hata oluştu. UserId: {UserId}", userId);
                throw;
            }
        }
    }
} 