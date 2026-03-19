# RFID Monitoring Dashboard - Complete Integration Guide

A full-stack RFID visualization system with React frontend and .NET Web API backend.

## 📋 Features

### Frontend (React)
- ✅ Real-time RFID tag monitoring
- ✅ Interactive signal strength visualization (Line charts)
- ✅ Signal distribution analysis (Bar charts)
- ✅ Tag detection timeline
- ✅ Comprehensive statistics dashboard
- ✅ Auto-refresh capability
- ✅ Responsive design with Tailwind CSS
- ✅ SignalR support for real-time updates

### Backend (.NET)
- ✅ RESTful API endpoints
- ✅ SignalR hub for real-time streaming
- ✅ CORS configuration
- ✅ Swagger/OpenAPI documentation
- ✅ Background service for continuous reading
- ✅ JSON file storage
- ✅ Database-ready architecture

## 🚀 Quick Start

### Prerequisites
- Node.js 16+ (for React frontend)
- .NET 6.0 or later SDK
- Visual Studio 2022 or VS Code

### Backend Setup (.NET API)

1. **Create a new .NET Web API project:**
```bash
dotnet new webapi -n RFIDMonitoring
cd RFIDMonitoring
```

2. **Install required NuGet packages:**
```bash
dotnet add package Microsoft.AspNetCore.SignalR
dotnet add package Swashbuckle.AspNetCore
```

3. **Add the provided files to your project:**
```
RFIDMonitoring/
├── Controllers/
│   └── RFIDController.cs
├── Models/
│   └── RFIDModels.cs
├── Hubs/
│   └── RFIDHub.cs
├── Program.cs
└── rfid_data/
    └── rfid_log.json (your data files)
```

4. **Update appsettings.json:**
```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning"
    }
  },
  "AllowedHosts": "*",
  "RFIDSettings": {
    "DataPath": "rfid_data",
    "ReadInterval": 1000
  }
}
```

5. **Run the API:**
```bash
dotnet run
```

The API will be available at:
- HTTP: `http://localhost:5000`
- HTTPS: `https://localhost:5001`
- Swagger UI: `https://localhost:5001/swagger`

### Frontend Setup (React)

1. **Create a new React app:**
```bash
npx create-react-app rfid-dashboard
cd rfid-dashboard
```

