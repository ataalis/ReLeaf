using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using reLeaf.Data;
using reLeaf.Models;

namespace reLeaf.Services
{
    /// <summary>
    /// Kuruluş onay süreci: kimin platform yöneticisi olduğu ve sürecin bilgilendirme e-postaları
    /// </summary>
    public class OrganizationReviewService
    {
        private readonly ApplicationDbContext _context;
        private readonly IConfiguration _configuration;
        private readonly EmailSender _emailSender;

        public OrganizationReviewService(ApplicationDbContext context, IConfiguration configuration, EmailSender emailSender)
        {
            _context = context;
            _configuration = configuration;
            _emailSender = emailSender;
        }

        // Doğrulanmamış adres yetki vermez: admin adresiyle başkası hesap açmış olabilir
        private IQueryable<User> PlatformAdmins()
        {
            var adminEmails = _configuration.GetSection("Platform:AdminEmails").Get<List<string>>() ?? new List<string>();
            return _context.Users.Where(u => u.EmailVerifiedAt != null && adminEmails.Contains(u.Email));
        }

        public Task<bool> IsPlatformAdminAsync(int userId) => PlatformAdmins().AnyAsync(u => u.UserId == userId);

        /// <summary>Yeni ya da yeniden gönderilen başvuruyu platform yöneticilerine bildirir</summary>
        public async Task NotifyAdminsAsync(Organization org)
        {
            var admins = await PlatformAdmins().Select(u => u.Email).ToListAsync();
            foreach (var email in admins)
            {
                _emailSender.Queue(email, "Onay bekleyen kuruluş var",
                    $"{org.Name} onayını bekliyor.\nBaşvuru bilgilerini inceleyip onaylayabilir ya da gerekçesiyle reddedebilirsin.",
                    "Başvuruyu incele", _emailSender.WebUrl("organizations"));
            }
        }

        /// <summary>Onay ya da ret sonucunu kuruluşun sahiplerine bildirir</summary>
        public async Task NotifyOwnersAsync(Organization org)
        {
            var owners = await _context.OrganizationMembers
                .Where(m => m.OrganizationId == org.OrganizationId && m.Role == OrganizationMember.RoleOwner && m.User.EmailVerifiedAt != null)
                .Select(m => m.User.Email)
                .ToListAsync();

            // Kullanıcının dili saklanmıyor; ülkesi Türkiye dışında olan kuruluşa İngilizce yazılır
            var english = org.CountryCode != null && org.CountryCode != "TR";
            foreach (var email in owners)
            {
                if (org.IsVerified)
                {
                    _emailSender.Queue(email,
                        english ? "Your organization is approved" : "Kuruluşun onaylandı",
                        english
                            ? $"{org.Name} is approved and now visible to everyone on ReLeaf.\nYou can start creating events in its name."
                            : $"{org.Name} onaylandı ve artık ReLeaf'te herkese görünüyor.\nKuruluşun adına etkinlik açmaya başlayabilirsin.",
                        english ? "Open organization page" : "Kuruluş sayfasını aç",
                        _emailSender.WebUrl($"org/{org.Slug}"));
                }
                else
                {
                    _emailSender.Queue(email,
                        english ? "Your organization needs changes" : "Kuruluş başvurun onaylanmadı",
                        english
                            ? $"We couldn't approve {org.Name}.\nReason: {org.RejectionReason}\nYou can update the details and submit it again."
                            : $"{org.Name} başvurusunu onaylayamadık.\nGerekçe: {org.RejectionReason}\nBilgileri düzeltip yeniden gönderebilirsin.",
                        english ? "Edit and resubmit" : "Düzelt ve yeniden gönder",
                        _emailSender.WebUrl($"org/{org.Slug}/edit"));
                }
            }
        }
    }
}
