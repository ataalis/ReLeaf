using System;
using System.Collections.Generic;
using reLeaf.DTOs.User;

namespace reLeaf.DTOs.Comment
{
    public class EventCommentDto
    {
        public int CommentId { get; set; }
        public int EventId { get; set; }
        public UserResponseDto User { get; set; } = new();
        public string CommentContent { get; set; } = string.Empty;
        public DateTime CommentedAt { get; set; }
        public List<CommentReactionDto> Reactions { get; set; } = new();
        public int ReactionCount { get; set; }
    }
} 