using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using reLeaf.Data;
using reLeaf.DTOs.Observation;
using reLeaf.Models;

namespace reLeaf.Services
{
    public class ObservationService : IObservationService
    {
        private const int MapResultLimit = 500;

        private readonly ApplicationDbContext _context;
        private readonly IWasteAnalysisClient _analysisClient;
        private readonly ILogger<ObservationService> _logger;

        public ObservationService(
            ApplicationDbContext context,
            IWasteAnalysisClient analysisClient,
            ILogger<ObservationService> logger)
        {
            _context = context;
            _analysisClient = analysisClient;
            _logger = logger;
        }

        public async Task<ObservationResponseDto> CreateAsync(
            int userId,
            IFormFile file,
            decimal latitude,
            decimal longitude,
            DateTime capturedAt,
            decimal? accuracyMeters,
            int? eventId,
            int? wasteAmount)
        {
            if (latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180)
            {
                throw new ArgumentException("Konum koordinatları geçersiz.");
            }

            if (wasteAmount is < 1 or > 3)
            {
                throw new ArgumentException("Kirlilik miktarı geçersiz.");
            }

            if (capturedAt == default)
            {
                throw new ArgumentException("Çekim zamanı gerekli.");
            }

            var userExists = await _context.Users.AnyAsync(u => u.UserId == userId);
            if (!userExists)
            {
                throw new KeyNotFoundException("Kullanıcı bulunamadı.");
            }

            if (eventId.HasValue)
            {
                var eventExists = await _context.Events.AnyAsync(e => e.EventId == eventId.Value);
                if (!eventExists)
                {
                    throw new KeyNotFoundException("Etkinlik bulunamadı.");
                }
            }

            var now = DateTime.UtcNow;
            var publicPath = await UploadStorage.SaveImageAsync(file, $"observations/{now:yyyy}/{now:MM}");

            var observation = new Observation
            {
                UserId = userId,
                EventId = eventId,
                FilePath = publicPath,
                MediaType = publicPath.EndsWith(".png", StringComparison.Ordinal) ? "image/png"
                    : publicPath.EndsWith(".gif", StringComparison.Ordinal) ? "image/gif" : "image/jpeg",
                Latitude = latitude,
                Longitude = longitude,
                AccuracyMeters = accuracyMeters,
                WasteAmount = (byte?)wasteAmount,
                CapturedAt = DateTime.SpecifyKind(capturedAt, DateTimeKind.Utc),
                UploadedAt = now,
                AnalysisStatus = ObservationAnalysisStatus.Pending
            };

            try
            {
                _context.Observations.Add(observation);
                await _context.SaveChangesAsync();
            }
            catch
            {
                UploadStorage.Delete(publicPath);
                throw;
            }

            try
            {
                await _analysisClient.RequestAnalysisAsync(observation.ObservationId, observation.FilePath);
            }
            catch (Exception ex)
            {
                _logger.LogWarning(ex, "Analiz isteği gönderilemedi. Gözlem {ObservationId} Pending kaldı.", observation.ObservationId);
            }

            return ToDto(observation);
        }

        public async Task<ObservationResponseDto?> GetByIdAsync(int id)
        {
            var observation = await _context.Observations.AsNoTracking()
                .FirstOrDefaultAsync(o => o.ObservationId == id);
            return observation == null ? null : ToDto(observation);
        }

        public async Task<IReadOnlyList<ObservationResponseDto>> GetMineAsync(int userId)
        {
            var items = await _context.Observations.AsNoTracking()
                .Where(o => o.UserId == userId)
                .OrderByDescending(o => o.CapturedAt)
                .ToListAsync();
            return items.Select(ToDto).ToList();
        }

        public async Task<IReadOnlyList<ObservationResponseDto>> GetInBoundsAsync(
            decimal? minLat,
            decimal? maxLat,
            decimal? minLng,
            decimal? maxLng)
        {
            var query = _context.Observations.AsNoTracking().AsQueryable();

            if (minLat.HasValue && maxLat.HasValue && minLng.HasValue && maxLng.HasValue)
            {
                query = query.Where(o =>
                    o.Latitude >= minLat.Value &&
                    o.Latitude <= maxLat.Value &&
                    o.Longitude >= minLng.Value &&
                    o.Longitude <= maxLng.Value);
            }

            var items = await query
                .OrderByDescending(o => o.CapturedAt)
                .Take(MapResultLimit)
                .ToListAsync();

            return items.Select(ToDto).ToList();
        }

        private static ObservationResponseDto ToDto(Observation observation)
        {
            return new ObservationResponseDto
            {
                ObservationId = observation.ObservationId,
                UserId = observation.UserId,
                EventId = observation.EventId,
                FilePath = observation.FilePath,
                MediaType = observation.MediaType,
                Latitude = observation.Latitude,
                Longitude = observation.Longitude,
                AccuracyMeters = observation.AccuracyMeters,
                WasteAmount = observation.WasteAmount,
                CapturedAt = observation.CapturedAt,
                UploadedAt = observation.UploadedAt,
                AnalysisStatus = observation.AnalysisStatus
            };
        }
    }
}
