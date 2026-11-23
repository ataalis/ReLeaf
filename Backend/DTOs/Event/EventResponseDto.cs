using System;
using System.Collections.Generic;
using reLeaf.DTOs.Media;
using reLeaf.DTOs.User;
using reLeaf.DTOs.Comment;

namespace reLeaf.DTOs.Event
{
    public class EventResponseDto
    {
        public int EventId { get; set; }
        public DateTime EventDate { get; set; }
        public string Location { get; set; } = string.Empty;
        public decimal Latitude { get; set; }
        public decimal Longitude { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public DateTime CreatedAt { get; set; }
        public bool IsCompleted { get; set; }
        public List<MediaResponseDto> MediaList { get; set; } = new();
        public List<EventParticipantDto> Participants { get; set; } = new();
        public List<EventCommentDto> Comments { get; set; } = new();
        public int ParticipantCount { get; set; }
        public int PointCount { get; set; }
    }
} 