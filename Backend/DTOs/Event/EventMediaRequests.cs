namespace reLeaf.DTOs.Event
{
    /// <summary>
    /// Etkinlik fotoğrafının etiketi: before (önce), after (sonra) ya da general (genel).
    /// </summary>
    public class MediaPhaseRequest
    {
        public string? Phase { get; set; }
    }

    /// <summary>
    /// Etkinliğin önce/sonra vitrin çifti. Boş bırakılan taraf vitrinden kaldırılır.
    /// </summary>
    public class ShowcaseRequest
    {
        public int? BeforeMediaId { get; set; }
        public int? AfterMediaId { get; set; }
    }
}
