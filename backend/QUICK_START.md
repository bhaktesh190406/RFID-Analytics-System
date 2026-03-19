# 🚀 RFID Dashboard Quick Start Guide

## What You Got

This package includes a complete RFID monitoring solution with:
- ✅ React dashboard with interactive charts
- ✅ .NET Web API backend
- ✅ Real-time SignalR support
- ✅ Complete documentation

## Files Included

### Frontend (React)
- `rfid-dashboard.jsx` - Basic dashboard component
- `rfid-dashboard-enhanced.jsx` - Enhanced version with SignalR
- `package.json` - NPM dependencies

### Backend (.NET)
- `RFIDController.cs` - API endpoints
- `RFIDModels.cs` - Data models
- `RFIDHub.cs` - SignalR hub + background service
- `Program.cs` - App configuration
- `RFIDMonitoring.csproj` - Project file

### Documentation
- `README.md` - Complete setup guide
- `QUICK_START.md` - This file

## 🏃 Get Started in 5 Minutes

### Option 1: Frontend Only (Testing Mode)

1. Create React app:
```bash
npx create-react-app rfid-dashboard
cd rfid-dashboard
```

2. Install dependencies:
```bash
npm install recharts lucide-react @microsoft/signalr
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

3. Replace `src/App.js` with `rfid-dashboard-enhanced.jsx`

4. Update `src/index.css`:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

5. Run:
```bash
npm start
```

The dashboard will use sample data if the API is not available.

### Option 2: Full Stack Setup

#### Backend (.NET)

1. Create project:
```bash
dotnet new webapi -n RFIDMonitoring
cd RFIDMonitoring
```

2. Copy all `.cs` files to the project

3. Copy your JSON data files to `rfid_data/` folder

4. Run:
```bash
dotnet run
```

API will be at: `https://localhost:5001`

#### Frontend (React)

Follow Option 1 steps, but update the API URL:
```javascript
const DOTNET_API_URL = 'https://localhost:5001';
```

## 📊 View Your Data

Once running:
- Open browser to `http://localhost:3000`
- See real-time tag monitoring
- Click tags to view detailed charts
- Watch signal strength over time

## 🔧 Customize

### Use Your Own Data
- Replace the sample data loading in `RFIDController.cs`
- Point to your RFID reader SDK
- Or use database/file storage

### Style Changes
- Modify colors in the React component
- Update Tailwind classes
- Customize chart appearances

### Add Features
- Export data to CSV/Excel
- Email alerts for weak signals
- Historical data analysis
- Multi-location monitoring

## 📚 Next Steps

1. Read `README.md` for complete documentation
2. Integrate with your RFID hardware
3. Deploy to production (Azure/AWS for backend, Vercel for frontend)
4. Set up database for historical data

## ❓ Troubleshooting

**CORS errors?**
- Check that your frontend URL is in the CORS policy (Program.cs)

**SignalR not connecting?**
- Verify the hub URL matches your API
- Check browser console for errors

**No data showing?**
- Check that `rfid_log.json` is in the `rfid_data/` folder
- Verify API is running on correct port

## 🎉 You're Ready!

Your RFID monitoring system is ready to go. Start with the sample data, then integrate your real RFID readers!

For detailed instructions, see README.md
