// Rozet Veritabanı Modeli 
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace reLeaf.Models
{
    [Table("Badges", Schema = "dbo")]
    public class Badges
    {
        [Key]
        [Column("badge_id")]
        public int BadgeId { get; set; }

        [Required]
        [Column("badge_name")]
        [StringLength(50)]
        public string BadgeName { get; set; } = string.Empty;

        [Required]
        [Column("badge_description")]
        public string BadgeDescription { get; set; } = string.Empty;

        [Required]
        [Column("image_path")]
        public string ImagePath { get; set; } = string.Empty;

        // Koleksiyon navigasyon özelliği - bir rozetin birden fazla kullanıcıya verilebilmesi için
        public virtual ICollection<UserBadges> UserBadges { get; set; } = new List<UserBadges>();
    }

    [Table("UserBadges", Schema = "dbo")]
    public class UserBadges
    {
        [Key]
        [Column("userbadge_id")]
        public int UserBadgeId { get; set; }

        [Required]
        [Column("user_id")]
        public int UserId { get; set; }

        [Required]
        [Column("badge_id")]
        public int BadgeId { get; set; }

        [Required]
        [Column("earned_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime EarnedAt { get; set; }

        [ForeignKey("UserId")]
        public virtual User User { get; set; } = null!;

        [ForeignKey("BadgeId")]
        public virtual Badges Badge { get; set; } = null!;
    }
} 