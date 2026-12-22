using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using reLeaf.Data;
using reLeaf.Models;
using Microsoft.Extensions.Logging;
using System.Linq;
using System.IO;

namespace reLeaf.Services
{
    /// <summary>
    /// Kullanıcı işlemleri için servis uygulaması
    /// </summary>
    public class UserService : IUserService
    {
        private readonly ApplicationDbContext _context;
        private readonly IMediaService _mediaService;
        private readonly ILogger<UserService> _logger;

        /// <summary>
        /// UserService sınıfı constructor'ı
        /// </summary>
        /// <param name="context">Veritabanı context'i</param>
        /// <param name="mediaService">Medya servisi</param>
        /// <param name="logger">Logger servisi</param>
        public UserService(ApplicationDbContext context, IMediaService mediaService, ILogger<UserService> logger)
        {
            _context = context;
            _mediaService = mediaService;
            _logger = logger;
        }

        /// <summary>
        /// Tüm kullanıcıları profil resimleriyle birlikte getirir
        /// </summary>
        public async Task<IEnumerable<User>> GetAllUsersAsync()
        {
            // Kullanıcıların profil resimlerini de dahil ederek listele
            var users = await _context.Users
                .Where(u => !u.Email.EndsWith(User.DeletedEmailSuffix))
                .Include(u => u.ProfileMedia)
                .ToListAsync();
            
            // Profil resmi URL'lerini ayarla
            foreach (var user in users)
            {
                if (user.ProfileMedia != null)
                {
                    user.ProfileImage = user.ProfileMedia.FilePath;
                }
            }
            
            return users;
        }

        /// <summary>
        /// Belirtilen ID'ye sahip kullanıcıyı profil resmiyle birlikte getirir
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        public async Task<User?> GetUserByIdAsync(int userId)
        {
            // Kullanıcıyı ID'ye göre bul ve profil resmini dahil et
            var user = await _context.Users
                .Include(u => u.ProfileMedia)
                .FirstOrDefaultAsync(u => u.UserId == userId);
            
            // Profil resmi URL'sini ayarla
            if (user != null && user.ProfileMedia != null)
            {
                user.ProfileImage = user.ProfileMedia.FilePath;
            }
            
            return user;
        }

        /// <summary>
        /// E-posta adresine göre kullanıcıyı profil resmiyle birlikte getirir
        /// </summary>
        /// <param name="email">Kullanıcı e-posta adresi</param>
        public async Task<User?> GetUserByEmailAsync(string email)
        {
            try
            {
                _logger.LogInformation("Kullanıcı e-posta ile aranıyor: {Email}", email);
                
                // NULL değer hatasını önlemek için LINQ sorgusu kullanarak kullanıcı bilgilerini getir
                return await _context.Users
                    .Where(u => u.Email == email)
                    .Select(u => new User
                    {
                        UserId = u.UserId,
                        Name = u.Name ?? string.Empty,
                        Surname = u.Surname ?? string.Empty,
                        Email = u.Email ?? string.Empty,
                        PasswordHash = u.PasswordHash ?? string.Empty,
                        EmailVerifiedAt = u.EmailVerifiedAt,
                        SessionVersion = u.SessionVersion,
                        ProfileMediaId = u.ProfileMediaId,
                        ProfileImage = u.ProfileMedia != null ? u.ProfileMedia.FilePath : null,
                        CreatedAt = u.CreatedAt
                    })
                    .FirstOrDefaultAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Kullanıcı getirilirken hata: {Email}", email);
                throw;
            }
        }

        /// <summary>
        /// Yeni bir kullanıcı oluşturur
        /// </summary>
        /// <param name="user">Oluşturulacak kullanıcı verisi</param>
        /// <exception cref="InvalidOperationException">E-posta adresi zaten kullanılıyorsa fırlatılır</exception>
        public async Task<User> CreateUserAsync(User user)
        {
            // Email benzersiz olmalı - varsa kontrol et
            if (await _context.Users.AnyAsync(u => u.Email == user.Email))
            {
                throw new InvalidOperationException("Bu e-posta adresi zaten kullanılıyor.");
            }

            // Yeni kullanıcıyı ekle ve kaydet
            _context.Users.Add(user);
            await _context.SaveChangesAsync();
            return user;
        }

