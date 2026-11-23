// Etkinlik Puanları Veritabanı Modeli 
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using reLeaf.Models;

namespace reLeaf.Models
{
    [Table("EventPoints", Schema = "dbo")]
    public class EventPoints
    {
        [Key]
        [Column("point_id")]
        public int PointId { get; set; }

        [Required]
        [Column("user_id")]
        public int UserId { get; set; }

        [Required]
        [Column("event_id")]
        public int EventId { get; set; }

        [Required]
        [Column("points_earned")]
        public int PointsEarned { get; set; }

        [Required]
        [Column("earned_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime EarnedAt { get; set; }

        // Navigation Properties
        [ForeignKey("UserId")]
        public virtual User User { get; set; } = null!;

        [ForeignKey("EventId")]
        public virtual Events Event { get; set; } = null!;
    }
} 