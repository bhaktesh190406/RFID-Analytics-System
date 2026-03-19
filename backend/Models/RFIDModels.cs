using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace RFIDMonitoring.Models
{
    /// <summary>
    /// Main RFID data container
    /// </summary>
    public class RFIDData
    {
        [JsonPropertyName("lastUpdated")]
        public DateTime LastUpdated { get; set; }

        [JsonPropertyName("totalTags")]
        public int TotalTags { get; set; }

        [JsonPropertyName("totalReads")]
        public int TotalReads { get; set; }

        [JsonPropertyName("tags")]
        public List<RFIDTag> Tags { get; set; } = new List<RFIDTag>();
    }

    /// <summary>
    /// Individual RFID tag information
    /// </summary>
    public class RFIDTag
    {
        [JsonPropertyName("tagId")]
        public string TagId { get; set; }

        [JsonPropertyName("totalDetections")]
        public int TotalDetections { get; set; }

        [JsonPropertyName("firstDetected")]
        public DateTime FirstDetected { get; set; }

        [JsonPropertyName("lastDetected")]
        public DateTime LastDetected { get; set; }

        [JsonPropertyName("reads")]
        public List<RFIDRead> Reads { get; set; } = new List<RFIDRead>();

        // Computed properties
        [JsonIgnore]
        public double AverageRSSI
        {
            get
            {
                if (Reads == null || Reads.Count == 0) return 0;
                return Reads.Average(r => ParseRSSI(r.Rssi));
            }
        }

        [JsonIgnore]
        public double DurationSeconds
        {
            get => (LastDetected - FirstDetected).TotalSeconds;
        }

        [JsonIgnore]
        public double ReadsPerSecond
        {
            get => TotalDetections / Math.Max(DurationSeconds, 1);
        }

        [JsonIgnore]
        public string SignalStrength
        {
            get
            {
                var avgRSSI = AverageRSSI;
                if (avgRSSI > -50) return "Excellent";
                if (avgRSSI > -60) return "Good";
                if (avgRSSI > -70) return "Fair";
                return "Weak";
            }
        }

        private int ParseRSSI(string rssi)
        {
            return int.Parse(rssi.Replace("dBm", ""));
        }
    }

    /// <summary>
    /// Individual RFID read event
    /// </summary>
    public class RFIDRead
    {
        [JsonPropertyName("timestamp")]
        public DateTime Timestamp { get; set; }

        [JsonPropertyName("rssi")]
        public string Rssi { get; set; }

        [JsonIgnore]
        public int RssiValue
        {
            get => int.Parse(Rssi.Replace("dBm", ""));
        }
    }

    /// <summary>
    /// Statistics DTO for frontend
    /// </summary>
    public class RFIDStatistics
    {
        public int TotalTags { get; set; }
        public int TotalReads { get; set; }
        public double AverageReadsPerTag { get; set; }
        public int ActiveTags { get; set; }
        public DateTime LastUpdated { get; set; }
        public List<TagStatistic> TagStats { get; set; }
    }

    public class TagStatistic
    {
        public string TagId { get; set; }
        public int TotalDetections { get; set; }
        public double AverageRSSI { get; set; }
        public int MinRSSI { get; set; }
        public int MaxRSSI { get; set; }
        public DateTime FirstDetected { get; set; }
        public DateTime LastDetected { get; set; }
        public double DurationSeconds { get; set; }
        public double ReadsPerSecond { get; set; }
        public string SignalStrength { get; set; }
    }
}
