using System;

namespace reLeaf.DTOs.Observation
{
    public class ObservationResponseDto
    {
        public int ObservationId { get; set; }
        public int UserId { get; set; }
        public int? EventId { get; set; }
        public string FilePath { get; set; } = string.Empty;
        public string MediaType { get; set; } = string.Empty;
        public decimal Latitude { get; set; }
        public decimal Longitude { get; set; }
        public decimal? AccuracyMeters { get; set; }
        /// <summary>1 az, 2 orta, 3 çok; bilinmiyorsa null.</summary>
        public byte? WasteAmount { get; set; }
        public DateTime CapturedAt { get; set; }
        public DateTime UploadedAt { get; set; }
        public string AnalysisStatus { get; set; } = string.Empty;
    }
}
