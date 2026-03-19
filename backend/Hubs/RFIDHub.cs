using Microsoft.AspNetCore.SignalR;
using RFIDMonitoring.Models;
using System;
using System.Threading;
using System.Threading.Tasks;

namespace RFIDMonitoring.Hubs
{
    /// <summary>
    /// SignalR Hub for real-time RFID data streaming
    /// This allows the React frontend to receive live updates without polling
    /// </summary>
    public class RFIDHub : Hub
    {
        private readonly ILogger<RFIDHub> _logger;

        public RFIDHub(ILogger<RFIDHub> logger)
        {
            _logger = logger;
        }

        /// <summary>
        /// Called when a client connects
        /// </summary>
        public override async Task OnConnectedAsync()
        {
            _logger.LogInformation($"Client connected: {Context.ConnectionId}");
            await base.OnConnectedAsync();
        }

        /// <summary>
        /// Called when a client disconnects
        /// </summary>
        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            _logger.LogInformation($"Client disconnected: {Context.ConnectionId}");
            await base.OnDisconnectedAsync(exception);
        }

        /// <summary>
        /// Client subscribes to updates for a specific tag
        /// </summary>
        public async Task SubscribeToTag(string tagId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, $"tag_{tagId}");
            _logger.LogInformation($"Client {Context.ConnectionId} subscribed to tag {tagId}");
        }

        /// <summary>
        /// Client unsubscribes from tag updates
        /// </summary>
        public async Task UnsubscribeFromTag(string tagId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, $"tag_{tagId}");
            _logger.LogInformation($"Client {Context.ConnectionId} unsubscribed from tag {tagId}");
        }

        /// <summary>
        /// Broadcast new RFID data to all connected clients
        /// Call this method from your RFID reader service
        /// </summary>
        public async Task BroadcastRFIDUpdate(RFIDData data)
        {
            await Clients.All.SendAsync("ReceiveRFIDUpdate", data);
        }

        /// <summary>
        /// Send tag-specific update to subscribed clients
        /// </summary>
        public async Task SendTagUpdate(string tagId, RFIDTag tagData)
        {
            await Clients.Group($"tag_{tagId}").SendAsync("ReceiveTagUpdate", tagData);
        }

        /// <summary>
        /// Send new read event to all clients
        /// </summary>
        public async Task SendNewRead(string tagId, RFIDRead readData)
        {
            await Clients.All.SendAsync("ReceiveNewRead", new { tagId, read = readData });
        }
    }

    /// <summary>
    /// Background service that continuously reads RFID data and broadcasts updates
    /// </summary>
    public class RFIDReaderBackgroundService : BackgroundService
    {
        private readonly ILogger<RFIDReaderBackgroundService> _logger;
        private readonly IHubContext<RFIDHub> _hubContext;
        private readonly TimeSpan _readInterval = TimeSpan.FromSeconds(1);

        public RFIDReaderBackgroundService(
            ILogger<RFIDReaderBackgroundService> logger,
            IHubContext<RFIDHub> hubContext)
        {
            _logger = logger;
            _hubContext = hubContext;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            _logger.LogInformation("RFID Reader Background Service started");

            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    // Read data from RFID reader
                    // Replace this with your actual RFID reader integration
                    var rfidData = await ReadRFIDDataAsync();

                    if (rfidData != null)
                    {
                        // Broadcast to all connected clients
                        await _hubContext.Clients.All.SendAsync(
                            "ReceiveRFIDUpdate", 
                            rfidData, 
                            stoppingToken);

                        _logger.LogDebug($"Broadcasted RFID update: {rfidData.TotalTags} tags, {rfidData.TotalReads} reads");
                    }

                    await Task.Delay(_readInterval, stoppingToken);
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error in RFID reader background service");
                    await Task.Delay(TimeSpan.FromSeconds(5), stoppingToken);
                }
            }

            _logger.LogInformation("RFID Reader Background Service stopped");
        }

        private async Task<RFIDData?> ReadRFIDDataAsync()
        {
            // TODO: Implement actual RFID reader integration
            // Example integrations:
            
            // Option 1: File-based (for testing)
            // var json = await File.ReadAllTextAsync("rfid_data/rfid_log.json");
            // return JsonSerializer.Deserialize<RFIDData>(json);

            // Option 2: Database
            // using var context = new RFIDContext();
            // return await context.GetLatestRFIDDataAsync();

            // Option 3: RFID Reader SDK
            // var reader = new ImpinjReader();
            // var tags = await reader.QueryAsync();
            // return ConvertToRFIDData(tags);

            await Task.Delay(100); // Placeholder
            return null;
        }
    }
}
