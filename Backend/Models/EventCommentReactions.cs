// Etkinlik Yorum Tepkileri Veritabanı Modeli 
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace reLeaf.Models
{
    [Table("EventCommentReactions", Schema = "dbo")]
    public class EventCommentReactions
    {
        [Key]
        [Column("reaction_id")]
        public int ReactionId { get; set; }

        [Required]
        [Column("comment_id")]
        public int CommentId { get; set; }

        [Required]
        [Column("user_id")]
        public int UserId { get; set; }

        [Required]
        [Column("is_liked")]
        public bool IsLiked { get; set; }

        [Required]
        [Column("reacted_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime ReactedAt { get; set; }

        [ForeignKey("CommentId")]
        public virtual EventComments Comment { get; set; } = null!;

        [ForeignKey("UserId")]
        public virtual User User { get; set; } = null!;
    }
} 