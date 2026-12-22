using System;
using System.Collections.Generic;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using reLeaf.Data;
using reLeaf.Models;
using Microsoft.Extensions.Logging;

namespace reLeaf.Services
{
    /// <summary>
    /// Kimlik doğrulama ve yetkilendirme işlemleri için servis uygulaması
    /// </summary>
    public class AuthService : IAuthService
    {
        private readonly ApplicationDbContext _context;
        private readonly IUserService _userService;
        private readonly IMediaService _mediaService;
        private readonly IConfiguration _configuration;
        private readonly ILogger<AuthService> _logger;

        /// <summary>
        /// AuthService sınıfı constructor'ı
        /// </summary>
        /// <param name="context">Veritabanı context'i</param>
        /// <param name="userService">Kullanıcı servisi</param>
        /// <param name="mediaService">Medya servisi</param>
        /// <param name="configuration">Uygulama yapılandırması</param>
        /// <param name="logger">Logger servisi</param>
        // Hiçbir şifreyle eşleşmeyen, yalnızca doğrulama süresini eşitleyen hash
        private static readonly string DummyPasswordHash =
            BCrypt.Net.BCrypt.HashPassword(Guid.NewGuid().ToString());

        public AuthService(ApplicationDbContext context, IUserService userService, 
                          IMediaService mediaService, IConfiguration configuration,
                          ILogger<AuthService> logger)
        {
            _context = context;
            _userService = userService;
            _mediaService = mediaService;
            _configuration = configuration;
            _logger = logger;
        }

        /// <summary>
        /// Kullanıcı giriş işlemini gerçekleştirir ve token döndürür
        /// </summary>
        /// <param name="email">Kullanıcı e-posta adresi</param>
        /// <param name="password">Kullanıcı şifresi</param>
        /// <returns>JWT token ve kullanıcı bilgileri</returns>
        /// <exception cref="UnauthorizedAccessException">Giriş bilgileri geçersizse fırlatılır</exception>
        public async Task<(string Token, User User)> LoginAsync(string email, string password)
        {
            try
            {
                // E-posta ile kullanıcı bilgilerini getir
                var user = await _userService.GetUserByEmailAsync(email);
                
                // Kullanıcı yoksa da aynı süren bir doğrulama yapılır; yoksa yanıt süresinden
                // hangi e-postaların kayıtlı olduğu anlaşılabilirdi.
                var passwordMatches = VerifyPassword(password, user?.PasswordHash ?? DummyPasswordHash);

                // Kullanıcı yoksa veya şifre eşleşmiyorsa hata fırlat
                if (user == null || !passwordMatches)
                {
                    _logger.LogWarning("Giriş başarısız: {Email}, kullanıcı bulunamadı veya şifre eşleşmiyor", email);
                    throw new UnauthorizedAccessException("Geçersiz e-posta veya şifre.");
                }

                if (!user.PasswordHash.StartsWith("$2", StringComparison.Ordinal))
                {
                    // Eski düz metin şifreyi hash'e çevir. "user" izlenmeyen bir kopya olduğundan
                    // SaveChanges yerine doğrudan güncellenir.
                    var newHash = HashPassword(password);
                    await _context.Users
                        .Where(u => u.UserId == user.UserId)
                        .ExecuteUpdateAsync(s => s.SetProperty(u => u.PasswordHash, newHash));
                }

                // Profil resmi ile ilgili işlemleri güvenli hale getir
                try
                {
                    // Eğer kullanıcının profil resmi bilgisi eksikse ancak ID'si varsa
                    if (user.ProfileMedia == null && user.ProfileMediaId.HasValue)
                    {
                        _logger.LogInformation("Profil medya bilgisi ekleniyor: {UserId}", user.UserId);
                        // Profil medya bilgisini ekleyelim
                        user.ProfileMedia = await _context.Media.FindAsync(user.ProfileMediaId.Value);
                    }

                    // Kullanıcının profil resmi yoksa, varsayılan profil resmi ata
                    if (user.ProfileMediaId == null)
                    {
                        _logger.LogInformation("Kullanıcıya varsayılan profil resmi atanıyor: {UserId}", user.UserId);
                        try
                        {
                            var defaultImage = await _mediaService.GetOrCreateDefaultProfileImageAsync();
                            if (defaultImage != null && defaultImage.MediaId > 0)
                            {
                                // Kullanıcıya profil resmi ata
                                user.ProfileMediaId = defaultImage.MediaId;
                                user.ProfileMedia = defaultImage;
                                
                                // Veritabanını da güncelle
                                var dbUser = await _context.Users.FindAsync(user.UserId);
                                if (dbUser != null)
                                {
                                    dbUser.ProfileMediaId = defaultImage.MediaId;
                                    await _context.SaveChangesAsync();
                                    _logger.LogInformation("Profil resmi başarıyla atandı: {UserId}", user.UserId);
                                }
                            }
                        }
                        catch (Exception ex)
                        {
                            // Profil resmi atama hatası kritik değil, devam et
                            _logger.LogError(ex, "Profil resmi atama hatası: {UserId}", user.UserId);
                        }
                    }
                }
                catch (Exception ex)
                {
                    // Profil resmi işlemlerindeki hataları ele al ve devam et
                    _logger.LogError(ex, "Profil resmi işlemleri sırasında hata: {UserId}", user.UserId);
                }

                // Kullanıcı için JWT token oluştur
                var token = GenerateJwtToken(user);
                _logger.LogInformation("Başarılı giriş: {UserId} - {Email}", user.UserId, user.Email);

                return (token, user);
            }
            catch (UnauthorizedAccessException)
            {
                // Bu hatayı yeniden fırlat
                throw;
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Login işlemi sırasında beklenmeyen hata: {Email}", email);
                throw new Exception("Giriş işlemi sırasında bir hata oluştu, lütfen daha sonra tekrar deneyin.");
            }
        }

