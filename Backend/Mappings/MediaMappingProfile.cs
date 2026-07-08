using AutoMapper;
using reLeaf.Models;
using reLeaf.DTOs.Media;

namespace reLeaf.Mappings
{
    public class MediaMappingProfile : Profile
    {
        public MediaMappingProfile()
        {
            CreateMap<Media, MediaResponseDto>();
        }
    }
} 