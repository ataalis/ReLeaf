using System;
using reLeaf.DTOs.User;

namespace reLeaf.DTOs.Event
{
    public class EventParticipantDto
    {
        public int EventId { get; set; }
        public UserResponseDto User { get; set; } = new();
        public DateTime JoinedAt { get; set; }
    }
} 