        /// <summary>
        /// Yeni kullanıcı kaydı oluşturur
        /// </summary>
        /// <param name="user">Kullanıcı verileri</param>
        /// <param name="password">Kullanıcı şifresi</param>
        /// <returns>Oluşturulan kullanıcı bilgileri</returns>
        public async Task<User> RegisterAsync(User user, string password)
        {
            try
            {
                user.PasswordHash = HashPassword(password);
                
                // Önce kullanıcıyı veritabanına ekle
                var createdUser = await _userService.CreateUserAsync(user);
                
                if (createdUser != null && createdUser.UserId > 0)
                {
                    try
                    {
                        // Kullanıcı başarıyla oluşturulduktan sonra varsayılan profil fotoğrafını getir veya oluştur
                        var defaultProfileImage = await _mediaService.GetOrCreateDefaultProfileImageAsync();
                        
                        // Kullanıcıya varsayılan profil fotoğrafını ata
                        if (defaultProfileImage != null && defaultProfileImage.MediaId > 0)
                        {
                            createdUser.ProfileMediaId = defaultProfileImage.MediaId;
                            await _context.SaveChangesAsync();
                            _logger.LogInformation("Kullanıcıya varsayılan profil resmi atandı: {MediaId}", defaultProfileImage.MediaId);
                        }
                    }
                    catch (Exception ex)
                    {
                        // Profil resmi atama hatası kritik değil, devam et
                        _logger.LogWarning(ex, "Varsayılan profil resmi atanamadı, kullanıcı kaydı tamamlandı");
                    }
                }
                
                return createdUser ?? throw new InvalidOperationException("Kullanıcı oluşturulamadı.");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Kullanıcı kaydı sırasında hata oluştu: {Email}", user.Email);
                throw;
            }
        }

        /// <summary>
        /// Mevcut şifreyi doğrulayıp yeni şifreyi hashleyerek kaydeder ve açık oturumları kapatır
        /// </summary>
        public async Task<bool?> ChangePasswordAsync(int userId, string currentPassword, string newPassword)
        {
            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                return null;
            }

            if (!VerifyPassword(currentPassword, user.PasswordHash))
            {
                return false;
            }

            user.PasswordHash = HashPassword(newPassword);
            user.SessionVersion++;
            await _context.SaveChangesAsync();
            return true;
        }

        /// <summary>
        /// Verilen şifreyi hashler
        /// </summary>
        /// <param name="password">Hashlenmemiş şifre</param>
        /// <returns>Hashlenen şifre</returns>
        public string HashPassword(string password)
        {
            return BCrypt.Net.BCrypt.HashPassword(password);
        }

        /// <summary>
        /// Verilen şifrenin hash ile eşleşip eşleşmediğini kontrol eder
        /// </summary>
        /// <param name="password">Kontrol edilecek düz şifre</param>
        /// <param name="passwordHash">Karşılaştırılacak hash</param>
        /// <returns>Eşleşme durumu</returns>
        public bool VerifyPassword(string password, string passwordHash)
        {
            if (string.IsNullOrEmpty(passwordHash))
            {
                return false;
            }

            if (passwordHash.StartsWith("$2", StringComparison.Ordinal))
            {
                return BCrypt.Net.BCrypt.Verify(password, passwordHash);
            }

            return password == passwordHash;
        }

        /// <summary>
        /// Kullanıcı için JWT token oluşturur
        /// </summary>
        /// <param name="user">Token oluşturulacak kullanıcı</param>
        /// <returns>JWT token</returns>
        public string GenerateJwtToken(User user)
        {
            var secretKey = _configuration["Jwt:Secret"];

            if (string.IsNullOrEmpty(secretKey))
            {
                throw new InvalidOperationException(
                    "Jwt:Secret yapılandırılmamış. Lütfen appsettings.Development.json, ortam değişkeni " +
                    "veya user-secrets üzerinden bir gizli anahtar tanımlayın.");
            }
            
            // Token içeriğini oluştur (claims)
            var claims = new[]
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.UserId.ToString()),
                new Claim(JwtRegisteredClaimNames.Email, user.Email),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                new Claim(ClaimTypes.Name, user.Name),
                new Claim(ClaimTypes.NameIdentifier, user.UserId.ToString()),
                new Claim("UserId", user.UserId.ToString()),
                new Claim("SessionVersion", user.SessionVersion.ToString())
            };

            // Token için güvenlik anahtarını oluştur
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            // Token'ın geçerlilik süresini ayarla (7 gün)
            var expires = DateTime.Now.AddDays(7);

            // Token oluştur
            var token = new JwtSecurityToken(
                issuer: _configuration["Jwt:Issuer"] ?? "reLeafAPI",
                audience: _configuration["Jwt:Audience"] ?? "reLeafApp",
                claims: claims,
                expires: expires,
                signingCredentials: creds
            );

            // Token'ı string formatına çevir ve döndür
            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
} 