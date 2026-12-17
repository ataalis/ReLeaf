using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using reLeaf.Data;
using reLeaf.Models;
using Microsoft.Extensions.Logging;
using System.Linq;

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
            var users = await _context.Users.Include(u => u.ProfileMedia).ToListAsync();
            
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
        /// <exception cref="InvalidOperationException">Yeni e-posta adresi zaten kullanılıyorsa fırlatılır</exception>
        public async Task<User> UpdateUserAsync(User user)
        {
            // Güncellenecek kullanıcıyı bul
            var existingUser = await _context.Users.FindAsync(user.UserId);
            
            if (existingUser == null)
            {
                throw new KeyNotFoundException($"ID: {user.UserId} ile kullanıcı bulunamadı.");
            }

            // Email değişmişse benzersizlik kontrolü yap
            if (existingUser.Email != user.Email && 
                await _context.Users.AnyAsync(u => u.Email == user.Email))
            {
                throw new InvalidOperationException("Bu e-posta adresi zaten kullanılıyor.");
            }

            // Yalnızca profil alanlarını güncelle. Şifre, oluşturulma tarihi ve profil
            // fotoğrafı gibi alanlara bu yoldan dokunulmaz.
            existingUser.Name = user.Name;
            existingUser.Surname = user.Surname;
            existingUser.Email = user.Email;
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
            // Silinecek kullanıcıyı bul
            var user = await _context.Users.FindAsync(userId);
            
            if (user == null)
            {
                return false;
            }

            // Kullanıcıyı sil ve kaydet
            _context.Users.Remove(user);
            await _context.SaveChangesAsync();
            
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