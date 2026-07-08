using AutoMapper;
using reLeaf.Models;
using reLeaf.DTOs.Comment;

namespace reLeaf.Mappings
{
    public class CommentMappingProfile : Profile
    {
        public CommentMappingProfile()
        {
            CreateMap<EventComments, EventCommentDto>()
                .ForMember(dest => dest.ReactionCount,
                    opt => opt.MapFrom(src => src.Reactions != null ? src.Reactions.Count : 0));

            CreateMap<EventCommentReactions, CommentReactionDto>();
        }
    }
} 