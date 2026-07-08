using AutoMapper;
using reLeaf.Models;
using reLeaf.DTOs.Badge;

namespace reLeaf.Mappings
{
    public class BadgeMappingProfile : Profile
    {
        public BadgeMappingProfile()
        {
            CreateMap<Badges, BadgeResponseDto>();
        }
    }
} 