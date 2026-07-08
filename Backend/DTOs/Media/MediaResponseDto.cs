using System;

namespace reLeaf.DTOs.Media
{
    public class MediaResponseDto
    {
        public int MediaId { get; set; }
        public int EventId { get; set; }
        public int UserId { get; set; }
        public string FilePath { get; set; }
        public string MediaType { get; set; }
        public DateTime UploadedAt { get; set; }
    }
} 