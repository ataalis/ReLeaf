// Kullanıcı Veritabanı Modeli 
using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace reLeaf.Models
{
    [Table("Users", Schema = "dbo")]
    public class User
    {
        // Silinmiş ama tamamlanmış etkinlikleri kalan hesapların kimliksiz e-posta uzantısı
        public const string DeletedEmailSuffix = "@deleted.invalid";

        [Key]
        [Column("user_id")]
        public int UserId { get; set; }

        [Required]
        [Column("name")]
        [StringLength(50)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [Column("surname")]
        [StringLength(50)]
        public string Surname { get; set; } = string.Empty;

        [Required]
        [Column("email")]
        [StringLength(50)]
        [EmailAddress]
        // Entity olarak serileştirilirken e-posta dışarı verilmez; gereken yerde
        // (giriş yanıtı, kişinin kendi profili) açıkça yanıta eklenir.
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public string Email { get; set; } = string.Empty;

        // Kişi, adresine gelen bağlantıyla e-postasını doğruladığında dolar. Doğrulanmamış hesap
        // kuruluş açamaz ve platform yöneticisi sayılmaz.
        [Column("email_verified_at")]
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public DateTime? EmailVerifiedAt { get; set; }

        // Oturum token'ına yazılır. Şifre değişince artar, eski sürümü taşıyan oturumlar kapanır.
        [Required]
        [Column("session_version")]
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public int SessionVersion { get; set; }

        [Required]
        [Column("password")]
        [StringLength(200)]
        // Şifre hash'i hiçbir API yanıtında yer almamalı.
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public string PasswordHash { get; set; } = string.Empty;

        [Required]
        [Column("created_at")]
        [DatabaseGenerated(DatabaseGeneratedOption.Computed)]
        public DateTime CreatedAt { get; set; }

        [Column("profile_media_id")]
        public int? ProfileMediaId { get; set; }

        [ForeignKey("ProfileMediaId")]
        public virtual Media? ProfileMedia { get; set; }
        
        // Biyografi ve şehir yalnızca kişinin kendi profil yanıtına açıkça eklenir.
        [Column("bio")]
        [StringLength(300)]
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public string? Bio { get; set; }

        [Column("city")]
        [StringLength(50)]
        [Newtonsoft.Json.JsonIgnore]
        [System.Text.Json.Serialization.JsonIgnore]
        public string? City { get; set; }

        // Profil resmi için dosya yolu (veritabanında karşılığı olmayabilir)
        [NotMapped]
        public string? ProfileImage { get; set; }
    }
} 