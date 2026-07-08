using System;

namespace reLeaf.DTOs.Comment
{
    public class CommentReactionDto
    {
        public int ReactionId { get; set; }
        public int CommentId { get; set; }
        public int UserId { get; set; }
        public bool IsLiked { get; set; }
        public DateTime ReactedAt { get; set; }
    }
} 