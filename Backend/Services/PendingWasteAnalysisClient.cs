using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Logging;

namespace reLeaf.Services
{
    public class PendingWasteAnalysisClient : IWasteAnalysisClient
    {
        private readonly ILogger<PendingWasteAnalysisClient> _logger;

        public PendingWasteAnalysisClient(ILogger<PendingWasteAnalysisClient> logger)
        {
            _logger = logger;
        }

        public Task RequestAnalysisAsync(int observationId, string filePath, CancellationToken cancellationToken = default)
        {
            _logger.LogInformation(
                "Atık analizi henüz bağlı değil. Gözlem {ObservationId} Pending bırakıldı.",
                observationId);
            return Task.CompletedTask;
        }
    }
}
