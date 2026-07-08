using System.Collections.Generic;
using reLeaf.DTOs.Badge;

namespace reLeaf.DTOs.User
{
    public class UserResponseDto
    {
        public int UserId { get; set; }
        public string Name { get; set; } = string.Empty;
        public string Surname { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string ProfileImageUrl { get; set; } = string.Empty;
        public List<BadgeResponseDto>? Badges { get; set; }
    }
} 