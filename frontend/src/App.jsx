import React, { useState, useEffect, useCallback } from 'react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, Wifi, Clock, Layers, RefreshCw, Zap } from 'lucide-react';
import * as signalR from '@microsoft/signalr';

const DOTNET_API_URL = 'http://localhost:5124';
const ENABLE_SIGNALR = true; // Set to false to disable real-time updates

const RFIDDashboard = () => {
  const [rfidData, setRfidData] = useState(null);
  const [selectedTag, setSelectedTag] = useState(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [signalRConnected, setSignalRConnected] = useState(false);
  const [connection, setConnection] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);

  // Initialize SignalR connection
  useEffect(() => {
    if (!ENABLE_SIGNALR) return;

    const newConnection = new signalR.HubConnectionBuilder()
      .withUrl(`${DOTNET_API_URL}/rfidHub`)
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Information)
      .build();

    setConnection(newConnection);
  }, []);

  // Start SignalR connection
  useEffect(() => {
    if (connection) {
      connection.start()
        .then(() => {
          console.log('✅ SignalR Connected');
          setSignalRConnected(true);

          // Listen for RFID updates
          connection.on("ReceiveRFIDUpdate", (data) => {
            console.log('📡 Received RFID update:', data);
            setRfidData(data);
            setLastUpdate(new Date());
            setLoading(false);
          });

          // Listen for new reads
          connection.on("ReceiveNewRead", ({ tagId, read }) => {
            console.log(`📍 New read for tag ${tagId}:`, read);
            // Update specific tag if needed
          });

          // Listen for tag updates
          connection.on("ReceiveTagUpdate", (tagData) => {
            console.log('🏷️ Tag update:', tagData);
          });
        })
        .catch(err => {
          console.error('❌ SignalR Connection Error:', err);
          setSignalRConnected(false);
        });

      // Handle reconnection events
      connection.onreconnecting(() => {
        console.log('🔄 SignalR Reconnecting...');
        setSignalRConnected(false);
      });

      connection.onreconnected(() => {
        console.log('✅ SignalR Reconnected');
        setSignalRConnected(true);
      });

      connection.onclose(() => {
        console.log('❌ SignalR Disconnected');
        setSignalRConnected(false);
      });

      return () => {
        connection.stop();
      };
    }
  }, [connection]);

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  // Auto-refresh when enabled (fallback if SignalR not available)
  useEffect(() => {
    if (autoRefresh && !signalRConnected) {
      const interval = setInterval(loadData, 5000);
      return () => clearInterval(interval);
    }
  }, [autoRefresh, signalRConnected]);

  const loadData = async () => {
    try {
      const response = await fetch(`${DOTNET_API_URL}/api/rfid/data`);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      setRfidData(data);
      setLastUpdate(new Date());
      setLoading(false);
    } catch (error) {
      console.error('Error loading RFID data:', error);
      
      // Fallback to local sample data for development
      console.log('⚠️ Using sample data (API not available)');
      const sampleData = {
        "lastUpdated": new Date().toISOString(),
        "totalTags": 1,
        "totalReads": 52,
        "tags": [
          {
            "tagId": "E2801191A504006E244C6F2E",
            "totalDetections": 52,
            "firstDetected": "2026-03-05T17:19:43.241Z",
            "lastDetected": "2026-03-05T17:21:10.882Z",
            "reads": Array.from({ length: 52 }, (_, i) => ({
              timestamp: new Date(Date.now() - (52 - i) * 1000).toISOString(),
              rssi: `${-44 - Math.floor(Math.random() * 8)}dBm`
            }))
          }
        ]
      };
      setRfidData(sampleData);
      setLoading(false);
    }
  };

  const parseRSSI = (rssi) => {
    return parseInt(rssi.replace('dBm', ''));
  };

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString();
  };

  const formatFullDate = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString();
  };

  const getSignalStrength = (rssi) => {
    const value = parseRSSI(rssi);
    if (value > -50) return { label: 'Excellent', color: 'bg-green-500', textColor: 'text-green-600' };
    if (value > -60) return { label: 'Good', color: 'bg-blue-500', textColor: 'text-blue-600' };
    if (value > -70) return { label: 'Fair', color: 'bg-yellow-500', textColor: 'text-yellow-600' };
    return { label: 'Weak', color: 'bg-red-500', textColor: 'text-red-600' };
  };

  const prepareChartData = (tag) => {
    return tag.reads.slice(-30).map((read, index) => ({
      time: formatTimestamp(read.timestamp),
      rssi: parseRSSI(read.rssi),
      index: index,
      fullTime: formatFullDate(read.timestamp)
    }));
  };

  const calculateStats = (tag) => {
    const rssiValues = tag.reads.map(r => parseRSSI(r.rssi));
    const avg = rssiValues.reduce((a, b) => a + b, 0) / rssiValues.length;
    const min = Math.min(...rssiValues);
    const max = Math.max(...rssiValues);
    
    const firstTime = new Date(tag.firstDetected);
    const lastTime = new Date(tag.lastDetected);
    const duration = (lastTime - firstTime) / 1000;
    
    return {
      avgRSSI: avg.toFixed(1),
      minRSSI: min,
      maxRSSI: max,
      duration: duration.toFixed(1),
      readsPerSecond: (tag.reads.length / Math.max(duration, 1)).toFixed(2)
    };
  };

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gray-900 text-white p-3 rounded-lg shadow-lg border border-gray-700">
          <p className="text-sm font-semibold mb-1">{payload[0].payload.fullTime}</p>
          <p className="text-sm">RSSI: <span className="font-bold text-blue-400">{payload[0].value} dBm</span></p>
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center">
          <Activity className="animate-spin h-16 w-16 text-blue-500 mx-auto mb-4" />
          <p className="text-gray-600 text-lg font-semibold">Loading RFID Data...</p>
          <p className="text-gray-400 text-sm mt-2">Connecting to monitoring system</p>
        </div>
      </div>
    );
  }

  if (!rfidData) {
    return (
      <div className="flex items-center justify-center h-screen bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="text-center bg-white p-8 rounded-xl shadow-lg">
          <p className="text-red-600 text-lg font-semibold mb-2">Error loading data</p>
          <p className="text-gray-600 text-sm mb-4">Unable to connect to RFID monitoring system</p>
          <button
            onClick={loadData}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 transition-all"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-gray-100 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-4xl font-bold text-gray-800 mb-2 flex items-center gap-3">
              <Wifi className="h-10 w-10 text-blue-500" />
              RFID Monitoring Dashboard
            </h1>
            <p className="text-gray-600">Real-time RFID tag detection and signal analysis</p>
          </div>
          
          <div className="flex items-center gap-4 flex-wrap">
            {/* Connection Status */}
            {ENABLE_SIGNALR && (
              <div className={`px-4 py-2 rounded-lg border-2 ${
                signalRConnected 
                  ? 'bg-green-50 border-green-300 text-green-700' 
                  : 'bg-gray-100 border-gray-300 text-gray-600'
              }`}>
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${signalRConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
                  <span className="text-sm font-semibold">
                    {signalRConnected ? 'Live Connected' : 'Disconnected'}
                  </span>
                </div>
              </div>
            )}
            
            {/* Last Update */}
            <div className="text-right text-sm text-gray-600 bg-white px-4 py-2 rounded-lg border border-gray-200">
              <p className="font-medium">Last Updated</p>
              <p className="font-semibold text-gray-800">
                {lastUpdate ? lastUpdate.toLocaleTimeString() : 'N/A'}
              </p>
            </div>
            
            {/* Auto Refresh Toggle */}
            {!signalRConnected && (
              <button
                onClick={() => setAutoRefresh(!autoRefresh)}
                className={`px-4 py-2 rounded-lg font-semibold transition-all flex items-center gap-2 ${
                  autoRefresh 
                    ? 'bg-green-500 text-white shadow-lg' 
                    : 'bg-white text-gray-700 border-2 border-gray-300 hover:bg-gray-50'
                }`}
              >
                <RefreshCw className={`h-4 w-4 ${autoRefresh ? 'animate-spin' : ''}`} />
                {autoRefresh ? 'Auto-Refresh ON' : 'Auto-Refresh OFF'}
              </button>
            )}
            
            {/* Manual Refresh */}
            <button
              onClick={loadData}
              className="px-4 py-2 bg-blue-500 text-white rounded-lg font-semibold hover:bg-blue-600 transition-all shadow-md flex items-center gap-2"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-blue-500 hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Total Tags</p>
              <p className="text-4xl font-bold text-gray-800">{rfidData.totalTags}</p>
              <p className="text-xs text-gray-400 mt-1">Detected tags</p>
            </div>
            <Layers className="h-14 w-14 text-blue-500 opacity-20" />
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-green-500 hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Total Reads</p>
              <p className="text-4xl font-bold text-gray-800">{rfidData.totalReads.toLocaleString()}</p>
              <p className="text-xs text-gray-400 mt-1">All detections</p>
            </div>
            <Activity className="h-14 w-14 text-green-500 opacity-20" />
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-orange-500 hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Active Now</p>
              <p className="text-4xl font-bold text-gray-800">
                {rfidData.tags.filter(t => {
                  const lastRead = new Date(t.lastDetected);
                  const now = new Date();
                  return (now - lastRead) < 60000;
                }).length}
              </p>
              <p className="text-xs text-gray-400 mt-1">Last 60 seconds</p>
            </div>
            <Zap className="h-14 w-14 text-orange-500 opacity-20" />
          </div>
        </div>
        
        <div className="bg-white rounded-xl shadow-lg p-6 border-l-4 border-purple-500 hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-500 text-sm font-medium mb-1">Avg Read Rate</p>
              <p className="text-4xl font-bold text-gray-800">
                {(rfidData.totalReads / rfidData.totalTags).toFixed(0)}
              </p>
              <p className="text-xs text-gray-400 mt-1">reads per tag</p>
            </div>
            <Clock className="h-14 w-14 text-purple-500 opacity-20" />
          </div>
        </div>
      </div>

      {/* Tags List and Details */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Tags List */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Layers className="h-6 w-6 text-blue-500" />
            Detected Tags
          </h2>
          <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
            {rfidData.tags.map((tag) => {
              const stats = calculateStats(tag);
              const lastRead = tag.reads[tag.reads.length - 1];
              const strength = getSignalStrength(lastRead.rssi);
              
              return (
                <div
                  key={tag.tagId}
                  onClick={() => setSelectedTag(tag)}
                  className={`p-5 rounded-xl border-2 cursor-pointer transition-all hover:shadow-lg ${
                    selectedTag?.tagId === tag.tagId 
                      ? 'border-blue-500 bg-blue-50 shadow-md' 
                      : 'border-gray-200 hover:border-blue-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex-1">
                      <p className="font-mono text-sm font-bold text-gray-700 break-all">
                        {tag.tagId}
                      </p>
                      <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
                        <Activity className="h-3 w-3" />
                        {tag.totalDetections} detections
                      </p>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <div className={`w-4 h-4 rounded-full ${strength.color} shadow-md`} />
                      <span className={`text-sm font-bold ${strength.textColor}`}>
                        {strength.label}
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-4 text-xs text-gray-600 bg-gray-50 p-2 rounded-lg">
                    <span className="flex items-center gap-1">
                      <span className="font-semibold">Avg:</span> {stats.avgRSSI} dBm
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="font-semibold">Range:</span> {stats.minRSSI} to {stats.maxRSSI}
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="font-semibold">Rate:</span> {stats.readsPerSecond}/s
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tag Details */}
        <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800 mb-4">
            {selectedTag ? 'Tag Details' : 'Select a Tag'}
          </h2>
          
          {selectedTag ? (
            <div className="space-y-4">
              <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                <p className="text-xs text-blue-600 font-semibold mb-2">TAG ID</p>
                <p className="font-mono text-sm font-bold text-gray-800 break-all">
                  {selectedTag.tagId}
                </p>
              </div>
              
              <div className="grid grid-cols-1 gap-4">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <p className="text-xs text-gray-500 font-semibold mb-2 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    FIRST DETECTED
                  </p>
                  <p className="text-sm font-semibold text-gray-800">
                    {formatFullDate(selectedTag.firstDetected)}
                  </p>
                </div>
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <p className="text-xs text-gray-500 font-semibold mb-2 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    LAST DETECTED
                  </p>
                  <p className="text-sm font-semibold text-gray-800">
                    {formatFullDate(selectedTag.lastDetected)}
                  </p>
                </div>
              </div>
              
              {(() => {
                const stats = calculateStats(selectedTag);
                return (
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-blue-50 rounded-xl p-4 border-2 border-blue-200 text-center hover:shadow-md transition-shadow">
                      <p className="text-xs text-blue-600 font-semibold mb-1">AVG RSSI</p>
                      <p className="text-2xl font-bold text-blue-700">{stats.avgRSSI}</p>
                      <p className="text-xs text-blue-600 mt-1">dBm</p>
                    </div>
                    <div className="bg-green-50 rounded-xl p-4 border-2 border-green-200 text-center hover:shadow-md transition-shadow">
                      <p className="text-xs text-green-600 font-semibold mb-1">DURATION</p>
                      <p className="text-2xl font-bold text-green-700">{stats.duration}</p>
                      <p className="text-xs text-green-600 mt-1">seconds</p>
                    </div>
                    <div className="bg-purple-50 rounded-xl p-4 border-2 border-purple-200 text-center hover:shadow-md transition-shadow">
                      <p className="text-xs text-purple-600 font-semibold mb-1">READ RATE</p>
                      <p className="text-2xl font-bold text-purple-700">{stats.readsPerSecond}</p>
                      <p className="text-xs text-purple-600 mt-1">per sec</p>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : (
            <div className="text-center py-16 text-gray-400">
              <Layers className="h-20 w-20 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium">Select a tag from the list</p>
              <p className="text-sm mt-2">View detailed statistics and signal analysis</p>
            </div>
          )}
        </div>
      </div>

      {/* Charts */}
      {selectedTag && (
        <div className="space-y-6">
          {/* Signal Strength Over Time */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <Activity className="h-6 w-6 text-blue-500" />
              Signal Strength Timeline
              <span className="text-sm font-normal text-gray-500 ml-2">
                ({selectedTag.tagId.substring(0, 16)}...)
              </span>
            </h2>
            <ResponsiveContainer width="100%" height={350}>
              <LineChart data={prepareChartData(selectedTag)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="time" 
                  stroke="#6b7280"
                  style={{ fontSize: '11px' }}
                  angle={-15}
                  textAnchor="end"
                  height={60}
                />
                <YAxis 
                  stroke="#6b7280"
                  style={{ fontSize: '12px' }}
                  label={{ value: 'RSSI (dBm)', angle: -90, position: 'insideLeft', style: { fontSize: '14px', fontWeight: 'bold' } }}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="rssi" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  dot={{ fill: '#3b82f6', r: 5 }}
                  activeDot={{ r: 7, fill: '#1d4ed8' }}
                  name="Signal Strength (dBm)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Signal Distribution */}
          <div className="bg-white rounded-xl shadow-lg p-6 border border-gray-200">
            <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
              <BarChart className="h-6 w-6 text-green-500" />
              Signal Strength Distribution
            </h2>
            <ResponsiveContainer width="100%" height={350}>
              <BarChart data={(() => {
                const rssiCounts = {};
                selectedTag.reads.forEach(read => {
                  const rssi = parseRSSI(read.rssi);
                  rssiCounts[rssi] = (rssiCounts[rssi] || 0) + 1;
                });
                return Object.entries(rssiCounts)
                  .map(([rssi, count]) => ({ rssi: parseInt(rssi), count }))
                  .sort((a, b) => a.rssi - b.rssi);
              })()}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis 
                  dataKey="rssi" 
                  stroke="#6b7280"
                  style={{ fontSize: '12px' }}
                  label={{ value: 'RSSI (dBm)', position: 'insideBottom', offset: -5, style: { fontSize: '14px', fontWeight: 'bold' } }}
                />
                <YAxis 
                  stroke="#6b7280"
                  style={{ fontSize: '12px' }}
                  label={{ value: 'Frequency', angle: -90, position: 'insideLeft', style: { fontSize: '14px', fontWeight: 'bold' } }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#1f2937', 
                    border: 'none', 
                    borderRadius: '8px',
                    color: '#fff'
                  }}
                />
                <Bar 
                  dataKey="count" 
                  fill="#10b981" 
                  radius={[8, 8, 0, 0]}
                  name="Count"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Integration Info */}
      <div className="mt-8 bg-gradient-to-r from-blue-50 via-indigo-50 to-purple-50 rounded-xl shadow-lg p-6 border-2 border-blue-200">
        <h3 className="text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
          <Wifi className="h-5 w-5 text-blue-500" />
          System Information
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-700">
          <div className="bg-white p-3 rounded-lg">
            <strong className="text-blue-600">API Endpoint:</strong>
            <p className="font-mono text-xs mt-1">{DOTNET_API_URL}/api/rfid/data</p>
          </div>
          <div className="bg-white p-3 rounded-lg">
            <strong className="text-green-600">SignalR:</strong>
            <p className="text-xs mt-1">
              {ENABLE_SIGNALR ? (signalRConnected ? '✅ Connected & Active' : '⚠️ Enabled but disconnected') : '❌ Disabled'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RFIDDashboard;
