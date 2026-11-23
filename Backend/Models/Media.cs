// Medya Veritabanı Modeli 
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace reLeaf.Models
{
    [Table("Media", Schema = "dbo")]
    public class Media
    {
        [Key]
        [Column("media_id")]
        public int MediaId { get; set; }

        [Required]
        [Column("user_id")]
        public int UserId { get; set; }

        [Column("event_id")]
        public int? EventId { get; set; }

        [Required]
        [Column("file_path")]
        public string FilePath { get; set; } = string.Empty;

        [Column("media_type")]
        public string? MediaType { get; set; }

        [Required]
        [Column("uploaded_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime UploadedAt { get; set; }

        [ForeignKey("UserId")]
        [JsonIgnore]
        public virtual User? User { get; set; }

        [ForeignKey("EventId")]
        [JsonIgnore]
        public virtual Events? Event { get; set; }
    }
} 