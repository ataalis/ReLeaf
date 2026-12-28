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
    /// E-posta bağlantısıyla yapılan işlemler: adres doğrulama, adres değiştirme, şifre sıfırlama
    /// ve kuruluşun kurumsal adresinin doğrulanması. Bağlantıdaki imzalı token'ın hedef kitlesi (audience) oturum token'ından
    /// farklıdır, biri diğerinin yerine kullanılamaz.
    /// Metotlar başarıda null, hatada istemcinin çevireceği hata kodunu döndürür.
    /// </summary>
    public class AccountService
    {
        public const string LinkInvalid = "EMAIL_LINK_INVALID";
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

        // Aynı hesaba aynı türden e-posta en fazla dakikada bir gider
        private static readonly TimeSpan ResendInterval = TimeSpan.FromMinutes(1);

        private readonly ApplicationDbContext _context;
        private readonly IAuthService _authService;
        private readonly EmailSender _emailSender;
        private readonly IMemoryCache _cache;
        private readonly IConfiguration _configuration;

        public AccountService(ApplicationDbContext context, IAuthService authService, EmailSender emailSender,
                              IMemoryCache cache, IConfiguration configuration)
        {
            _context = context;
            _authService = authService;
            _emailSender = emailSender;
            _cache = cache;
            _configuration = configuration;
        }

        /// <summary>Hesabın e-posta adresine doğrulama bağlantısı gönderir</summary>
        public async Task<string?> SendVerificationAsync(int userId, bool english)
        {
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null) return LinkInvalid;
            if (user.EmailVerifiedAt != null) return AlreadyVerified;
            if (!TryStartSend(PurposeVerify, userId)) return RecentlySent;

            var url = BuildUrl("verify-email", CreateToken(user, PurposeVerify, user.Email, TimeSpan.FromHours(24)));
            if (english)
            {
                _emailSender.Queue(user.Email, "Verify your ReLeaf account",
                    $"Hi {user.Name},\nConfirm that this email address belongs to you. The link is valid for 24 hours.\nIf you didn't sign up for ReLeaf, ignore this email.",
                    "Verify my email", url);
            }
            else
            {
                _emailSender.Queue(user.Email, "ReLeaf hesabını doğrula",
                    $"Merhaba {user.Name},\nBu e-posta adresinin sana ait olduğunu onayla. Bağlantı 24 saat geçerli.\nReLeaf'e sen kaydolmadıysan bu e-postayı dikkate alma.",
                    "E-postamı doğrula", url);
            }
            return null;
        }

        /// <summary>
        /// Şifre doğruysa yeni adrese onay bağlantısı gönderir. Adres ancak bağlantı açılınca değişir.
        /// </summary>
        public async Task<string?> RequestEmailChangeAsync(int userId, string newEmail, string password, bool english)
        {
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.UserId == userId);
            if (user == null || !_authService.VerifyPassword(password, user.PasswordHash)) return WrongPassword;
            if (await _context.Users.AnyAsync(u => u.Email == newEmail)) return EmailInUse;
            if (!TryStartSend(PurposeChange, userId)) return RecentlySent;

            var url = BuildUrl("verify-email", CreateToken(user, PurposeChange, newEmail, TimeSpan.FromHours(24)));
            if (english)
            {
                _emailSender.Queue(newEmail, "Confirm your new ReLeaf email address",
                    $"Hi {user.Name},\nClick the button to use this address for your ReLeaf account. The link is valid for 24 hours.\nIf you didn't ask for this, ignore this email.",
                    "Confirm new address", url);
            }
            else
            {
                _emailSender.Queue(newEmail, "ReLeaf'teki yeni e-posta adresini onayla",
                    $"Merhaba {user.Name},\nReLeaf hesabında bu adresi kullanmak için düğmeye bas. Bağlantı 24 saat geçerli.\nBunu sen istemediysen bu e-postayı dikkate alma.",
                    "Yeni adresi onayla", url);
            }
            return null;
        }

        /// <summary>
        /// Doğrulama ya da adres değiştirme bağlantısını onaylar. Kişinin bağlantının ait olduğu
        /// hesaba giriş yapmış olması gerekir: başkasının adresiyle açılmış bir hesap, adresin gerçek
        /// sahibi bağlantıya yanlışlıkla tıkladı diye doğrulanmaz.
        /// </summary>
        public async Task<(string? Error, string? Email)> ConfirmEmailAsync(int callerId, string token)
        {
            var link = ReadToken(token);
            if (link == null || link.Purpose is not (PurposeVerify or PurposeChange)) return (LinkInvalid, null);
            if (link.UserId != callerId) return (LinkOtherAccount, null);

            var user = await _context.Users.FindAsync(callerId);
            if (user == null) return (LinkInvalid, null);

            // Bağlantıya ikinci kez tıklanması hata sayılmaz
            if (user.EmailVerifiedAt != null && SameEmail(user.Email, link.TargetEmail)) return (null, user.Email);

            // Bağlantı gönderildikten sonra şifre ya da adres değiştiyse bağlantı geçersizdir
            if (link.SessionVersion != user.SessionVersion || !SameEmail(user.Email, link.CurrentEmail)) return (LinkInvalid, null);

            if (link.Purpose == PurposeChange)
            {
                if (await _context.Users.AnyAsync(u => u.Email == link.TargetEmail && u.UserId != callerId)) return (EmailInUse, null);
                user.Email = link.TargetEmail;
            }
            user.EmailVerifiedAt = DateTime.UtcNow;
            await _context.SaveChangesAsync();
            return (null, user.Email);
        }

        /// <summary>
        /// Adres kayıtlıysa şifre sıfırlama bağlantısı gönderir. Kayıtlı olup olmadığı yanıtta belli edilmez.
        /// </summary>
        public async Task SendPasswordResetAsync(string email, bool english)
        {
            var user = await _context.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email == email);
            if (user == null || user.Email.EndsWith(User.DeletedEmailSuffix, StringComparison.OrdinalIgnoreCase)) return;
            if (!TryStartSend(PurposeReset, user.UserId)) return;

            var url = BuildUrl("reset-password", CreateToken(user, PurposeReset, user.Email, TimeSpan.FromHours(1)));
            if (english)
            {
                _emailSender.Queue(user.Email, "Reset your ReLeaf password",
                    $"Hi {user.Name},\nClick the button to choose a new password. The link is valid for 1 hour and works once.\nIf you didn't ask for this, ignore this email. Your password won't change.",
                    "Choose a new password", url);
            }
            else
            {
                _emailSender.Queue(user.Email, "ReLeaf şifreni sıfırla",
                    $"Merhaba {user.Name},\nYeni bir şifre belirlemek için düğmeye bas. Bağlantı 1 saat geçerli ve bir kez kullanılabilir.\nBunu sen istemediysen bu e-postayı dikkate alma, şifren değişmez.",
                    "Yeni şifre belirle", url);
            }
        }

        /// <summary>Bağlantı geçerliyse yeni şifreyi kaydeder ve açık oturumların hepsini kapatır</summary>
        public async Task<string?> ResetPasswordAsync(string token, string newPassword)
        {
            var link = ReadToken(token);
            if (link == null || link.Purpose != PurposeReset) return LinkInvalid;

            var user = await _context.Users.FindAsync(link.UserId);
            if (user == null || link.SessionVersion != user.SessionVersion || !SameEmail(user.Email, link.CurrentEmail)) return LinkInvalid;

            user.PasswordHash = _authService.HashPassword(newPassword);
            // Sürüm artınca eski oturumlar ve bu bağlantı geçersiz olur
            user.SessionVersion++;
            // Bağlantı bu adrese geldiği için adresin sahibi de kanıtlanmış olur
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
            AlreadyVerified => "E-posta adresiniz zaten doğrulanmış.",
            RecentlySent => "Az önce bir e-posta gönderdik. Yenisini istemeden önce bir dakika bekleyin.",
            EmailInUse => "Bu e-posta adresi zaten kullanılıyor.",
            WrongPassword => "Mevcut şifre yanlış.",
            _ => "Bağlantı geçersiz ya da süresi dolmuş.",
        };

        private sealed record EmailLink(string Purpose, int UserId, int SessionVersion, string CurrentEmail, string TargetEmail, int OrganizationId);

        private static bool SameEmail(string a, string b) => string.Equals(a, b, StringComparison.OrdinalIgnoreCase);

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
