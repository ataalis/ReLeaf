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
    }
}
