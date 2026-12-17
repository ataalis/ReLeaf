// Kuruluş Yöneticileri Veritabanı Modeli: kuruluş adına etkinlik düzenleyebilen kişiler
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace reLeaf.Models
{
    [Table("OrganizationMembers", Schema = "dbo")]
    public class OrganizationMember
    {
        public const string RoleOwner = "owner";
        public const string RoleAdmin = "admin";

        [Column("organization_id")]
        public int OrganizationId { get; set; }

        [Column("user_id")]
        public int UserId { get; set; }

        // owner: kuruluşu yönetir, yönetici ekler/çıkarır. admin: kuruluş adına etkinlik düzenler.
        [Required]
        [Column("role")]
        [StringLength(20)]
        public string Role { get; set; } = RoleAdmin;

        [Required]
        [Column("joined_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime JoinedAt { get; set; }

        [ForeignKey("OrganizationId")]
        public virtual Organization Organization { get; set; } = null!;

        [ForeignKey("UserId")]
        public virtual User User { get; set; } = null!;
    }
}
