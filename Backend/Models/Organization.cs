// Kuruluş Veritabanı Modeli: belediye, sivil toplum kuruluşu, şirket...
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace reLeaf.Models
{
    [Table("Organizations", Schema = "dbo")]
    public class Organization
    {
        // Geçerli kuruluş türleri (veritabanında bu sabit anahtarlar saklanır, arayüz çevirir)
        public const string TypePattern = "^(municipality|ngo|company|other)$";

        [Key]
        [Column("organization_id")]
        public int OrganizationId { get; set; }

        [Required]
        [Column("name")]
        [StringLength(100)]
        public string Name { get; set; } = string.Empty;

        // Herkese açık adres: /org/<slug>
        [Required]
        [Column("slug")]
        [StringLength(80)]
        public string Slug { get; set; } = string.Empty;

        // municipality, ngo, company, other
        [Required]
        [Column("type")]
        [StringLength(20)]
        public string Type { get; set; } = "other";

        [Column("description")]
        [StringLength(2000)]
        public string? Description { get; set; }

        [Column("website")]
        [StringLength(200)]
        public string? Website { get; set; }

        // ISO 3166-1 alfa-2 ülke kodu (TR, US, NL...)
        [Column("country_code")]
        [StringLength(2)]
        public string? CountryCode { get; set; }

        [Column("city")]
        [StringLength(80)]
        public string? City { get; set; }

        // Platform yöneticisinin onayı. Onaylanana kadar kuruluş herkese açık sayfalarda görünmez.
        [Required]
        [Column("is_verified")]
        public bool IsVerified { get; set; }

        [Column("verified_at")]
        public DateTime? VerifiedAt { get; set; }

        // Onay sürecinin bilgileri. Kuruluş, etkinliklerle birlikte herkese açık yanıtlarda da yer
        // aldığı için bu alanlar entity olarak serileştirilmez; yetkili kişiye DTO ile verilir.

        // Başvuranın kuruluşla ilişkisini ve kanıtını anlattığı not
        [Column("application_note")]
        [StringLength(1000)]
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public string? ApplicationNote { get; set; }

        // Kuruluşun kurumsal adresi (isteğe bağlı); başvuran bağlantıyı açınca doğrulanır
        [Column("official_email")]
        [StringLength(100)]
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public string? OfficialEmail { get; set; }

        [Column("official_email_verified_at")]
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public DateTime? OfficialEmailVerifiedAt { get; set; }

        // Reddedildiyse dolu; başvuran bilgileri düzeltip kaydedince temizlenir ve yeniden onay bekler
        [Column("rejected_at")]
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public DateTime? RejectedAt { get; set; }

        [Column("rejection_reason")]
        [StringLength(500)]
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public string? RejectionReason { get; set; }

        // Kuruluşu ilk oluşturan kullanıcı (yalnızca kayıt amaçlı; hesap silinse de kuruluş kalır)
        [Required]
        [Column("created_by")]
        public int CreatedBy { get; set; }

        [Required]
        [Column("created_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime CreatedAt { get; set; }
    }
}
