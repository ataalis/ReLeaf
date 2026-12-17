// Etkinlik Veritabanı Modeli 
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace reLeaf.Models
{
    [Table("Events", Schema = "dbo")]
    public class Events
    {
        [Key]
        [Column("event_id")]
        public int EventId { get; set; }

        [Required]
        [Column("event_date")]
        public DateTime EventDate { get; set; }

        [Required]
        [Column("location")]
        public string Location { get; set; } = string.Empty;

        [Required]
        [Column("latitude", TypeName = "decimal(9,6)")]
        public decimal Latitude { get; set; }

        [Required]
        [Column("longitude", TypeName = "decimal(9,6)")]
        public decimal Longitude { get; set; }

        [Required]
        [Column("title")]
        [StringLength(50)]
        public string Title { get; set; } = string.Empty;

        [Required]
        [Column("description")]
        public string Description { get; set; } = string.Empty;

        // temizlik, kiyi, agaclandirma, egitim, diger
        [Required]
        [Column("event_type")]
        [StringLength(30)]
        public string EventType { get; set; } = "diger";

        [Required]
        [Column("created_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime CreatedAt { get; set; }

        [Required]
        [Column("is_completed")]
        public bool IsCompleted { get; set; }

        [Required]
        [Column("created_by")]
        public int CreatedBy { get; set; }

        [ForeignKey("CreatedBy")]
        public virtual User? Creator { get; set; }

        // Etkinlik bir kuruluş adına düzenlendiyse (belediye, STK, şirket); kişisel etkinliklerde boş
        [Column("organization_id")]
        public int? OrganizationId { get; set; }

        [ForeignKey("OrganizationId")]
        public virtual Organization? Organization { get; set; }

        // Organizatörün seçtiği önce/sonra vitrin çifti. Medya silinirse ya da etkinlikten
        // çıkarılırsa ilgili alan boşaltılır (yabancı anahtar yok; silme zincirini engellememek için).
        [Column("showcase_before_media_id")]
        public int? ShowcaseBeforeMediaId { get; set; }

        [Column("showcase_after_media_id")]
        public int? ShowcaseAfterMediaId { get; set; }

        public virtual ICollection<Media> MediaList { get; set; } = new List<Media>();
        public virtual ICollection<EventParticipants> Participants { get; set; } = new List<EventParticipants>();
        public virtual ICollection<EventComments> Comments { get; set; } = new List<EventComments>();
    }
} 