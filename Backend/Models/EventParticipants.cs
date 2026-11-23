// Etkinlik Katılımcıları Veritabanı Modeli 
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace reLeaf.Models
{
    [Table("EventParticipants", Schema = "dbo")]
    public class EventParticipants
    {
        [Column("event_id")]
        public int EventId { get; set; }

        [Column("user_id")]
        public int UserId { get; set; }

        [Required]
        [Column("joined_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime JoinedAt { get; set; }

        [ForeignKey("EventId")]
        public virtual Events Event { get; set; } = null!;

        [ForeignKey("UserId")]
        public virtual User User { get; set; } = null!;
    }
}

// Not: Bu model için DbContext sınıfında şu şekilde ayarlama yapılmalıdır:
/* 
protected override void OnModelCreating(ModelBuilder modelBuilder)
{
    modelBuilder.Entity<EventParticipants>()
        .HasKey(ep => new { ep.EventId, ep.UserId });
    
    // ... diğer konfigürasyonlar
    
    base.OnModelCreating(modelBuilder);
}
*/ 