2. **Install dependencies:**
```bash
npm install recharts lucide-react @microsoft/signalr
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

3. **Configure Tailwind CSS (tailwind.config.js):**
```javascript
module.exports = {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

4. **Update src/index.css:**
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

5. **Replace src/App.js with the provided dashboard component**

6. **Update the API URL in the component:**
```javascript
// In loadData() function
const response = await fetch('https://localhost:5001/api/rfid/data');
```

7. **Run the React app:**
```bash
npm start
```

The frontend will be available at `http://localhost:3000`

## 🔌 API Endpoints

### GET /api/rfid/data
Get current RFID data for all tags
```json
{
  "lastUpdated": "2026-03-05T17:21:10.882Z",
  "totalTags": 1,
  "totalReads": 52,
  "tags": [...]
}
```

### GET /api/rfid/tag/{tagId}
Get data for a specific tag
```json
{
  "tagId": "E2801191A504006E244C6F2E",
  "totalDetections": 52,
  "firstDetected": "2026-03-05T17:19:43.241Z",
  "lastDetected": "2026-03-05T17:21:10.882Z",
  "reads": [...]
}
```

### GET /api/rfid/statistics
Get comprehensive statistics
```json
{
  "totalTags": 1,
  "totalReads": 52,
  "averageReadsPerTag": 52,
  "tagsActiveInLastMinute": 0,
  "tagStatistics": [...]
}
```

### POST /api/rfid/upload
Upload new RFID data
```json
{
  "lastUpdated": "2026-03-05T17:21:10.882Z",
  "totalTags": 1,
  "totalReads": 52,
  "tags": [...]
}
```

## 🔄 Real-time Updates with SignalR

### Backend Configuration

1. **Enable SignalR in Program.cs (already included):**
```csharp
builder.Services.AddSignalR();
app.MapHub<RFIDHub>("/rfidHub");
```

2. **Uncomment the background service:**
```csharp
builder.Services.AddHostedService<RFIDReaderBackgroundService>();
```

### Frontend SignalR Integration

Add this to your React component:

```javascript
import * as signalR from '@microsoft/signalr';

// Inside your component
useEffect(() => {
  const connection = new signalR.HubConnectionBuilder()
    .withUrl("https://localhost:5001/rfidHub")
    .withAutomaticReconnect()
    .build();

  connection.start()
    .then(() => console.log('SignalR Connected'))
    .catch(err => console.error('SignalR Connection Error: ', err));

  connection.on("ReceiveRFIDUpdate", (data) => {
    setRfidData(data);
  });

  connection.on("ReceiveNewRead", ({ tagId, read }) => {
    console.log(`New read for tag ${tagId}:`, read);
  });

  return () => {
    connection.stop();
  };
}, []);
```

## 📊 Data Format

Your JSON files should follow this structure:

```json
{
  "lastUpdated": "2026-03-05T17:21:10.882Z",
  "totalTags": 1,
  "totalReads": 52,
  "tags": [
    {
      "tagId": "E2801191A504006E244C6F2E",
      "totalDetections": 52,
      "firstDetected": "2026-03-05T17:19:43.241Z",
      "lastDetected": "2026-03-05T17:21:10.882Z",
      "reads": [
        {
          "timestamp": "2026-03-05T17:19:43.241Z",
          "rssi": "-48dBm"
        }
      ]
    }
  ]
}
```

## 🔧 Customization

### Adding Database Support

1. **Install Entity Framework Core:**
```bash
dotnet add package Microsoft.EntityFrameworkCore.SqlServer
dotnet add package Microsoft.EntityFrameworkCore.Tools
```

2. **Create DbContext:**
```csharp
public class RFIDContext : DbContext
{
    public DbSet<RFIDTag> Tags { get; set; }
    public DbSet<RFIDRead> Reads { get; set; }
}
```

3. **Update connection string in appsettings.json**

4. **Run migrations:**
```bash
dotnet ef migrations add InitialCreate
dotnet ef database update
```

### Integrating with RFID Hardware

Replace the mock data loading with your RFID reader SDK:

```csharp
// Example with Impinj reader
private async Task<RFIDData> ReadRFIDDataAsync()
{
    var reader = new ImpinjReader("192.168.1.100");
    await reader.ConnectAsync();
    
    var tags = await reader.QueryTagsAsync();
    
    return new RFIDData
    {
        LastUpdated = DateTime.UtcNow,
        TotalTags = tags.Count,
        TotalReads = tags.Sum(t => t.ReadCount),
        Tags = tags.Select(ConvertToRFIDTag).ToList()
    };
}
```

## 📱 Deployment

### Frontend (Vercel/Netlify)
```bash
npm run build
# Deploy the 'build' folder
```

### Backend (Azure/AWS)
```bash
dotnet publish -c Release
# Deploy to Azure App Service or AWS Elastic Beanstalk
```

## 🐛 Troubleshooting

### CORS Errors
- Ensure the React app URL is in the CORS policy
- Check that CORS middleware is before authorization in Program.cs

### SignalR Connection Issues
- Verify the hub URL matches your API endpoint
- Check that SignalR is properly configured in both frontend and backend
- Ensure WebSocket support is enabled on your hosting platform

### Data Not Updating
- Check that the data path in appsettings.json is correct
- Verify file permissions for the rfid_data directory
- Check API logs for errors

## 📚 Additional Resources

- [SignalR Documentation](https://docs.microsoft.com/en-us/aspnet/core/signalr)
- [Recharts Documentation](https://recharts.org/en-US/)
- [.NET Web API Tutorial](https://docs.microsoft.com/en-us/aspnet/core/tutorials/first-web-api)

## 🤝 Support

For issues or questions:
1. Check the Swagger documentation at `/swagger`
2. Review API logs
3. Verify data format matches the expected JSON structure

## 📄 License

MIT License - feel free to use and modify for your needs!
