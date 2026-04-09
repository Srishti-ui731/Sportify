"use client"

import { useEffect, useState } from 'react';
import { io } from 'socket.io-client';

export default function MissionControl() {
  const [gameState, setGameState] = useState<any>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const socket = io('http://localhost:4000');

    socket.on('connect', () => {
      setConnected(true);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('stadiumUpdate', (data) => {
      setGameState(data);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const getDensityColor = (density: number) => {
    if (density < 30) return 'rgba(16, 185, 129, 0.4)'; // Green - Low
    if (density < 70) return 'rgba(245, 158, 11, 0.6)'; // Yellow - Med
    return 'rgba(239, 68, 68, 0.8)'; // Red - High
  };

  const getHeatmapZones = () => {
    if (!gameState) return null;
    
    return Object.entries(gameState.heatmap).map(([id, data]: [string, any]) => {
      const zoneConfig = ZONES.find(z => z.id === id);
      if (!zoneConfig) return null;

      const size = 80 + (data.density * 0.5); // Dynamic size based on density
      
      return (
        <div 
          key={id} 
          id={id}
          className="heatmap-zone"
          style={{
            backgroundColor: getDensityColor(data.density),
            boxShadow: `0 0 ${data.density}px ${getDensityColor(data.density)}`,
            width: `${size}px`,
            height: `${size}px`,
          }}
        >
          <span className="zone-density">{data.density}%</span>
          <span className="zone-name">{zoneConfig.name}</span>
        </div>
      );
    });
  };

  const getQueueSeverity = (waitTime: number) => {
    if (waitTime > 7) return 'high';
    if (waitTime > 4) return 'medium';
    return 'low';
  };

  return (
    <div className="dashboard-container">
      <header className="header">
        <div className="logo-container">
          <h1>Sportify</h1>
          <div className="logo-subtitle">Mission Control • Live Operations</div>
        </div>
        <div className={`status-badge ${connected ? '' : 'disconnected'}`}>
          <div className="pulse" style={{ backgroundColor: connected ? 'var(--success)' : 'var(--danger)', animation: connected ? 'pulse-animation 2s infinite' : 'none' }}></div>
          {connected ? 'LIVE CONNECTION' : 'OFFLINE'}
        </div>
      </header>

      <div className="kpi-grid">
        <div className="glass-card kpi-card">
          <div className="kpi-value">{gameState?.activeAttendees?.toLocaleString() || '---'}</div>
          <div className="kpi-label">Active Attendees</div>
        </div>
        <div className="glass-card kpi-card">
          <div className="kpi-value">
            {gameState ? 
              (Object.values(gameState.queues).reduce((acc: any, val: any) => acc + val.waitTime, 0) as number / 8).toFixed(1) 
              : '-'}m
          </div>
          <div className="kpi-label">Avg Wait Time</div>
        </div>
        <div className="glass-card kpi-card">
          <div className="kpi-value">{connected ? '99.9%' : '--'}</div>
          <div className="kpi-label">System Health</div>
        </div>
      </div>

      <div className="grid-layout">
        <main>
          <div className="glass-card" style={{ height: '100%' }}>
            <h2 className="card-title">Live Crowd Heatmap</h2>
            <div className="heatmap-container">
              <div className="stadium-map">
                <div className="stadium-field"></div>
                {getHeatmapZones()}
              </div>
            </div>
          </div>
        </main>

        <aside>
          <div className="glass-card">
            <h2 className="card-title">Live Queues</h2>
            <div className="queue-list">
              {gameState?.queues && Object.entries(gameState.queues).map(([id, data]: [string, any]) => {
                const zone = ZONES.find(z => z.id === id);
                if (!zone) return null;
                const severity = getQueueSeverity(data.waitTime);
                
                return (
                  <div key={id} className={`queue-item ${severity}`}>
                    <div className="queue-info">
                      <h4>{zone.name}</h4>
                      <p>{data.length} people in line</p>
                    </div>
                    <div className="wait-time">
                      {data.waitTime} <span>min</span>
                    </div>
                  </div>
                );
              })}
              {!gameState && <p style={{color: 'var(--text-muted)'}}>Waiting for telemetry data...</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

// Keep ZONES handy for mapping IDs to names
const ZONES = [
  { id: 'gate_n', name: 'North Gate' },
  { id: 'gate_s', name: 'South Gate' },
  { id: 'conc_east', name: 'East Conc' },
  { id: 'conc_west', name: 'West Conc' },
  { id: 'concession_1', name: 'Burger 1' },
  { id: 'concession_2', name: 'Bev Bar' },
  { id: 'restroom_n', name: 'Restroom N' },
  { id: 'restroom_s', name: 'Restroom S' }
];
