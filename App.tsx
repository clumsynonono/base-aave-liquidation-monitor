import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { LiquidationEvent, ChartDataPoint } from './types';
import { setupBlockchainListener } from './services/blockchainService';
import { StatsCard } from './components/StatsCard';
import { LiveFeedItem } from './components/LiveFeedItem';
import { AnalysisModal } from './components/AnalysisModal';

const App: React.FC = () => {
  const [events, setEvents] = useState<LiquidationEvent[]>([]);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<LiquidationEvent | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'error'>('connecting');
  const [errorMessage, setErrorMessage] = useState('');
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cleanup: () => void;

    const init = async () => {
      setConnectionStatus('connecting');
      
      cleanup = await setupBlockchainListener(
        (newEvent) => {
          // On New Event
          setEvents(prev => {
            const updated = [newEvent, ...prev].slice(0, 100);
            return updated;
          });
          updateChart(newEvent);
        },
        (history) => {
          // On History Loaded
          setEvents(history);
          setConnectionStatus('connected');
          
          // Rebuild Chart from history (aggregated by hour/minute roughly for visual)
          // For simplicity, we just take the last 20 events for the chart
          const recentForChart = [...history].reverse().slice(-20);
          const points = recentForChart.map(e => ({
            time: new Date(e.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            value: e.liquidatedValueUSD,
            count: 1
          }));
          setChartData(points);
        },
        (err) => {
          setConnectionStatus('error');
          setErrorMessage(err);
        }
      );
    };

    init();

    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  const updateChart = (event: LiquidationEvent) => {
    setChartData(prev => {
      const timeLabel = new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      const newPoint = {
        time: timeLabel,
        value: event.liquidatedValueUSD,
        count: 1
      };
      const updated = [...prev, newPoint].slice(-20);
      return updated;
    });
  };

  // Calculate Stats
  const totalVolume = events.reduce((acc, curr) => acc + curr.liquidatedValueUSD, 0);
  const whaleCount = events.filter(e => e.liquidatedValueUSD > 10000).length;
  const topCollateral = events.length > 0 
    ? events.sort((a,b) => events.filter(e => e.collateralAsset === b.collateralAsset).length - events.filter(e => e.collateralAsset === a.collateralAsset).length)[0]?.collateralAsset 
    : '-';

  return (
    <div className="min-h-screen pb-10">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-base-dark/80 backdrop-blur-md border-b border-base-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-base-blue flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8z"/></svg>
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">Base<span className="text-base-blue">Keepers</span></h1>
          </div>
          <div className="flex items-center gap-4">
             <div className={`flex items-center gap-2 px-3 py-1 rounded-full border ${
               connectionStatus === 'connected' ? 'bg-base-card border-base-border' : 
               connectionStatus === 'error' ? 'bg-danger/10 border-danger' : 'bg-yellow-500/10 border-yellow-500'
             }`}>
                <span className="relative flex h-2.5 w-2.5">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    connectionStatus === 'connected' ? 'bg-success' : 
                    connectionStatus === 'error' ? 'bg-danger' : 'bg-yellow-500'
                  }`}></span>
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    connectionStatus === 'connected' ? 'bg-success' : 
                    connectionStatus === 'error' ? 'bg-danger' : 'bg-yellow-500'
                  }`}></span>
                </span>
                <span className={`text-xs font-mono font-semibold ${
                   connectionStatus === 'connected' ? 'text-success' : 
                   connectionStatus === 'error' ? 'text-danger' : 'text-yellow-500'
                }`}>
                  {connectionStatus === 'connected' ? 'BASE MAINNET' : 
                   connectionStatus === 'error' ? 'RPC ERROR' : 'CONNECTING...'}
                </span>
             </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-8">
        
        {/* Error Banner */}
        {connectionStatus === 'error' && (
           <div className="bg-danger/10 border border-danger text-danger p-4 rounded-lg">
             Error connecting to Base RPC: {errorMessage}. Please refresh or try again later.
           </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatsCard 
            title="最近清算总额" 
            value={`$${totalVolume.toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
            subValue={`Latest ${events.length} events`}
            trend="neutral"
            icon={
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            }
          />
          <StatsCard 
            title="巨鲸清算 (>10k)" 
            value={whaleCount.toString()}
            subValue="High Value Activity"
            trend={whaleCount > 0 ? 'down' : 'neutral'}
             icon={
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            }
          />
          <StatsCard 
            title="最高频抵押资产" 
            value={topCollateral}
            subValue="Most Liquidated"
            trend="neutral"
             icon={
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            }
          />
        </div>

        {/* Content Split */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Col: Chart & Analysis Info */}
          <div className="lg:col-span-2 space-y-8">
            <div className="bg-base-card border border-base-border rounded-xl p-6 shadow-lg">
              <div className="flex justify-between items-center mb-6">
                 <h2 className="text-lg font-bold text-white">清算量趋势</h2>
                 <div className="text-xs text-gray-500">Live Blockchain Data</div>
              </div>
              <div className="h-[300px] w-full">
                {chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0052FF" stopOpacity={0.3}/>
                          <stop offset="95%" stopColor="#0052FF" stopOpacity={0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#2A3038" vertical={false} />
                      <XAxis dataKey="time" stroke="#6B7280" fontSize={12} tickLine={false} axisLine={false} />
                      <YAxis stroke="#6B7280" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#15191E', borderColor: '#2A3038', borderRadius: '8px' }}
                        itemStyle={{ color: '#E2E8F0' }}
                      />
                      <Area type="monotone" dataKey="value" stroke="#0052FF" strokeWidth={2} fillOpacity={1} fill="url(#colorValue)" isAnimationActive={false} />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full w-full flex items-center justify-center text-gray-500">
                    {connectionStatus === 'connecting' ? 'Loading history...' : 'No recent liquidations found'}
                  </div>
                )}
              </div>
            </div>

            <div className="bg-gradient-to-r from-base-blue/20 to-indigo-900/20 border border-base-blue/30 rounded-xl p-6">
              <h3 className="text-xl font-bold text-white mb-2">🤖 Gemini AI 风险探针</h3>
              <p className="text-gray-400 mb-4">
                实时监控 Base 链上 Aave V3 协议。点击任意清算事件，Gemini 将分析该笔交易的链上上下文、Gas 成本及套利策略。
              </p>
              <div className="flex gap-2">
                <span className="px-3 py-1 bg-black/30 rounded text-xs text-base-blue font-mono border border-base-blue/30">Gemini 2.5 Flash</span>
                <span className="px-3 py-1 bg-black/30 rounded text-xs text-purple-400 font-mono border border-purple-500/30">Base Mainnet</span>
              </div>
            </div>
          </div>

          {/* Right Col: Live Feed */}
          <div className="lg:col-span-1">
            <div className="bg-base-card border border-base-border rounded-xl shadow-lg flex flex-col h-[600px]">
              <div className="p-4 border-b border-base-border flex justify-between items-center bg-base-dark rounded-t-xl">
                 <h2 className="font-bold text-white flex items-center gap-2">
                   <span className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-danger animate-pulse' : 'bg-gray-500'}`}></span>
                   实时清算流
                 </h2>
                 <span className="text-xs text-gray-500 font-mono">{events.length} EVENTS</span>
              </div>
              
              <div className="flex-1 overflow-y-auto p-2 scroll-smooth" ref={scrollRef}>
                {events.length === 0 && connectionStatus === 'connecting' && (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500 space-y-2">
                    <div className="w-6 h-6 border-2 border-base-blue border-t-transparent rounded-full animate-spin"></div>
                    <p className="text-sm">Scanning blocks...</p>
                  </div>
                )}
                {events.length === 0 && connectionStatus === 'connected' && (
                  <div className="flex flex-col items-center justify-center h-full text-gray-500 p-6 text-center">
                    <p className="text-sm">Base is quiet. Waiting for liquidations...</p>
                  </div>
                )}
                {events.map((event) => (
                  <LiveFeedItem key={event.id} event={event} onClick={setSelectedEvent} />
                ))}
              </div>
            </div>
          </div>

        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-6 py-12 text-center text-gray-600 text-sm">
        <p>© 2025 BaseKeepers.</p>
        <p className="mt-2">Connected to Base Mainnet RPC.</p>
      </footer>

      <AnalysisModal event={selectedEvent} onClose={() => setSelectedEvent(null)} />
    </div>
  );
};

export default App;