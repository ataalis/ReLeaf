// Etkinlik Yorumları Veritabanı Modeli 
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace reLeaf.Models
{
    [Table("EventComments", Schema = "dbo")]
    public class EventComments
    {
        [Key]
        [Column("comment_id")]
        public int CommentId { get; set; }

        [Required]
        [Column("event_id")]
        public int EventId { get; set; }

        [Required]
        [Column("user_id")]
        public int UserId { get; set; }

        [Required]
        [Column("comment_content")]
        public string CommentContent { get; set; } = string.Empty;

        [Required]
        [Column("commented_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime CommentedAt { get; set; }

        [ForeignKey("EventId")]
        public virtual Events Event { get; set; } = null!;

        [ForeignKey("UserId")]
        public virtual User User { get; set; } = null!;

        // Navigasyon özelliği - bir yoruma ait tüm tepkileri listelemek için
        public virtual ICollection<EventCommentReactions> Reactions { get; set; } = new List<EventCommentReactions>();
    }
} 