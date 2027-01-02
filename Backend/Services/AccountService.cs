using System;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using reLeaf.Data;
using reLeaf.Models;

namespace reLeaf.Services
{
    /// <summary>
    /// E-postayla onaylanan işlemler. Adres doğrulama, adres değiştirme ve şifre sıfırlama 6 haneli kodla
    /// yapılır (EmailCodes). Kuruluşun kurumsal adresi bağlantıyla doğrulanır: o e-postayı başka biri okuyabilir
    /// ve bağlantı 3 gün geçerlidir. Bağlantıdaki imzalı token'ın hedef kitlesi (audience) oturum token'ından
    /// farklıdır, biri diğerinin yerine kullanılamaz.
    /// Metotlar başarıda null, hatada istemcinin çevireceği hata kodunu döndürür.
    /// </summary>
    public class AccountService
    {
        public const string LinkInvalid = "EMAIL_LINK_INVALID";
        public const string CodeInvalid = "EMAIL_CODE_INVALID";
        public const string TooManyCodes = "EMAIL_TOO_MANY_CODES";
        public const string LinkOtherAccount = "EMAIL_LINK_OTHER_ACCOUNT";
        public const string AlreadyVerified = "EMAIL_ALREADY_VERIFIED";
        public const string RecentlySent = "EMAIL_RECENTLY_SENT";
        public const string EmailInUse = "EMAIL_IN_USE";
        public const string WrongPassword = "WRONG_PASSWORD";

        private const string TokenAudience = "reLeafEmailLink";
        private const string PurposeVerify = "verify";
        private const string PurposeChange = "change";
        private const string PurposeReset = "reset";
        private const string PurposeOrganization = "organization";

        // Kuruluş bağlantısı aynı kişi için en fazla dakikada bir gider
        private static readonly TimeSpan ResendInterval = TimeSpan.FromMinutes(1);

        private readonly ApplicationDbContext _context;
        private readonly IAuthService _authService;
        private readonly EmailSender _emailSender;
        private readonly EmailCodes _codes;
        private readonly IMemoryCache _cache;
        private readonly IConfiguration _configuration;

        public AccountService(ApplicationDbContext context, IAuthService authService, EmailSender emailSender,
                              EmailCodes codes, IMemoryCache cache, IConfiguration configuration)
        {
            _context = context;
            _authService = authService;
            _emailSender = emailSender;
            _codes = codes;
            _cache = cache;
            _configuration = configuration;
        }

        /// <summary>Hesabın e-posta adresine doğrulama kodu gönderir</summary>
        public async Task<string?> SendVerificationAsync(int userId, bool english)
        {
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null) return CodeInvalid;
            if (user.EmailVerifiedAt != null) return AlreadyVerified;
            var (error, code) = _codes.Create(PurposeVerify, user, user.Email);
            if (code == null) return error;

            if (english)
            {
                _emailSender.QueueCode(user.Email, "Verify your ReLeaf account",
                    $"Hi {user.Name},\nEnter this code in ReLeaf to confirm that this email address belongs to you:",
                    code, "The code is valid for 15 minutes. Never share it with anyone.\nIf you didn't sign up for ReLeaf, ignore this email.");
            }
            else
            {
                _emailSender.QueueCode(user.Email, "ReLeaf hesabını doğrula",
                    $"Merhaba {user.Name},\nBu e-posta adresinin sana ait olduğunu onaylamak için ReLeaf'e şu kodu yaz:",
                    code, "Kod 15 dakika geçerli. Bu kodu kimseyle paylaşma.\nReLeaf'e sen kaydolmadıysan bu e-postayı dikkate alma.");
            }
            return null;
        }

        /// <summary>
        /// Şifre doğruysa yeni adrese onay kodu gönderir. Adres ancak kod girilince değişir.
        /// </summary>
        public async Task<string?> RequestEmailChangeAsync(int userId, string newEmail, string password, bool english)
        {
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null || !_authService.VerifyPassword(password, user.PasswordHash)) return WrongPassword;
            if (await _context.Users.AnyAsync(u => u.Email == newEmail)) return EmailInUse;
            var (error, code) = _codes.Create(PurposeChange, user, newEmail);
            if (code == null) return error;

