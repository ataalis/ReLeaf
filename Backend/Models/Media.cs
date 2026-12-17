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

        // Etkinlik fotoğraflarında: before (önce), after (sonra) ya da general (genel).
        // Profil fotoğraflarında yükleme sırasında verilen tür.
        [Column("media_type")]
        public string? MediaType { get; set; }

        public const string PhaseBefore = "before";
        public const string PhaseAfter = "after";
        public const string PhaseGeneral = "general";

        public static bool IsValidPhase(string? phase) =>
            phase == PhaseBefore || phase == PhaseAfter || phase == PhaseGeneral;

        [Required]
        [Column("uploaded_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime UploadedAt { get; set; }

        // Uygulama Newtonsoft.Json kullandığı için System.Text.Json özniteliği tek başına
        // etkisizdir; ikisi birlikte konur. Böylece ilişkili User/Event ne yanıtta
        // döner ne de istek gövdesinden bağlanabilir.
        [ForeignKey("UserId")]
        [JsonIgnore]
        [Newtonsoft.Json.JsonIgnore]
        public virtual User? User { get; set; }

        [ForeignKey("EventId")]
        [JsonIgnore]
        [Newtonsoft.Json.JsonIgnore]
        public virtual Events? Event { get; set; }
    }
} 