        /// <summary>
        /// Mevcut kullanıcı bilgilerini günceller
        /// </summary>
        /// <param name="user">Güncellenecek kullanıcı verisi</param>
        /// <exception cref="KeyNotFoundException">Kullanıcı bulunamazsa fırlatılır</exception>
        /// <exception cref="InvalidOperationException">E-posta adresi farklıysa fırlatılır</exception>
        public async Task<User> UpdateUserAsync(User user)
        {
            // Güncellenecek kullanıcıyı bul
            var existingUser = await _context.Users.FindAsync(user.UserId);
            
            if (existingUser == null)
            {
                throw new KeyNotFoundException($"ID: {user.UserId} ile kullanıcı bulunamadı.");
            }

            // E-posta buradan değişmez: şifre ve yeni adresin onayı gerekir (AccountService)
            if (!string.Equals(existingUser.Email, user.Email, StringComparison.OrdinalIgnoreCase))
            {
                throw new InvalidOperationException("E-posta adresi Hesap ayarları bölümünden değiştirilir.");
            }

            // Yalnızca profil alanlarını güncelle. Şifre, oluşturulma tarihi ve profil
            // fotoğrafı gibi alanlara bu yoldan dokunulmaz.
            existingUser.Name = user.Name;
            existingUser.Surname = user.Surname;
            existingUser.Bio = user.Bio;
            existingUser.City = user.City;
            await _context.SaveChangesAsync();
            
            return existingUser;
        }

