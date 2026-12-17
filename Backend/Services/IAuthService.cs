using System;
using System.Threading.Tasks;
using reLeaf.Models;

namespace reLeaf.Services
{
    /// <summary>
    /// Kimlik doğrulama ve yetkilendirme işlemleri için servis arayüzü
    /// </summary>
    public interface IAuthService
    {
        /// <summary>
        /// Kullanıcı giriş işlemini gerçekleştirir ve token döndürür
        /// </summary>
        /// <param name="email">Kullanıcı e-posta adresi</param>
        /// <param name="password">Kullanıcı şifresi</param>
        /// <returns>JWT token ve kullanıcı bilgileri</returns>
        Task<(string Token, User User)> LoginAsync(string email, string password);

        /// <summary>
        /// Yeni kullanıcı kaydı oluşturur
        /// </summary>
        /// <param name="user">Kullanıcı verileri</param>
        /// <param name="password">Kullanıcı şifresi</param>
        /// <returns>Oluşturulan kullanıcı bilgileri</returns>
        Task<User> RegisterAsync(User user, string password);

        /// <summary>
        /// Verilen şifreyi hashler
        /// </summary>
        /// <param name="password">Hashlenmemiş şifre</param>
        /// <returns>Hashlenen şifre</returns>
        string HashPassword(string password);

        /// <summary>
        /// Mevcut şifreyi doğrulayıp yeni şifreyi kaydeder
        /// </summary>
        /// <returns>Kullanıcı yoksa null, mevcut şifre yanlışsa false, başarılıysa true</returns>
        Task<bool?> ChangePasswordAsync(int userId, string currentPassword, string newPassword);

        /// <summary>
        /// Verilen şifrenin hash ile eşleşip eşleşmediğini kontrol eder
        /// </summary>
        /// <param name="password">Kontrol edilecek düz şifre</param>
        /// <param name="passwordHash">Karşılaştırılacak hash</param>
        /// <returns>Eşleşme durumu</returns>
        bool VerifyPassword(string password, string passwordHash);

        /// <summary>
        /// Kullanıcı için JWT token oluşturur
        /// </summary>
        /// <param name="user">Token oluşturulacak kullanıcı</param>
        /// <returns>JWT token</returns>
        string GenerateJwtToken(User user);
    }
} 