using System.ComponentModel.DataAnnotations;

namespace reLeaf.Models
{
    /// <summary>
    /// Profil güncelleme isteği: kullanıcının değiştirebileceği alanlar
    /// </summary>
    public class UpdateUserRequest
    {
        [Required]
        [StringLength(50)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [StringLength(50)]
        public string Surname { get; set; } = string.Empty;

        [Required]
        [StringLength(50)]
        [EmailAddress]
        public string Email { get; set; } = string.Empty;

        [StringLength(300)]
        public string? Bio { get; set; }

        [StringLength(50)]
        public string? City { get; set; }
    }

    /// <summary>
    /// Şifre değiştirme isteği: mevcut şifre doğrulanmadan yeni şifre kaydedilmez
    /// </summary>
    public class ChangePasswordRequest
    {
        [Required]
        public string CurrentPassword { get; set; } = string.Empty;

        [Required]
        [MinLength(8)]
        [StringLength(100)]
        public string NewPassword { get; set; } = string.Empty;
    }
}
