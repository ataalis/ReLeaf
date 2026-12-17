using System;
using System.ComponentModel.DataAnnotations;

namespace reLeaf.DTOs.Event
{
    /// <summary>
    /// Etkinlik oluşturma ve düzenleme isteği. Yalnızca kullanıcının değiştirebileceği
    /// alanları içerir; sahip, tamamlanma durumu, fotoğraf ve katılımcılar bu yoldan değişmez.
    /// </summary>
    public class EventWriteRequest
    {
        [Required]
        [StringLength(50)]
        public string Title { get; set; } = string.Empty;

        [Required]
        [StringLength(5000)]
        public string Description { get; set; } = string.Empty;

        [Required]
        [StringLength(500)]
        public string Location { get; set; } = string.Empty;

        [Required]
        public DateTime? EventDate { get; set; }

        [Required]
        [Range(-90, 90)]
        public decimal? Latitude { get; set; }

        [Required]
        [Range(-180, 180)]
        public decimal? Longitude { get; set; }

        [RegularExpression("^(temizlik|kiyi|agaclandirma|egitim|diger)$", ErrorMessage = "Geçersiz etkinlik türü.")]
        public string EventType { get; set; } = "diger";

        // Etkinlik bir kuruluş adına düzenleniyorsa kuruluşun kimliği. İstek sahibi o kuruluşun
        // yöneticisi olmalıdır; boş bırakılırsa etkinlik kişiseldir.
        public int? OrganizationId { get; set; }
    }
}
