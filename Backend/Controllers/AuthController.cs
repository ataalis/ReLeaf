using System;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using reLeaf.Models;
using reLeaf.Services;
using Microsoft.Extensions.Logging;
using System.ComponentModel.DataAnnotations;

namespace reLeaf.Controllers
{
    /// <summary>
    /// Kimlik doğrulama ve kullanıcı işlemleri için API controller
    /// </summary>
    [ApiController]
    [Route("api/[controller]")]
    [EnableRateLimiting("auth")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;
        private readonly AccountService _accountService;
        private readonly ILogger<AuthController> _logger;

        /// <summary>
        /// AuthController sınıfı constructor'ı
        /// </summary>
        /// <param name="authService">Kimlik doğrulama servis bağımlılığı</param>
        /// <param name="accountService">E-posta doğrulama ve şifre sıfırlama servisi</param>
        /// <param name="logger">Logger bağımlılığı</param>
        public AuthController(IAuthService authService, AccountService accountService, ILogger<AuthController> logger)
        {
            _authService = authService ?? throw new ArgumentNullException(nameof(authService));
            _accountService = accountService ?? throw new ArgumentNullException(nameof(accountService));
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
        }

        /// <summary>
        /// Kullanıcı girişi yapar ve JWT token döndürür
        /// </summary>
        /// <param name="model">Giriş bilgileri</param>
        /// <returns>JWT token ve kullanıcı bilgileri</returns>
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginModel model)
        {
            if (model == null)
            {
                _logger.LogWarning("Login isteği: Model null");
                return BadRequest(new { message = "Giriş bilgileri gereklidir." });
            }
            
            _logger.LogInformation("Login isteği alındı: {Email}", model.Email ?? "null");
            
            try
            {
                // E-posta ve şifre kontrolü
                if (string.IsNullOrEmpty(model.Email) || string.IsNullOrEmpty(model.Password))
                {
                    _logger.LogWarning("Geçersiz login bilgileri: E-posta veya şifre boş");
                    return BadRequest(new { message = "E-posta ve şifre gereklidir." });
                }
                
                // Kullanıcı girişi
                var (token, user) = await _authService.LoginAsync(model.Email, model.Password);
                
                if (user == null)
                {
                    _logger.LogWarning("Login istisna: Kullanıcı nesnesi null");
                    return StatusCode(StatusCodes.Status500InternalServerError, 
                        new { message = "Giriş işlemi sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
                }
                
                _logger.LogInformation("Başarılı giriş: {UserId} - {Email}", user.UserId, user.Email);

                // Başarılı giriş için token ve kullanıcı bilgilerini döndür
                return Ok(new
                {
                    token,
                    user = new 
                    {
                        userId = user.UserId,
                        name = user.Name,
                        surname = user.Surname,
                        email = user.Email,
                        profileImageUrl = user.ProfileImage ?? user.ProfileMedia?.FilePath
                    }
                });
            }
            catch (UnauthorizedAccessException ex)
            {
                _logger.LogWarning("Yetkisiz giriş denemesi: {Email} - {Message}", model.Email, ex.Message);
                // Giriş hatası durumunda 401 Unauthorized hatası döndür
                return Unauthorized(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Login işlemi sırasında hata: {Email}", model.Email);
                // Diğer hatalar için 500 Internal Server Error döndür
                return StatusCode(StatusCodes.Status500InternalServerError, new { message = "Giriş işlemi sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>
        /// Yeni kullanıcı kaydı oluşturur
        /// </summary>
        /// <param name="model">Kayıt bilgileri</param>
        /// <returns>Oluşturulan kullanıcı bilgileri</returns>
        [HttpPost("register")]
        public async Task<IActionResult> Register([FromBody] RegisterModel model)
        {
            if (model == null)
            {
                _logger.LogWarning("Kayıt isteği: Model null");
                return BadRequest(new { message = "Kayıt bilgileri gereklidir." });
            }
            
            _logger.LogInformation("Kayıt isteği alındı: {Email}", model.Email ?? "null");
            
            try
            {
                // Validasyon kontrolleri
                if (string.IsNullOrEmpty(model.Email) || string.IsNullOrEmpty(model.Password) ||
                    string.IsNullOrEmpty(model.Name) || string.IsNullOrEmpty(model.Surname))
                {
                    _logger.LogWarning("Geçersiz kayıt bilgileri: Eksik alanlar");
                    return BadRequest(new { message = "Tüm alanların doldurulması zorunludur." });
                }
                
                // Şifre uzunluk kontrolü
                if (model.Password.Length < 8)
                {
                    _logger.LogWarning("Geçersiz kayıt bilgileri: Şifre çok kısa");
                    return BadRequest(new { message = "Şifre en az 8 karakter uzunluğunda olmalıdır." });
                }
                
                // Kayıt bilgilerinden yeni User nesnesi oluştur
                var user = new User
                {
                    Name = model.Name,
                    Surname = model.Surname,
                    Email = model.Email
                };

                // Kullanıcı kaydı oluştur
                var newUser = await _authService.RegisterAsync(user, model.Password);
                
                if (newUser == null)
                {
                    _logger.LogWarning("Kayıt istisna: Yeni kullanıcı nesnesi null");
                    return StatusCode(StatusCodes.Status500InternalServerError, 
                        new { message = "Kayıt işlemi sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
                }
                
                _logger.LogInformation("Kullanıcı başarıyla kaydedildi: {UserId} - {Email}", newUser.UserId, newUser.Email);
                await _accountService.SendVerificationAsync(newUser.UserId, IsEnglish);

                // Başarılı kayıt için 201 Created yanıtı ve kullanıcı bilgilerini döndür
                return CreatedAtAction(nameof(Register), new
                {
                    userId = newUser.UserId,
                    name = newUser.Name,
                    surname = newUser.Surname,
                    email = newUser.Email
                });
            }
            catch (InvalidOperationException ex)
            {
                _logger.LogWarning("Kayıt işlemi başarısız: {Email} - {Message}", model.Email, ex.Message);
                // E-posta zaten kayıtlıysa 409 Conflict hatası döndür
                return Conflict(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Kayıt işlemi sırasında hata: {Email}", model.Email);
                // Diğer hatalar için 500 Internal Server Error döndür
                return StatusCode(StatusCodes.Status500InternalServerError, new { message = "Kayıt işlemi sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyin." });
            }
        }

        /// <summary>Yeni doğrulama kodu gönderir</summary>
        [HttpPost("resend-verification")]
        [Authorize]
        public async Task<IActionResult> ResendVerification()
        {
            var error = await _accountService.SendVerificationAsync(CallerId, IsEnglish);
            return error == null ? NoContent() : AccountError(error);
        }

        /// <summary>E-postadaki kodla hesabın adresini doğrular</summary>
        [HttpPost("verify-email")]
        [Authorize]
        public async Task<IActionResult> VerifyEmail([FromBody] EmailCodeModel model)
        {
            var (error, email) = await _accountService.ConfirmEmailAsync(CallerId, model.Code);
            return error == null ? Ok(new { email }) : AccountError(error);
        }

        /// <summary>Şifreyi doğrulayıp yeni adrese onay kodu gönderir</summary>
        [HttpPost("change-email")]
        [Authorize]
        public async Task<IActionResult> ChangeEmail([FromBody] ChangeEmailModel model)
        {
            var error = await _accountService.RequestEmailChangeAsync(CallerId, model.NewEmail.Trim(), model.Password, IsEnglish);
            return error == null ? NoContent() : AccountError(error);
        }

        /// <summary>Yeni adrese giden kodla adresi değiştirir</summary>
        [HttpPost("confirm-email-change")]
        [Authorize]
        public async Task<IActionResult> ConfirmEmailChange([FromBody] EmailCodeModel model)
        {
            var (error, email) = await _accountService.ConfirmEmailChangeAsync(CallerId, model.Code);
            return error == null ? Ok(new { email }) : AccountError(error);
        }

        /// <summary>Şifre sıfırlama kodu ister. Adres kayıtlı olmasa da aynı yanıt döner.</summary>
        [HttpPost("forgot-password")]
        public async Task<IActionResult> ForgotPassword([FromBody] ForgotPasswordModel model)
        {
            await _accountService.SendPasswordResetAsync(model.Email.Trim(), IsEnglish);
            return NoContent();
        }

        /// <summary>E-postadaki kodla yeni şifre belirler</summary>
        [HttpPost("reset-password")]
        public async Task<IActionResult> ResetPassword([FromBody] ResetPasswordModel model)
        {
            var error = await _accountService.ResetPasswordAsync(model.Email.Trim(), model.Code, model.NewPassword);
            return error == null ? NoContent() : AccountError(error);
        }

        private int CallerId => int.Parse(User.FindFirst("UserId")!.Value);

        // Web, seçili dili Accept-Language ile gönderir; diğer durumlarda e-postalar Türkçedir
        private bool IsEnglish => Request.Headers.AcceptLanguage.ToString().StartsWith("en", StringComparison.OrdinalIgnoreCase);

        private IActionResult AccountError(string code) => BadRequest(new
        {
            code,
            message = AccountService.ErrorMessage(code),
        });
    }

    /// <summary>Kuruluşun kurumsal adresini bağlantıyla doğrulama isteği</summary>
    public class VerifyEmailModel
    {
        [Required]
        public string Token { get; set; } = string.Empty;
    }

    /// <summary>E-postayla gelen 6 haneli kod</summary>
    public class EmailCodeModel
    {
        [Required]
        [RegularExpression("^[0-9]{6}$", ErrorMessage = "Kod 6 haneli olmalıdır.")]
        public string Code { get; set; } = string.Empty;
    }

    /// <summary>E-posta değiştirme isteği</summary>
    public class ChangeEmailModel
    {
        [Required]
        [EmailAddress]
        [StringLength(50)]
        public string NewEmail { get; set; } = string.Empty;

        [Required]
        public string Password { get; set; } = string.Empty;
    }

    /// <summary>Şifre sıfırlama kodu isteği</summary>
    public class ForgotPasswordModel
    {
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;
    }

    /// <summary>Kodla yeni şifre belirleme isteği</summary>
    public class ResetPasswordModel : EmailCodeModel
    {
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;

        [Required]
        [StringLength(100, MinimumLength = 8, ErrorMessage = "Şifre en az 8 karakter uzunluğunda olmalıdır.")]
        public string NewPassword { get; set; } = string.Empty;
    }

    /// <summary>
    /// Kullanıcı giriş bilgileri için model
    /// </summary>
    public class LoginModel
    {
        /// <summary>
        /// Kullanıcı e-posta adresi
        /// </summary>
        [Required]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;

        /// <summary>
        /// Kullanıcı şifresi
        /// </summary>
        [Required]
        public string Password { get; set; } = string.Empty;
    }

    /// <summary>
    /// Kullanıcı kayıt bilgileri için model
    /// </summary>
    public class RegisterModel
    {
        /// <summary>
        /// Kullanıcı adı
        /// </summary>
        [Required]
        [StringLength(50, ErrorMessage = "Ad en fazla 50 karakter olabilir.")]
        public string Name { get; set; } = string.Empty;

        /// <summary>
        /// Kullanıcı soyadı
        /// </summary>
        [Required]
        [StringLength(50, ErrorMessage = "Soyad en fazla 50 karakter olabilir.")]
        public string Surname { get; set; } = string.Empty;

        /// <summary>
        /// Kullanıcı e-posta adresi
        /// </summary>
        [Required]
        [EmailAddress]
        [StringLength(50, ErrorMessage = "E-posta en fazla 50 karakter olabilir.")]
        public string Email { get; set; } = string.Empty;

        /// <summary>
        /// Kullanıcı şifresi
        /// </summary>
        [Required]
        [StringLength(100, MinimumLength = 8, ErrorMessage = "Şifre en az 8 karakter uzunluğunda olmalıdır.")]
        public string Password { get; set; } = string.Empty;
    }
} 