using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using reLeaf.Models;
using reLeaf.Services;
using Microsoft.AspNetCore.Authorization;
using System.IO;

namespace reLeaf.Controllers
{
    /// <summary>
    /// Kullanıcı işlemleri için API controller
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    public class UserController : ControllerBase
    {
        private readonly IUserService _userService;
        private readonly IMediaService _mediaService;
        private readonly IAuthService _authService;
        private readonly ILogger<UserController> _logger;

        /// <summary>
        /// UserController sınıfı constructor'ı
        /// </summary>
        /// <param name="userService">Kullanıcı servis bağımlılığı</param>
        /// <param name="mediaService">Medya servis bağımlılığı</param>
        /// <param name="logger">Logger servisi</param>
        public UserController(IUserService userService, IMediaService mediaService, IAuthService authService, ILogger<UserController> logger)
        {
            _authService = authService;
            _userService = userService;
            _mediaService = mediaService;
            _logger = logger;
        }

        private const string DefaultProfileImagePath = "/images/default-profile.png";

        /// <summary>
        /// Token'daki kullanıcı kimliğini döndürür; yoksa null
        /// </summary>
        private int? GetCallerId()
        {
            var claim = User.FindFirst("UserId")?.Value;
            return int.TryParse(claim, out var id) ? id : null;
        }

        /// <summary>
        /// Kullanıcı entity'sini API yanıtına çevirir. Şifre hash'i asla yer almaz;
        /// e-posta yalnızca istenirse (kişinin kendi kaydı) eklenir.
        /// </summary>
        private static object ToResponse(User user, bool includeEmail)
        {
            var profileImage = user.ProfileImage ?? user.ProfileMedia?.FilePath;
            if (includeEmail)
            {
                return new
                {
                    user.UserId,
                    user.Name,
                    user.Surname,
                    user.Email,
                    EmailVerified = user.EmailVerifiedAt != null,
                    user.CreatedAt,
                    user.Bio,
                    user.City,
                    user.ProfileMediaId,
                    ProfileImage = profileImage
                };
            }

            return new
            {
                user.UserId,
                user.Name,
                user.Surname,
                user.CreatedAt,
                user.ProfileMediaId,
                ProfileImage = profileImage
            };
        }

        /// <summary>
        /// Tüm kullanıcıları listeler
        /// </summary>
        /// <returns>Kullanıcı listesi</returns>
        [HttpGet]
        [Authorize]
        public async Task<ActionResult<IEnumerable<User>>> GetUsers()
        {
            try
            {
                // Tüm kullanıcıları getir; yanıtta yalnızca herkese açık alanlar yer alır
                var users = await _userService.GetAllUsersAsync();
                var callerId = GetCallerId();
                return Ok(users.Select(u => ToResponse(u, includeEmail: u.UserId == callerId)));
            }
            catch (Exception ex)
            {
                // Hata durumunda 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Belirtilen ID'ye sahip kullanıcıyı getirir
        /// </summary>
        /// <param name="id">Kullanıcı ID'si</param>
        /// <returns>Kullanıcı detayları</returns>
        [HttpGet("{id}")]
        [Authorize]
        public async Task<ActionResult<User>> GetUser(int id)
        {
            try
            {
                // ID'ye göre kullanıcıyı bul
                var user = await _userService.GetUserByIdAsync(id);
                
                if (user == null)
                {
                    // Kullanıcı bulunamazsa 404 hatası döndür
                    return NotFound($"ID: {id} ile kullanıcı bulunamadı.");
                }

                // E-posta yalnızca kişinin kendi profilinde döner
                return Ok(ToResponse(user, includeEmail: user.UserId == GetCallerId()));
            }
            catch (Exception ex)
            {
                // Hata durumunda 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// E-posta adresine göre kullanıcı getirir
        /// </summary>
        /// <param name="email">Kullanıcı e-posta adresi</param>
        /// <returns>Kullanıcı detayları</returns>
        [HttpGet("email/{email}")]
        [Authorize]
        public async Task<ActionResult<User>> GetUserByEmail(string email)
        {
            try
            {
                // E-posta ile arama yalnızca kişinin kendi hesabı için yapılabilir;
                // aksi halde hangi e-postaların kayıtlı olduğu öğrenilebilirdi.
                var callerEmail = User.FindFirst(System.Security.Claims.ClaimTypes.Email)?.Value
                    ?? User.FindFirst("email")?.Value;
                if (string.IsNullOrEmpty(callerEmail)
                    || !string.Equals(callerEmail, email, StringComparison.OrdinalIgnoreCase))
                {
                    return Forbid();
                }

                // E-posta'ya göre kullanıcıyı bul
                var user = await _userService.GetUserByEmailAsync(email);

                if (user == null)
                {
                    // Kullanıcı bulunamazsa 404 hatası döndür
                    return NotFound("Kullanıcı bulunamadı.");
                }

                return Ok(ToResponse(user, includeEmail: true));
            }
            catch (Exception ex)
            {
                // Hata durumunda 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Kullanıcı bilgilerini günceller
        /// </summary>
        /// <param name="id">Güncellenecek kullanıcı ID'si</param>
        /// <param name="user">Güncellenmiş kullanıcı bilgileri</param>
        /// <returns>Güncellenmiş kullanıcı bilgileri</returns>
        [HttpPut("{id}")]
        [Authorize]
        public async Task<IActionResult> UpdateUser(int id, [FromBody] UpdateUserRequest request)
        {
            try
            {
                // Kullanıcı yalnızca kendi profilini güncelleyebilir
                var callerId = User.FindFirst("UserId")?.Value;
                if (!int.TryParse(callerId, out var userId) || userId != id)
                {
                    return Forbid();
                }

                var updatedUser = await _userService.UpdateUserAsync(new User
                {
                    UserId = id,
                    Name = request.Name.Trim(),
                    Surname = request.Surname.Trim(),
                    Email = request.Email.Trim(),
                    Bio = string.IsNullOrWhiteSpace(request.Bio) ? null : request.Bio.Trim(),
                    City = string.IsNullOrWhiteSpace(request.City) ? null : request.City.Trim()
                });

                // Yanıtta şifre hash'i gönderilmez
                return Ok(new
                {
                    updatedUser.UserId,
                    updatedUser.Name,
                    updatedUser.Surname,
                    updatedUser.Email,
                    updatedUser.Bio,
                    updatedUser.City
                });
            }
            catch (KeyNotFoundException ex)
            {
                // Kullanıcı bulunamazsa 404 hatası döndür
                return NotFound(ex.Message);
            }
            catch (InvalidOperationException ex)
            {
                // E-posta bu yoldan değiştirilmek istenirse 409 Conflict döndür
                return Conflict(ex.Message);
            }
            catch (Exception ex)
            {
                // Diğer hatalar için 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Kullanıcının şifresini değiştirir; mevcut şifre doğrulanır
        /// </summary>
        [HttpPut("{id}/password")]
        [Authorize]
        public async Task<IActionResult> ChangePassword(int id, [FromBody] ChangePasswordRequest request)
        {
            try
            {
                // Kullanıcı yalnızca kendi şifresini değiştirebilir
                if (GetCallerId() != id)
                {
                    return Forbid();
                }

                var result = await _authService.ChangePasswordAsync(id, request.CurrentPassword, request.NewPassword);
                if (result == null)
                {
                    return NotFound($"ID: {id} ile kullanıcı bulunamadı.");
                }
                if (result == false)
                {
                    return BadRequest(new { message = "Mevcut şifre yanlış." });
                }

                // Diğer cihazlardaki oturumlar kapandı; bu cihaz yeni token ile devam eder
                var user = await _userService.GetUserByIdAsync(id);
                return Ok(new { token = _authService.GenerateJwtToken(user!) });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Şifre değiştirilirken hata oluştu UserId: {UserId}", id);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Şifre değiştirilirken bir hata oluştu." });
            }
        }

        /// <summary>
        /// Kullanıcıyı siler
        /// </summary>
        /// <param name="id">Silinecek kullanıcı ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpDelete("{id}")]
        [Authorize]
        public async Task<IActionResult> DeleteUser(int id)
        {
            try
            {
                // Kullanıcı yalnızca kendi hesabını silebilir
                if (GetCallerId() != id)
                {
                    return Forbid();
                }

                // Kullanıcıyı sil
                var result = await _userService.DeleteUserAsync(id);
                
                if (!result)
                {
                    // Kullanıcı bulunamazsa 404 hatası döndür
                    return NotFound($"ID: {id} ile kullanıcı bulunamadı.");
                }
                
                return NoContent(); // 204 No Content
            }
            catch (Exception ex)
            {
                // Diğer hatalar için 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Kullanıcının profil resmini günceller
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        /// <param name="mediaId">Profil resmi olarak kullanılacak medya ID'si</param>
        /// <returns>İşlem sonucu</returns>
        [HttpPut("{userId}/profile-image/{mediaId}")]
        [Authorize]
        public async Task<IActionResult> UpdateProfileImage(int userId, int mediaId)
        {
            try
            {
                // Kullanıcı yalnızca kendi profil resmini değiştirebilir
                if (GetCallerId() != userId)
                {
                    return Forbid();
                }

                // Yalnızca kullanıcının kendi yüklediği medya ya da varsayılan profil resmi seçilebilir
                var media = await _mediaService.GetMediaByIdAsync(mediaId);
                if (media == null)
                {
                    return NotFound("Kullanıcı veya medya bulunamadı.");
                }
                if (media.UserId != userId && media.FilePath != DefaultProfileImagePath)
                {
                    return Forbid();
                }

                // Profil resmini güncelle
                var result = await _userService.UpdateProfileImageAsync(userId, mediaId);
                
                if (!result)
                {
                    // Kullanıcı veya medya bulunamazsa 404 hatası döndür
                    return NotFound("Kullanıcı veya medya bulunamadı.");
                }
                
                // Başarılı güncelleme için 200 OK döndür
                return Ok();
            }
            catch (Exception ex)
            {
                // Hata durumunda 500 hatası döndür
                _logger.LogError(ex, "İstek işlenirken hata oluştu: {Path}", Request.Path);
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Kullanıcı için medya dosyası yükler
        /// </summary>
        /// <param name="userId">Kullanıcı ID'si</param>
        /// <param name="file">Yüklenecek dosya</param>
        /// <param name="setAsProfileImage">Profil resmi olarak ayarlanacak mı</param>
        /// <returns>Yüklenen medya bilgileri</returns>
        [HttpPost("{userId}/upload")]
        [Authorize]
        [RequestSizeLimit(UploadStorage.MaxRequestBytes)]
        public async Task<ActionResult<Media>> UploadUserMedia(int userId, IFormFile file, [FromQuery] bool setAsProfileImage = false)
        {
            try
            {
                _logger.LogInformation("Kullanıcı için medya yükleme isteği alındı UserId: {UserId}", userId);
                
                // Kimlik kontrolü - istek yapan kullanıcı ile hedef kullanıcı aynı olmalı
                var userIdClaim = User.FindFirst("UserId")?.Value;
                
                if (string.IsNullOrEmpty(userIdClaim) || !int.TryParse(userIdClaim, out int authenticatedUserId) || authenticatedUserId != userId)
                {
                    _logger.LogWarning("Medya yükleme başarısız: Yetkilendirme hatası UserId: {UserId}", userId);
                    return Forbid();
                }

                if (file == null || file.Length == 0)
                {
                    _logger.LogWarning("Medya yükleme başarısız: Dosya boş UserId: {UserId}", userId);
                    return BadRequest(new { message = "Dosya yüklenemedi." });
                }

                // Kullanıcıyı kontrol et
                var user = await _userService.GetUserByIdAsync(userId);
                
                if (user == null)
                {
                    _logger.LogWarning("Medya yükleme başarısız: Kullanıcı bulunamadı UserId: {UserId}", userId);
                    return NotFound(new { message = $"ID: {userId} olan kullanıcı bulunamadı." });
                }

                string mediaType = setAsProfileImage ? "profile" : "general";
                string publicPath;
                try
                {
                    publicPath = await UploadStorage.SaveImageAsync(file, "users");
                }
                catch (ArgumentException ex)
                {
                    return BadRequest(new { message = ex.Message });
                }

                // Medya verisini oluştur
                var media = new Media
                {
                    FilePath = publicPath,
                    MediaType = mediaType,
                    UploadedAt = DateTime.Now,
                    UserId = userId
                };

                // Medyayı veritabanına kaydet
                var createdMedia = await _mediaService.CreateMediaAsync(media);

                // Eğer profil resmi olarak ayarlanacaksa
                if (setAsProfileImage)
                {
                    // Kullanıcıyı bul
                    var userEntity = await _userService.GetUserByIdAsync(userId);
                    
                    // Kullanıcı bulunamazsa hata döndür
                    if (userEntity == null)
                    {
                        _logger.LogWarning("Kullanıcı bulunamadı ID: {UserId}", userId);
                        return NotFound(new { message = $"ID: {userId} olan kullanıcı bulunamadı." });
                    }
                    
                    // Kullanıcının profil resmini güncelle
                    await _userService.UpdateProfileImageAsync(userId, createdMedia.MediaId);
                }

                _logger.LogInformation("Medya başarıyla yüklendi UserID: {UserId}, MediaId: {MediaId}", userId, createdMedia.MediaId);

                // Başarılı yanıt döndür
                return CreatedAtAction("GetMedia", "Media", new { id = createdMedia.MediaId }, 
                    new { 
                        mediaId = createdMedia.MediaId,
                        filePath = createdMedia.FilePath,
                        mediaType = createdMedia.MediaType,
                        uploadedAt = createdMedia.UploadedAt 
                    });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Medya yüklerken hata oluştu UserId: {UserId}", userId);
                return StatusCode(StatusCodes.Status500InternalServerError, 
                    new { message = "Medya yüklerken bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }
    }
} 