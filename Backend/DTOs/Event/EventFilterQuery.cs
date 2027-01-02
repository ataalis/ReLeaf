using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;

namespace reLeaf.DTOs.Event
{
    /// <summary>
    /// Etkinlik listesinin isteğe bağlı filtreleri. Boş bırakılan alan listeyi daraltmaz.
    /// </summary>
    public class EventFilterQuery : IValidatableObject
    {
        // EventWriteRequest.EventType ile aynı türler
        private static readonly string[] KnownTypes = { "temizlik", "kiyi", "agaclandirma", "egitim", "diger" };

        /// <summary>Seçilen türlerden herhangi biri (types=kiyi&amp;types=egitim)</summary>
        public List<string> Types { get; set; } = new();

        /// <summary>Bu tarihte ya da sonrasında</summary>
        public DateTime? From { get; set; }

        /// <summary>Bu tarihten önce</summary>
        public DateTime? To { get; set; }

        [Range(-90, 90, ErrorMessage = "Geçersiz enlem.")]
        public double? Latitude { get; set; }

        [Range(-180, 180, ErrorMessage = "Geçersiz boylam.")]
        public double? Longitude { get; set; }

        /// <summary>Verilen konuma en fazla uzaklık (kuş uçuşu, km)</summary>
        [Range(1, 500, ErrorMessage = "Uzaklık 1 ile 500 km arasında olmalı.")]
        public double? RadiusKm { get; set; }

        public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
        {
            if (Types.Any(type => !KnownTypes.Contains(type)))
            {
                yield return new ValidationResult("Geçersiz etkinlik türü.", new[] { nameof(Types) });
            }
            if ((Latitude == null) != (RadiusKm == null) || (Longitude == null) != (RadiusKm == null))
            {
                yield return new ValidationResult(
                    "Uzaklık filtresi için enlem, boylam ve uzaklık birlikte verilmeli.", new[] { nameof(RadiusKm) });
            }
        }
    }
}
