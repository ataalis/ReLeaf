using System;
using reLeaf.DTOs.User;

namespace reLeaf.DTOs.Event
{
    public class EventPointDto
    {
        public int PointId { get; set; }
        public int EventId { get; set; }
        public UserResponseDto User { get; set; } = new();
        public int PointsEarned { get; set; }
        public DateTime EarnedAt { get; set; }
    }
} 