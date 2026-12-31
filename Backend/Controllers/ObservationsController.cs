using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using reLeaf.DTOs.Observation;
using reLeaf.Services;

namespace reLeaf.Controllers
{
    [ApiController]
    [Authorize]
    [Route("api/observations")]
    public class ObservationsController : ControllerBase
    {
        private readonly IObservationService _observationService;
        private readonly ILogger<ObservationsController> _logger;

        public ObservationsController(
            IObservationService observationService,
            ILogger<ObservationsController> logger)
        {
            _observationService = observationService;
            _logger = logger;
        }

        [HttpPost]
        [RequestSizeLimit(6 * 1024 * 1024)]
        public async Task<ActionResult<ObservationResponseDto>> Create(
            IFormFile file,
            [FromForm] decimal latitude,
            [FromForm] decimal longitude,
            [FromForm] DateTime capturedAt,
            [FromForm] decimal? accuracyMeters,
            [FromForm] int? eventId,
            [FromForm] int? wasteAmount)
        {
            var userId = GetUserId();
            if (userId == null)
            {
                return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
            }

            try
            {
                var created = await _observationService.CreateAsync(
                    userId.Value, file, latitude, longitude, capturedAt, accuracyMeters, eventId, wasteAmount);
                return CreatedAtAction(nameof(GetById), new { id = created.ObservationId }, created);
            }
            catch (ArgumentException ex)
            {
                return BadRequest(new { message = ex.Message });
            }
            catch (KeyNotFoundException ex)
            {
                return NotFound(new { message = ex.Message });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Gözlem oluşturulamadı");
                return StatusCode(StatusCodes.Status500InternalServerError,
                    new { message = "Gözlem kaydedilemedi. Lütfen daha sonra tekrar deneyin." });
            }
        }

        [HttpGet("mine")]
        public async Task<ActionResult<IReadOnlyList<ObservationResponseDto>>> GetMine()
        {
            var userId = GetUserId();
            if (userId == null)
            {
                return Unauthorized(new { message = "Kullanıcı kimliği bulunamadı. Lütfen tekrar giriş yapın." });
            }

            var items = await _observationService.GetMineAsync(userId.Value);
            return Ok(items);
        }

        [HttpGet("{id:int}")]
        public async Task<ActionResult<ObservationResponseDto>> GetById(int id)
        {
            var item = await _observationService.GetByIdAsync(id);
            if (item == null)
            {
                return NotFound(new { message = $"ID: {id} ile gözlem bulunamadı." });
            }

            return Ok(item);
        }

        [HttpGet]
        public async Task<ActionResult<IReadOnlyList<ObservationResponseDto>>> GetForMap(
            [FromQuery] decimal? minLat,
            [FromQuery] decimal? maxLat,
            [FromQuery] decimal? minLng,
            [FromQuery] decimal? maxLng)
        {
            var hasAny = minLat.HasValue || maxLat.HasValue || minLng.HasValue || maxLng.HasValue;
            var hasAll = minLat.HasValue && maxLat.HasValue && minLng.HasValue && maxLng.HasValue;
            if (hasAny && !hasAll)
            {
                return BadRequest(new { message = "Harita sınırı için minLat, maxLat, minLng ve maxLng birlikte gönderilmeli." });
            }

            var items = await _observationService.GetInBoundsAsync(minLat, maxLat, minLng, maxLng);
            return Ok(items);
        }

        private int? GetUserId()
        {
            var userIdStr = User.FindFirst("UserId")?.Value;
            if (string.IsNullOrEmpty(userIdStr) || !int.TryParse(userIdStr, out var userId))
            {
                return null;
            }

            return userId;
        }
    }
}
