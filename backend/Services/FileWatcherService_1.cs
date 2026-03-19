using Microsoft.AspNetCore.SignalR;
using RFIDMonitoring.Hubs;
using RFIDMonitoring.Models;
using System.Text.Json;

namespace RFIDMonitoring.Services
{
    /// <summary>
    /// Monitors RFID data folder for file changes and broadcasts updates in real-time
    /// </summary>
    public class FileWatcherService : BackgroundService
    {
        private readonly ILogger<FileWatcherService> _logger;
        private readonly IHubContext<RFIDHub> _hubContext;
        private readonly string _watchPath = "rfid_data";
        private FileSystemWatcher? _watcher;

        public FileWatcherService(
            ILogger<FileWatcherService> logger,
            IHubContext<RFIDHub> hubContext)
        {
            _logger = logger;
            _hubContext = hubContext;
        }

        protected override Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("🚀 File Watcher Service started - monitoring for RFID data changes");

            if (!Directory.Exists(_watchPath))
            {
                _logger.LogWarning($"⚠️ Watch path does not exist: {_watchPath}");
                return Task.CompletedTask;
            }

            _watcher = new FileSystemWatcher(_watchPath)
            {
                Filter = "*.json",
                NotifyFilter = NotifyFilters.LastWrite | NotifyFilters.Size,
                EnableRaisingEvents = true
            };

            _watcher.Changed += async (sender, e) => await OnFileChanged(e);
            _watcher.Created += async (sender, e) => await OnFileChanged(e);

            _logger.LogInformation($"✅ Watching folder: {Path.GetFullPath(_watchPath)}");

            return Task.CompletedTask;
        }

        private async Task OnFileChanged(FileSystemEventArgs e)
        {
            try
            {
                _logger.LogInformation($"📝 File changed: {e.Name}");

                // Wait a bit for file to finish writing
                await Task.Delay(500);

                // Read the updated file
                var json = await File.ReadAllTextAsync(e.FullPath);
                var data = JsonSerializer.Deserialize<RFIDData>(json, new JsonSerializerOptions
                {
                    PropertyNameCaseInsensitive = true
                });

                if (data != null)
                {
                    // Update timestamp
                    data.LastUpdated = DateTime.UtcNow;

                    // Broadcast to all connected clients
                    await _hubContext.Clients.All.SendAsync("ReceiveRFIDUpdate", data);
                    
                    _logger.LogInformation($"✅ Broadcasted update: {data.TotalTags} tags, {data.TotalReads} reads");
                }
            }
            catch (IOException ex)
            {
                _logger.LogWarning($"⚠️ File still being written, will retry: {ex.Message}");
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "❌ Error processing file change");
            }
        }

        public override void Dispose()
        {
            _logger.LogInformation("🛑 File Watcher Service stopping");
            _watcher?.Dispose();
            base.Dispose();
        }
    }
}
