using Microsoft.AspNetCore.Mvc;
using RFIDMonitoring.Models;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;

namespace RFIDMonitoring.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class RFIDController : ControllerBase
    {
        private readonly ILogger<RFIDController> _logger;
        private readonly string _dataPath = "rfid_data"; // Path to your RFID data files

        public RFIDController(ILogger<RFIDController> logger)
        {
            _logger = logger;
        }

        /// <summary>
        /// Get current RFID data
        /// </summary>
        [HttpGet("data")]
        public async Task<ActionResult<RFIDData>> GetRFIDData()
        {
            try
            {
                // Replace this with your actual data source
                // This could be from a database, file system, or RFID reader SDK
                var data = await LoadLatestRFIDData();
                
                if (data == null)
                {
                    return NotFound(new { message = "No RFID data available" });
                }

                return Ok(data);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving RFID data");
                return StatusCode(500, new { message = "Error retrieving RFID data", error = ex.Message });
            }
        }

        /// <summary>
        /// Get data for a specific tag
        /// </summary>
        [HttpGet("tag/{tagId}")]
        public async Task<ActionResult<RFIDTag>> GetTagData(string tagId)
        {
            try
            {
                var data = await LoadLatestRFIDData();
                var tag = data?.Tags?.FirstOrDefault(t => t.TagId == tagId);

                if (tag == null)
                {
                    return NotFound(new { message = $"Tag {tagId} not found" });
                }

                return Ok(tag);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error retrieving tag data");
                return StatusCode(500, new { message = "Error retrieving tag data", error = ex.Message });
            }
        }

        /// <summary>
        /// Get statistics for all tags
        /// </summary>
        [HttpGet("statistics")]
        public async Task<ActionResult<object>> GetStatistics()
        {
            try
            {
                var data = await LoadLatestRFIDData();
                
                if (data == null || data.Tags == null || !data.Tags.Any())
                {
                    return NotFound(new { message = "No data available for statistics" });
                }

                var stats = new
                {
                    TotalTags = data.TotalTags,
                    TotalReads = data.TotalReads,
                    AverageReadsPerTag = data.Tags.Average(t => t.TotalDetections),
                    TagsActiveInLastMinute = data.Tags.Count(t => 
                        (DateTime.UtcNow - t.LastDetected).TotalMinutes < 1),
                    LastUpdated = data.LastUpdated,
                    TagStatistics = data.Tags.Select(tag => new
                    {
                        TagId = tag.TagId,
                        TotalDetections = tag.TotalDetections,
                        AverageRSSI = tag.Reads.Average(r => ParseRSSI(r.Rssi)),
                        MinRSSI = tag.Reads.Min(r => ParseRSSI(r.Rssi)),
                        MaxRSSI = tag.Reads.Max(r => ParseRSSI(r.Rssi)),
                        FirstDetected = tag.FirstDetected,
                        LastDetected = tag.LastDetected,
                        DurationSeconds = (tag.LastDetected - tag.FirstDetected).TotalSeconds,
                        ReadsPerSecond = tag.TotalDetections / 
                            Math.Max((tag.LastDetected - tag.FirstDetected).TotalSeconds, 1)
                    })
                };

                return Ok(stats);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error calculating statistics");
                return StatusCode(500, new { message = "Error calculating statistics", error = ex.Message });
            }
        }

        /// <summary>
        /// Upload new RFID data (for testing or data ingestion)
        /// </summary>
        [HttpPost("upload")]
        public async Task<ActionResult> UploadRFIDData([FromBody] RFIDData data)
        {
            try
            {
                if (data == null || data.Tags == null || !data.Tags.Any())
                {
                    return BadRequest(new { message = "Invalid RFID data" });
                }

                // Save to file or database
                await SaveRFIDData(data);

                return Ok(new { message = "Data uploaded successfully", totalTags = data.TotalTags });
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error uploading RFID data");
                return StatusCode(500, new { message = "Error uploading data", error = ex.Message });
            }
        }

        #region Private Methods

        private async Task<RFIDData?> LoadLatestRFIDData()
        {
            try
            {
                // Option 1: Load from JSON file
                var jsonPath = Path.Combine(_dataPath, "rfid_log.json");
                if (System.IO.File.Exists(jsonPath))
                {
                    var json = await System.IO.File.ReadAllTextAsync(jsonPath);
                    var options = new JsonSerializerOptions
                    {
                        PropertyNameCaseInsensitive = true
                    };
                    return JsonSerializer.Deserialize<RFIDData>(json, options);
                }

                // Option 2: Load from database
                // using var context = new RFIDContext();
                // return await context.GetLatestRFIDDataAsync();

                // Option 3: Query RFID reader directly
                // var reader = new RFIDReaderService();
                // return await reader.GetCurrentDataAsync();
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Error loading RFID data");
            }

            return null;
        }

        private async Task SaveRFIDData(RFIDData data)
        {
            // Save to JSON file
            if (!Directory.Exists(_dataPath))
            {
                Directory.CreateDirectory(_dataPath);
            }

            var filename = $"rfid_{DateTime.UtcNow:yyyyMMdd_HHmmss}.json";
            var filepath = Path.Combine(_dataPath, filename);

            var options = new JsonSerializerOptions
            {
                WriteIndented = true,
                PropertyNamingPolicy = JsonNamingPolicy.CamelCase
            };

            var json = JsonSerializer.Serialize(data, options);
            await System.IO.File.WriteAllTextAsync(filepath, json);

            // Also save to latest file
            var latestPath = Path.Combine(_dataPath, "rfid_log.json");
            await System.IO.File.WriteAllTextAsync(latestPath, json);
        }

        private int ParseRSSI(string rssi)
        {
            return int.Parse(rssi.Replace("dBm", ""));
        }

        #endregion
    }
}
