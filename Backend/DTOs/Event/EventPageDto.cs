using System;
using System.Collections.Generic;

namespace reLeaf.DTOs.Event
{
    /// <summary>
    /// Etkinlik listesi kartında gösterilen alanlar. Açıklama, katılımcılar ve fotoğrafların
    /// tamamı liste için gereksizdir; detay isteğinde gelir.
    /// </summary>
    public class EventSummaryDto
    {
        public int EventId { get; set; }
        public DateTime EventDate { get; set; }
        public string Title { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
        public string EventType { get; set; } = string.Empty;
        public bool IsCompleted { get; set; }
        public int ParticipantCount { get; set; }
        public string? CoverPath { get; set; }
    }

    public class EventPageDto
    {
        public List<EventSummaryDto> Items { get; set; } = new();
        public bool HasMore { get; set; }
    }

    /// <summary>Ana sayfadaki önce/sonra karşılaştırması</summary>
    public class EventComparisonDto
    {
        public int EventId { get; set; }
        public string Title { get; set; } = string.Empty;
        public int ParticipantCount { get; set; }
        public string BeforePath { get; set; } = string.Empty;
        public string AfterPath { get; set; } = string.Empty;
    }

    public class EventCountDto
    {
        public int Count { get; set; }
    }
}