        /// <summary>
        /// Kullanıcıyı veritabanından siler
        /// </summary>
        /// <param name="userId">Silinecek kullanıcının ID'si</param>
        /// <returns>İşlem başarılıysa true, kullanıcı bulunamazsa false</returns>
        public async Task<bool> DeleteUserAsync(int userId)
        {
            if (!await _context.Users.AnyAsync(u => u.UserId == userId))
            {
                return false;
            }

            await using var transaction = await _context.Database.BeginTransactionAsync();

            var filePaths = await _context.Media.Where(m => m.UserId == userId).Select(m => m.FilePath)
                .Union(_context.Observations.Where(o => o.UserId == userId).Select(o => o.FilePath))
                .ToListAsync();

            // Kullanıcının fotoğrafını profil resmi olarak gösteren kayıtlardaki bağı kaldır
            await _context.Users
                .Where(u => u.ProfileMediaId != null
                    && _context.Media.Any(m => m.MediaId == u.ProfileMediaId && m.UserId == userId))
                .ExecuteUpdateAsync(s => s.SetProperty(u => u.ProfileMediaId, (int?)null));

            // Kullanıcının fotoğrafları etkinlik vitrinlerinden çıkarılır
            await _context.Events
                .Where(e => e.ShowcaseBeforeMediaId != null
                    && _context.Media.Any(m => m.MediaId == e.ShowcaseBeforeMediaId && m.UserId == userId))
                .ExecuteUpdateAsync(s => s.SetProperty(e => e.ShowcaseBeforeMediaId, (int?)null));
            await _context.Events
                .Where(e => e.ShowcaseAfterMediaId != null
                    && _context.Media.Any(m => m.MediaId == e.ShowcaseAfterMediaId && m.UserId == userId))
                .ExecuteUpdateAsync(s => s.SetProperty(e => e.ShowcaseAfterMediaId, (int?)null));

            // Kişisel verileri sil
            await _context.EventCommentReactions.Where(r => r.UserId == userId).ExecuteDeleteAsync();
            await _context.EventComments.Where(c => c.UserId == userId).ExecuteDeleteAsync();
            await _context.UserBadges.Where(b => b.UserId == userId).ExecuteDeleteAsync();
            await _context.EventPoints.Where(p => p.UserId == userId).ExecuteDeleteAsync();
            await _context.EventParticipants.Where(p => p.UserId == userId).ExecuteDeleteAsync();
            await _context.Observations.Where(o => o.UserId == userId).ExecuteDeleteAsync();
            await _context.Media.Where(m => m.UserId == userId).ExecuteDeleteAsync();

            // Kuruluş yönetimi başka bir yöneticiye geçer: tek sahip buysa en eski yönetici sahip olur
            var memberships = await _context.OrganizationMembers
                .Where(m => m.UserId == userId)
                .ToListAsync();
            foreach (var membership in memberships)
            {
                var others = await _context.OrganizationMembers
                    .Where(m => m.OrganizationId == membership.OrganizationId && m.UserId != userId)
                    .OrderBy(m => m.Role == OrganizationMember.RoleOwner ? 0 : 1)
                    .ThenBy(m => m.JoinedAt)
                    .ToListAsync();
                var successor = others.FirstOrDefault();
                if (successor == null)
                {
                    continue;
                }

                if (membership.Role == OrganizationMember.RoleOwner
                    && !others.Any(m => m.Role == OrganizationMember.RoleOwner))
                {
                    successor.Role = OrganizationMember.RoleOwner;
                }

                // Kuruluş adına düzenlediği, henüz tamamlanmamış etkinlikler iptal olmaz, yöneticiye geçer
                await _context.Events
                    .Where(e => e.CreatedBy == userId && !e.IsCompleted && e.OrganizationId == membership.OrganizationId)
                    .ExecuteUpdateAsync(s => s.SetProperty(e => e.CreatedBy, successor.UserId));
            }
            await _context.SaveChangesAsync();
            await _context.OrganizationMembers.Where(m => m.UserId == userId).ExecuteDeleteAsync();

            // Düzenlediği, henüz tamamlanmamış (ve kimseye devredilemeyen) etkinlikler iptal olur
            await _context.Events.Where(e => e.CreatedBy == userId && !e.IsCompleted).ExecuteDeleteAsync();

            var account = _context.Users.Where(u => u.UserId == userId);
            if (await _context.Events.AnyAsync(e => e.CreatedBy == userId))
            {
                // Tamamlanmış etkinlikler silinirse diğer katılımcıların puanları da silinirdi.
                // Bu yüzden etkinlik kalır, hesap kimliksiz hale getirilir.
                var anonymousEmail = $"silindi-{userId}{User.DeletedEmailSuffix}";
                var unusableHash = BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString());
                await account.ExecuteUpdateAsync(s => s
                    .SetProperty(u => u.Name, "Silinmiş")
                    .SetProperty(u => u.Surname, "Kullanıcı")
                    .SetProperty(u => u.Bio, (string?)null)
                    .SetProperty(u => u.City, (string?)null)
                    .SetProperty(u => u.Email, anonymousEmail)
                    .SetProperty(u => u.PasswordHash, unusableHash));
            }
            else
            {
                await account.ExecuteDeleteAsync();
            }

            await transaction.CommitAsync();

            // Dosyalar ancak veritabanı işlemi kesinleştikten sonra silinir
            foreach (var path in filePaths)
            {
                try
                {
                    UploadStorage.Delete(path);
                }
                catch (IOException ex)
                {
                    _logger.LogWarning(ex, "Kullanıcı dosyası diskten silinemedi: {FilePath}", path);
                }
            }

            return true;
        }

        /// <summary>
        /// Kullanıcının profil resmini günceller
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        /// <param name="mediaId">Profil resmi olarak atanacak medya ID'si</param>
        /// <returns>İşlem başarılıysa true, kullanıcı veya medya bulunamazsa false</returns>
        public async Task<bool> UpdateProfileImageAsync(int userId, int mediaId)
        {
            // Kullanıcıyı bul
            var user = await _context.Users.FindAsync(userId);
            
            if (user == null)
            {
                return false;
            }

            // Medyanın varlığını kontrol et
            var media = await _context.Media.FindAsync(mediaId);
            if (media == null)
            {
                return false;
            }

            // Profil resmini güncelle ve kaydet
            user.ProfileMediaId = mediaId;
            await _context.SaveChangesAsync();
            
            return true;
        }
    }
} 