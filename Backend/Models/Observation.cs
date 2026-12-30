using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace reLeaf.Models
{
    [Table("Observations", Schema = "dbo")]
    public class Observation
    {
        [Key]
        [Column("observation_id")]
        public int ObservationId { get; set; }

        [Required]
        [Column("user_id")]
        public int UserId { get; set; }

        [Column("event_id")]
        public int? EventId { get; set; }

        [Required]
        [Column("file_path")]
        public string FilePath { get; set; } = string.Empty;

        [Column("media_type")]
        [StringLength(50)]
        public string MediaType { get; set; } = "image/jpeg";

        [Required]
        [Column("latitude", TypeName = "decimal(9,6)")]
        public decimal Latitude { get; set; }

        [Required]
        [Column("longitude", TypeName = "decimal(9,6)")]
        public decimal Longitude { get; set; }

        [Column("accuracy_meters", TypeName = "decimal(8,2)")]
        public decimal? AccuracyMeters { get; set; }

        /// <summary>Bildirenin seçtiği kirlilik miktarı: 1 az, 2 orta, 3 çok. Bilinmiyorsa null.</summary>
        [Column("waste_amount")]
        public byte? WasteAmount { get; set; }

        [Required]
        [Column("captured_at")]
        public DateTime CapturedAt { get; set; }

        [Required]
        [Column("uploaded_at")]
        public DateTime UploadedAt { get; set; }

        [Required]
        [Column("analysis_status")]
        [StringLength(20)]
        public string AnalysisStatus { get; set; } = ObservationAnalysisStatus.Pending;

        [ForeignKey(nameof(UserId))]
        [JsonIgnore]
        public virtual User? User { get; set; }

        [ForeignKey(nameof(EventId))]
        [JsonIgnore]
        public virtual Events? Event { get; set; }
    }

    public static class ObservationAnalysisStatus
    {
        public const string Pending = "Pending";
        public const string Completed = "Completed";
        public const string Failed = "Failed";
    }
}
