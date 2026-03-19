using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using RFIDMonitoring.Hubs;
using RFIDMonitoring.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container
builder.Services.AddControllers()
    .AddJsonOptions(options =>
    {
        // Configure JSON serialization
        options.JsonSerializerOptions.PropertyNamingPolicy = 
            System.Text.Json.JsonNamingPolicy.CamelCase;
        options.JsonSerializerOptions.WriteIndented = true;
    });

// Add CORS policy for React frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp",
        policy =>
        {
            policy.WithOrigins(
                "http://localhost:3000",  // React development server
                "http://localhost:5173",  // Vite development server
                "https://yourdomain.com"  // Production domain
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
        });
});

// Add Swagger/OpenAPI
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new() 
    { 
        Title = "RFID Monitoring API", 
        Version = "v1",
        Description = "API for RFID tag monitoring and data visualization"
    });
});

// Optional: Add SignalR for real-time updates
builder.Services.AddSignalR();

// Enable live file monitoring
builder.Services.AddHostedService<FileWatcherService>();

// Optional: Add background service for continuous RFID reading
// builder.Services.AddHostedService<RFIDReaderBackgroundService>();

var app = builder.Build();

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "RFID Monitoring API v1");
    });
}

app.UseHttpsRedirection();

// Enable CORS
app.UseCors("AllowReactApp");

app.UseAuthorization();

app.MapControllers();

// Optional: Map SignalR hub
 app.MapHub<RFIDHub>("/rfidHub");

app.Run();
