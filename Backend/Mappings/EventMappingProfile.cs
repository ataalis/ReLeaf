using AutoMapper;
using reLeaf.Models;
using reLeaf.DTOs.Event;

namespace reLeaf.Mappings
{
    public class EventMappingProfile : Profile
    {
        public EventMappingProfile()
        {
            CreateMap<Events, EventResponseDto>()
                .ForMember(dest => dest.ParticipantCount,
                    opt => opt.MapFrom(src => src.Participants != null ? src.Participants.Count : 0))
                .ForMember(dest => dest.PointCount,
                    opt => opt.MapFrom(src => src.Participants != null ? src.Participants.Count : 0));

            CreateMap<EventCreateDto, Events>();

            CreateMap<EventParticipants, EventParticipantDto>();

            CreateMap<EventPoints, EventPointDto>();
        }
    }
} 