using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;

namespace reLeaf.DTOs.Organization
{
    /// <summary>Kuruluş oluşturma ve düzenleme isteği</summary>
    public class OrganizationWriteRequest
    {
        [Required]
        [StringLength(100, MinimumLength = 2)]
        public string Name { get; set; } = string.Empty;

        [Required]
        [RegularExpression(reLeaf.Models.Organization.TypePattern, ErrorMessage = "Geçersiz kuruluş türü.")]
        public string Type { get; set; } = "other";

        [StringLength(2000)]
        public string? Description { get; set; }

        [StringLength(200)]
        [Url]
        public string? Website { get; set; }

        [RegularExpression("^[A-Za-z]{2}$", ErrorMessage = "Ülke kodu iki harfli olmalıdır (ör. TR).")]
        public string? CountryCode { get; set; }

        [StringLength(80)]
        public string? City { get; set; }
    }

    /// <summary>Kuruluşa yönetici ekleme isteği (kayıtlı bir kullanıcının e-postasıyla)</summary>
    public class OrganizationMemberRequest
    {
        [Required]
        [EmailAddress]
        [StringLength(50)]
        public string Email { get; set; } = string.Empty;

        [RegularExpression("^(owner|admin)$")]
        public string Role { get; set; } = reLeaf.Models.OrganizationMember.RoleAdmin;
    }

    /// <summary>Onay verme ya da kaldırma isteği (yalnızca platform yöneticileri)</summary>
    public class OrganizationVerificationRequest
    {
        public bool IsVerified { get; set; }
    }

    /// <summary>Listelerde ve etkinlik kartlarında görünen kısa kuruluş bilgisi</summary>
    public class OrganizationSummaryDto
    {
        public int OrganizationId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string Type { get; set; } = "other";
        public string? CountryCode { get; set; }
        public string? City { get; set; }
        public bool IsVerified { get; set; }
        public int EventCount { get; set; }
        public int UpcomingEventCount { get; set; }
    }

    public class OrganizationMemberDto
    {
        public int UserId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Surname { get; set; } = string.Empty;
        public string Role { get; set; } = string.Empty;
        public DateTime JoinedAt { get; set; }
    }

    public class OrganizationStatsDto
    {
        public int EventCount { get; set; }
        public int CompletedEventCount { get; set; }
        public int UpcomingEventCount { get; set; }
        // Kuruluşun etkinliklerine yapılan toplam katılım
        public int ParticipationCount { get; set; }
    }

    /// <summary>Kuruluş sayfasının tüm bilgisi</summary>
    public class OrganizationDetailDto : OrganizationSummaryDto
    {
        public string? Description { get; set; }
        public string? Website { get; set; }
        public DateTime? VerifiedAt { get; set; }
        public DateTime CreatedAt { get; set; }
        public OrganizationStatsDto Stats { get; set; } = new();
        public List<OrganizationMemberDto> Members { get; set; } = new();
        // İstek sahibinin bu kuruluştaki rolü (owner, admin) ya da null
        public string? MyRole { get; set; }
    }

    /// <summary>Onay bekleyen kuruluş</summary>
    public class PendingOrganizationDto
    {
        public int OrganizationId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string Type { get; set; } = "other";
        public string? CountryCode { get; set; }
        public string? City { get; set; }
        public DateTime CreatedAt { get; set; }
        public string? CreatedByName { get; set; }
    }

    public class PendingOrganizationsDto
    {
        // İstek sahibi platform yöneticisiyse true: liste herkesin başvurularını içerir
        public bool CanApprove { get; set; }
        public List<PendingOrganizationDto> Items { get; set; } = new();
    }

    /// <summary>Kişinin yöneticisi olduğu kuruluşlar (etkinlik formundaki seçim için)</summary>
    public class MyOrganizationDto
    {
        public int OrganizationId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Slug { get; set; } = string.Empty;
        public string Type { get; set; } = "other";
        public bool IsVerified { get; set; }
        public string Role { get; set; } = string.Empty;
    }
}
