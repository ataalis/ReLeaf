using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using reLeaf.DTOs.Observation;

namespace reLeaf.Services
{
    public interface IObservationService
    {
        Task<ObservationResponseDto> CreateAsync(
            int userId,
            IFormFile file,
            decimal latitude,
            decimal longitude,
            DateTime capturedAt,
            decimal? accuracyMeters,
            int? eventId,
            int? wasteAmount);

        Task<ObservationResponseDto?> GetByIdAsync(int id);

        Task<IReadOnlyList<ObservationResponseDto>> GetMineAsync(int userId);

        Task<IReadOnlyList<ObservationResponseDto>> GetInBoundsAsync(
            decimal? minLat,
            decimal? maxLat,
            decimal? minLng,
            decimal? maxLng);
    }
}
