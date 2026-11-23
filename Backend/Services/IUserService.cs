using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using reLeaf.Models;

namespace reLeaf.Services
{
    /// <summary>
    /// Kullanıcı işlemleri için servis arayüzü
    /// </summary>
    public interface IUserService
    {
        /// <summary>
        /// Tüm kullanıcıları profil resimleriyle birlikte getirir
        /// </summary>
        Task<IEnumerable<User>> GetAllUsersAsync();

        /// <summary>
        /// Belirtilen ID'ye sahip kullanıcıyı profil resmiyle birlikte getirir
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        Task<User?> GetUserByIdAsync(int userId);

        /// <summary>
        /// E-posta adresine göre kullanıcıyı profil resmiyle birlikte getirir
        /// </summary>
        /// <param name="email">Kullanıcı e-posta adresi</param>
        Task<User?> GetUserByEmailAsync(string email);

        /// <summary>
        /// Yeni bir kullanıcı oluşturur
        /// </summary>
        /// <param name="user">Oluşturulacak kullanıcı verisi</param>
        Task<User> CreateUserAsync(User user);

        /// <summary>
        /// Mevcut kullanıcı bilgilerini günceller
        /// </summary>
        /// <param name="user">Güncellenecek kullanıcı verisi</param>
        Task<User> UpdateUserAsync(User user);

        /// <summary>
        /// Kullanıcıyı veritabanından siler
        /// </summary>
        /// <param name="userId">Silinecek kullanıcının ID'si</param>
        Task<bool> DeleteUserAsync(int userId);

        /// <summary>
        /// Kullanıcının profil resmini günceller
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        /// <param name="mediaId">Profil resmi olarak atanacak medya ID'si</param>
        Task<bool> UpdateProfileImageAsync(int userId, int mediaId);
    }
} 