            if (english)
            {
                _emailSender.QueueCode(newEmail, "Confirm your new ReLeaf email address",
                    $"Hi {user.Name},\nEnter this code in ReLeaf to use this address for your account:",
                    code, "The code is valid for 15 minutes. Never share it with anyone.\nIf you didn't ask for this, ignore this email.");
            }
            else
            {
                _emailSender.QueueCode(newEmail, "ReLeaf'teki yeni e-posta adresini onayla",
                    $"Merhaba {user.Name},\nReLeaf hesabında bu adresi kullanmak için şu kodu yaz:",
                    code, "Kod 15 dakika geçerli. Bu kodu kimseyle paylaşma.\nBunu sen istemediysen bu e-postayı dikkate alma.");
            }
            return null;
        }

        /// <summary>Kod doğruysa hesabın adresini doğrulanmış sayar</summary>
        public Task<(string? Error, string? Email)> ConfirmEmailAsync(int callerId, string code) =>
            ConfirmAsync(PurposeVerify, callerId, code);

        /// <summary>Kod doğruysa hesabın adresini kodun gittiği yeni adresle değiştirir</summary>
        public Task<(string? Error, string? Email)> ConfirmEmailChangeAsync(int callerId, string code) =>
            ConfirmAsync(PurposeChange, callerId, code);

        private async Task<(string? Error, string? Email)> ConfirmAsync(string purpose, int callerId, string code)
        {
            var user = await _context.Users.FindAsync(callerId);
            if (user == null) return (CodeInvalid, null);
            if (purpose == PurposeVerify && user.EmailVerifiedAt != null) return (null, user.Email);

            var issued = _codes.Use(purpose, callerId, code);
            // Kod gönderildikten sonra şifre ya da adres değiştiyse kod geçersizdir
            if (issued == null || !StillCurrent(issued, user)) return (CodeInvalid, null);

            if (purpose == PurposeChange)
            {
                if (await _context.Users.AnyAsync(u => u.Email == issued.TargetEmail && u.UserId != callerId)) return (EmailInUse, null);
                user.Email = issued.TargetEmail;
            }
            user.EmailVerifiedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return (null, user.Email);
        }

        /// <summary>
        /// Adres kayıtlıysa şifre sıfırlama kodu gönderir. Kayıtlı olup olmadığı ve gönderim sınırının
        /// dolduğu yanıtta belli edilmez.
        /// </summary>
        public async Task SendPasswordResetAsync(string email, bool english)
        {
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email == email);
            if (user == null || user.Email.EndsWith(User.DeletedEmailSuffix, StringComparison.OrdinalIgnoreCase)) return;
            var (_, code) = _codes.Create(PurposeReset, user, user.Email);
            if (code == null) return;

            if (english)
            {
                _emailSender.QueueCode(user.Email, "Reset your ReLeaf password",
                    $"Hi {user.Name},\nEnter this code in ReLeaf to choose a new password:",
                    code, "The code is valid for 15 minutes. Never share it with anyone.\nIf you didn't ask for this, ignore this email. Your password won't change.");
            }
            else
            {
                _emailSender.QueueCode(user.Email, "ReLeaf şifreni sıfırla",
                    $"Merhaba {user.Name},\nYeni bir şifre belirlemek için ReLeaf'e şu kodu yaz:",
                    code, "Kod 15 dakika geçerli. Bu kodu kimseyle paylaşma.\nBunu sen istemediysen bu e-postayı dikkate alma, şifren değişmez.");
            }
        }

        /// <summary>
        /// Kod doğruysa yeni şifreyi kaydeder ve açık oturumların hepsini kapatır. Adres kayıtlı değilse
        /// yanlış kodla aynı hata döner.
        /// </summary>
        public async Task<string?> ResetPasswordAsync(string email, string code, string newPassword)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == email);
            if (user == null) return CodeInvalid;
            var issued = _codes.Use(PurposeReset, user.UserId, code);
            if (issued == null || !StillCurrent(issued, user)) return CodeInvalid;

            user.PasswordHash = _authService.HashPassword(newPassword);
            // Sürüm artınca eski oturumlar geçersiz olur
            user.SessionVersion++;
            // Kod bu adrese geldiği için adresin sahibi de kanıtlanmış olur
            user.EmailVerifiedAt ??= DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return null;
        }

        /// <summary>
        /// Kuruluşun kurumsal adresine bağlantı gönderir. Bağlantının açılması, başvuranın o adrese
        /// gelen e-postaları okuyabildiğini gösterir.
        /// </summary>
        public async Task<string?> SendOrganizationEmailAsync(int userId, Organization org, bool english)
        {
            if (org.OfficialEmail == null) return LinkInvalid;
            if (org.OfficialEmailVerifiedAt != null) return AlreadyVerified;
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null) return LinkInvalid;
            if (!TryStartSend(PurposeOrganization, userId)) return RecentlySent;

            var url = BuildUrl("verify-organization",
                CreateToken(user, PurposeOrganization, org.OfficialEmail, TimeSpan.FromHours(72), org.OrganizationId));
            if (english)
            {
                _emailSender.Queue(org.OfficialEmail, "Confirm your organization's email address",
                    $"{user.Name} {user.Surname} applied to open a ReLeaf page for {org.Name} and gave this address as its official email.\nIf that was you, log in to ReLeaf and click the button. The link is valid for 3 days.\nIf you don't know about this application, ignore this email.",
                    "Confirm this address", url);
            }
            else
            {
                _emailSender.Queue(org.OfficialEmail, "Kuruluşunun e-posta adresini doğrula",
                    $"{user.Name} {user.Surname}, {org.Name} için ReLeaf'te sayfa açmak istedi ve kurumsal e-posta olarak bu adresi verdi.\nBaşvuruyu sen yaptıysan ReLeaf'e giriş yapıp düğmeye bas. Bağlantı 3 gün geçerli.\nBaşvurudan haberin yoksa bu e-postayı dikkate alma.",
                    "Bu adresi doğrula", url);
            }
            return null;
        }

        /// <summary>
        /// Kurumsal adres bağlantısını onaylar. Yalnızca kuruluşun yöneticisi onaylayabilir; adresin
        /// sahibi habersiz olduğu bir başvurunun bağlantısına tıklarsa adres doğrulanmış sayılmaz.
        /// </summary>
        public async Task<(string? Error, string? Email)> ConfirmOrganizationEmailAsync(int callerId, string token)
        {
            var link = ReadToken(token);
            if (link == null || link.Purpose != PurposeOrganization) return (LinkInvalid, null);
            if (!await _context.OrganizationMembers.AnyAsync(m => m.OrganizationId == link.OrganizationId && m.UserId == callerId))
            {
                return (LinkOtherAccount, null);
            }

            var org = await _context.Organizations.FindAsync(link.OrganizationId);
            // Bağlantı gönderildikten sonra adres değiştiyse bağlantı geçersizdir
            if (org?.OfficialEmail == null || !SameEmail(org.OfficialEmail, link.TargetEmail)) return (LinkInvalid, null);

            org.OfficialEmailVerifiedAt ??= DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return (null, org.OfficialEmail);
        }

        /// <summary>Hata kodunun kullanıcıya gösterilecek Türkçe karşılığı</summary>
        public static string ErrorMessage(string code) => code switch
        {
            LinkOtherAccount => "Bu bağlantı başka bir hesaba ait. Bağlantının geldiği hesapla giriş yapın.",
            CodeInvalid => "Kod yanlış ya da süresi dolmuş. 5 yanlış denemeden sonra yeni kod istemeniz gerekir.",
            TooManyCodes => "Çok fazla kod istendi. Lütfen daha sonra tekrar deneyin.",
            AlreadyVerified => "E-posta adresiniz zaten doğrulanmış.",
            RecentlySent => "Az önce bir e-posta gönderdik. Yenisini istemeden önce bir dakika bekleyin.",
            EmailInUse => "Bu e-posta adresi zaten kullanılıyor.",
            WrongPassword => "Mevcut şifre yanlış.",
            _ => "Bağlantı geçersiz ya da süresi dolmuş.",
        };

        private sealed record EmailLink(string Purpose, int UserId, int SessionVersion, string CurrentEmail, string TargetEmail, int OrganizationId);

        private static bool SameEmail(string a, string b) => string.Equals(a, b, StringComparison.OrdinalIgnoreCase);

        private static bool StillCurrent(EmailCodes.Issued issued, User user) =>
            issued.SessionVersion == user.SessionVersion && SameEmail(issued.CurrentEmail, user.Email);

        private bool TryStartSend(string purpose, int userId)
        {
            var key = $"email:{purpose}:{userId}";
            if (_cache.TryGetValue(key, out _)) return false;
            _cache.Set(key, true, ResendInterval);
            return true;
        }

        private string BuildUrl(string page, string token) =>
            _emailSender.WebUrl($"{page}?token={Uri.EscapeDataString(token)}");

        // Jwt:Secret'in dolu olduğu uygulama açılırken denetlenir (Program.cs)
        private SymmetricSecurityKey SigningKey => new(Encoding.UTF8.GetBytes(_configuration["Jwt:Secret"]!));

        private string Issuer => _configuration["Jwt:Issuer"] ?? "reLeafAPI";

        private string CreateToken(User user, string purpose, string targetEmail, TimeSpan lifetime, int organizationId = 0)
        {
            var token = new JwtSecurityToken(
                issuer: Issuer,
                audience: TokenAudience,
                claims: new[]
                {
                    new Claim("purpose", purpose),
                    new Claim("uid", user.UserId.ToString()),
                    new Claim("ver", user.SessionVersion.ToString()),
                    new Claim("cur", user.Email),
                    new Claim("target", targetEmail),
                    new Claim("org", organizationId.ToString()),
                },
                expires: DateTime.UtcNow.Add(lifetime),
                signingCredentials: new SigningCredentials(SigningKey, SecurityAlgorithms.HmacSha256));
            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private EmailLink? ReadToken(string token)
        {
            try
            {
                var principal = new JwtSecurityTokenHandler { MapInboundClaims = false }.ValidateToken(token, new TokenValidationParameters
                {
                    ValidIssuer = Issuer,
                    ValidAudience = TokenAudience,
                    IssuerSigningKey = SigningKey,
                    ValidateIssuerSigningKey = true,
                    ClockSkew = TimeSpan.Zero,
                }, out _);
                string Read(string type) => principal.FindFirst(type)!.Value;
                return new EmailLink(Read("purpose"), int.Parse(Read("uid")), int.Parse(Read("ver")), Read("cur"), Read("target"), int.Parse(principal.FindFirst("org")?.Value ?? "0"));
            }
            catch (Exception ex) when (ex is SecurityTokenException or ArgumentException)
            {
                return null;
            }
        }
    }
}
