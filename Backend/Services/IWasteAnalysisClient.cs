using System.Threading;
using System.Threading.Tasks;

namespace reLeaf.Services
{
    /// <summary>
    /// Atık analizi servisi. Gerçek model bağlanana kadar kayıt Pending kalır.
    /// </summary>
    public interface IWasteAnalysisClient
    {
        Task RequestAnalysisAsync(int observationId, string filePath, CancellationToken cancellationToken = default);
    }
}
