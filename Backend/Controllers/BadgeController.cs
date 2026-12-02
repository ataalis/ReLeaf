using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using reLeaf.Data;
using reLeaf.Models;
using reLeaf.Services;
using System.Threading.Tasks;

namespace reLeaf.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class BadgeController : ControllerBase
    {
        private readonly ApplicationDbContext _context;
        private readonly IMediaService _mediaService;

        public BadgeController(ApplicationDbContext context, IMediaService mediaService)
        {
            _context = context;
            _mediaService = mediaService;
        }

        [HttpPost]
        // Rozet tanımlama ve atama yalnızca yöneticilere açıktır. Projede henüz rol
        // sistemi olmadığından bu uç noktalar şimdilik kimse tarafından çağrılamaz.
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> CreateBadge([FromForm] string badgeName, [FromForm] string badgeDescription, IFormFile badgeImage)
        {
            try
            {
                // Rozet görselini yükle
                var imagePath = await _mediaService.UploadBadgeImageAsync(badgeImage);

                // Yeni rozet oluştur
                var badge = new Badges
                {
                    BadgeName = badgeName,
                    BadgeDescription = badgeDescription,
                    ImagePath = imagePath
                };

                // Veritabanına ekle
                _context.Badges.Add(badge);
                await _context.SaveChangesAsync();

                return Ok(badge);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(ex.Message);
            }
            catch (Exception)
            {
                return StatusCode(500, "Rozet oluşturulurken bir hata oluştu.");
            }
        }

        [HttpGet]
        public async Task<IActionResult> GetAllBadges()
        {
            var badges = await _context.Badges.ToListAsync();
            return Ok(badges);
        }

        [HttpPost("assign/{userId}/{badgeId}")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> AssignBadgeToUser(int userId, int badgeId)
        {
            try
            {
                // Kullanıcı ve rozet kontrolü
                var user = await _context.Users.FindAsync(userId);
                var badge = await _context.Badges.FindAsync(badgeId);

                if (user == null || badge == null)
                    return NotFound("Kullanıcı veya rozet bulunamadı.");

                // Kullanıcının bu rozete zaten sahip olup olmadığını kontrol et
                var existingBadge = await _context.UserBadges
                    .FirstOrDefaultAsync(ub => ub.UserId == userId && ub.BadgeId == badgeId);

                if (existingBadge != null)
                    return BadRequest("Kullanıcı bu rozete zaten sahip.");

                // Yeni rozet ataması oluştur
                var userBadge = new UserBadges
                {
                    UserId = userId,
                    BadgeId = badgeId
                };

                _context.UserBadges.Add(userBadge);
                await _context.SaveChangesAsync();

                return Ok("Rozet başarıyla atandı.");
            }
            catch (Exception)
            {
                return StatusCode(500, "Rozet atanırken bir hata oluştu.");
            }
        }

        [HttpGet("user/{userId}")]
        public async Task<IActionResult> GetUserBadges(int userId)
        {
            var userBadges = await _context.UserBadges
                .Include(ub => ub.Badge)
                .Where(ub => ub.UserId == userId)
                .Select(ub => ub.Badge)
                .ToListAsync();

            return Ok(userBadges);
        }
    }
} 