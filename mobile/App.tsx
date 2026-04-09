import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ScrollView, SafeAreaView, Dimensions, Platform } from 'react-native';
import { io, Socket } from 'socket.io-client';

const { width } = Dimensions.get('window');

// For connecting to localhost emulator usually needs a specific IP, but localhost works for web + ios simulator.
// For Android emulator, it's 10.0.2.2. Assuming web testing (localhost).
const SOCKET_URL = 'http://localhost:4000';

type Zone = { id: string; name: string };
const ZONES: Zone[] = [
  { id: 'gate_n', name: 'North Gate' },
  { id: 'gate_s', name: 'South Gate' },
  { id: 'conc_east', name: 'East Concourse' },
  { id: 'conc_west', name: 'West Concourse' },
  { id: 'concession_1', name: 'Burger Stand 1' },
  { id: 'concession_2', name: 'Beverage Bar' },
  { id: 'restroom_n', name: 'North Restrooms' },
  { id: 'restroom_s', name: 'South Restrooms' }
];

export default function App() {
  const [gameState, setGameState] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'ticket' | 'queue' | 'map'>('ticket');
  const [virtualQueue, setVirtualQueue] = useState<string | null>(null);

  useEffect(() => {
    const socket: Socket = io(SOCKET_URL);
    socket.on('stadiumUpdate', (data) => setGameState(data));
    return () => { socket.disconnect(); };
  }, []);

  const renderTicket = () => (
    <View style={styles.cardContainer}>
      <View style={styles.ticketHeader}>
        <Text style={styles.ticketTitle}>SPORTIFY PASS</Text>
        <View style={styles.verifiedBadge}>
          <Text style={styles.badgeText}>FACE ID VERIFIED ✓</Text>
        </View>
      </View>
      
      <View style={styles.ticketBody}>
        <View style={styles.qrPlaceholder}>
          <View style={[styles.qrLine, { width: '80%' }]} />
          <View style={[styles.qrLine, { width: '40%' }]} />
          <View style={[styles.qrLine, { width: '90%' }]} />
          <View style={[styles.qrLine, { width: '60%' }]} />
        </View>
        
        <View style={styles.ticketInfoGrid}>
          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>SECTION</Text>
            <Text style={styles.infoValue}>142</Text>
          </View>
          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>ROW</Text>
            <Text style={styles.infoValue}>M</Text>
          </View>
          <View style={styles.infoCol}>
            <Text style={styles.infoLabel}>SEAT</Text>
            <Text style={styles.infoValue}>12</Text>
          </View>
        </View>
      </View>
      <View style={styles.ticketFooter}>
        <TouchableOpacity style={styles.magicButton}>
          <Text style={styles.magicButtonText}>Add to Apple Wallet</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const joinVirtualQueue = (zoneId: string) => {
    setVirtualQueue(zoneId);
  };

  const renderQueues = () => {
    if (!gameState) return <Text style={styles.loadingText}>Connecting to Stadium Network...</Text>;
    
    // Filter only concessions and restrooms for queue joining
    const queueZones = ZONES.filter(z => z.id.startsWith('conc') || z.id.startsWith('rest'));

    return (
      <ScrollView showsVerticalScrollIndicator={false}>
        {virtualQueue && (
           <View style={styles.activeQueueBanner}>
             <Text style={styles.activeQueueTitle}>You are in a virtual line!</Text>
             <Text style={styles.activeQueueSub}>We will notify you when it's your turn for {ZONES.find(z => z.id === virtualQueue)?.name}.</Text>
             <TouchableOpacity style={styles.cancelButton} onPress={() => setVirtualQueue(null)}>
               <Text style={styles.cancelButtonText}>Leave Line</Text>
             </TouchableOpacity>
           </View>
        )}

        <Text style={styles.sectionTitle}>Smart Queuing Options</Text>
        {queueZones.map(zone => {
          const qData = gameState.queues[zone.id];
          if (!qData) return null;
          
          const isHigh = qData.waitTime > 7;
          return (
            <View key={zone.id} style={[styles.queueItem, isHigh ? styles.queueHigh : {}]}>
              <View>
                <Text style={styles.queueName}>{zone.name}</Text>
                <Text style={styles.queuePeople}>{qData.length} people ahead</Text>
              </View>
              <View style={styles.queueRight}>
                <Text style={[styles.queueWait, isHigh ? { color: '#ef4444' } : {}]}>{qData.waitTime} min</Text>
                {!virtualQueue && (
                  <TouchableOpacity 
                    style={styles.joinButton} 
                    onPress={() => joinVirtualQueue(zone.id)}
                  >
                    <Text style={styles.joinButtonText}>Join Line</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}
      </ScrollView>
    );
  };

  const renderMap = () => {
    if (!gameState) return <Text style={styles.loadingText}>Syncing Map Data...</Text>;
    
    return (
      <View style={styles.mapContainer}>
        <Text style={styles.sectionTitle}>Live Crowd Heatmap</Text>
        <Text style={styles.mapSub}>Real-time density powered by sensors</Text>
        
        <View style={styles.mapVisuals}>
          {ZONES.map(zone => {
            const hData = gameState.heatmap[zone.id];
            if (!hData) return null;
            const density = hData.density;
            let bgColor = 'rgba(16, 185, 129, 0.4)';
            if (density > 30) bgColor = 'rgba(245, 158, 11, 0.6)';
            if (density > 70) bgColor = 'rgba(239, 68, 68, 0.8)';

            return (
              <View key={zone.id} style={styles.mapPoint}>
                <Text style={styles.mapPointName}>{zone.name}</Text>
                <View style={[styles.mapPointCircle, { backgroundColor: bgColor, transform: [{ scale: 1 + (density / 100) }] }]}>
                  <Text style={styles.mapPointText}>{density}%</Text>
                </View>
              </View>
            );
          })}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>Sportify</Text>
        <View style={[styles.statusDot, { backgroundColor: gameState ? '#10b981' : '#ef4444' }]} />
      </View>

      <View style={styles.contentArea}>
        {activeTab === 'ticket' && renderTicket()}
        {activeTab === 'queue' && renderQueues()}
        {activeTab === 'map' && renderMap()}
      </View>

      <View style={styles.tabBar}>
        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('ticket')}>
          <Text style={[styles.tabText, activeTab === 'ticket' && styles.tabActive]}>My Ticket</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('queue')}>
          <Text style={[styles.tabText, activeTab === 'queue' && styles.tabActive]}>Smart Queue</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabItem} onPress={() => setActiveTab('map')}>
          <Text style={[styles.tabText, activeTab === 'map' && styles.tabActive]}>Live Map</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0a0e17'
  },
  headerBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)'
  },
  headerTitle: {
    color: '#06b6d4',
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: -1
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    boxShadow: '0 0 10px rgba(16, 185, 129, 0.5)' as any,
  },
  contentArea: {
    flex: 1,
    padding: 20,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
    paddingBottom: Platform.OS === 'ios' ? 20 : 0
  },
  tabItem: {
    flex: 1,
    paddingVertical: 15,
    alignItems: 'center'
  },
  tabText: {
    color: '#94a3b8',
    fontSize: 14,
    fontWeight: '600'
  },
  tabActive: {
    color: '#06b6d4'
  },
  
  // TICKET COMPONENT
  cardContainer: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 24,
    padding: 24,
    borderColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1,
    marginTop: 20
  },
  ticketHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 30
  },
  ticketTitle: {
    color: '#fff',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2
  },
  verifiedBadge: {
    backgroundColor: 'rgba(16, 185, 129, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  badgeText: {
    color: '#10b981',
    fontSize: 10,
    fontWeight: 'bold'
  },
  ticketBody: {
    alignItems: 'center',
    marginBottom: 40
  },
  qrPlaceholder: {
    width: 150,
    height: 150,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 16,
    padding: 20,
    justifyContent: 'space-between',
    marginBottom: 30
  },
  qrLine: {
    height: 15,
    backgroundColor: '#0a0e17',
    borderRadius: 4
  },
  ticketInfoGrid: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-around',
    borderTopColor: 'rgba(255,255,255,0.1)',
    borderTopWidth: 1,
    paddingTop: 20
  },
  infoCol: {
    alignItems: 'center'
  },
  infoLabel: {
    color: '#94a3b8',
    fontSize: 12,
    marginBottom: 5,
    letterSpacing: 1
  },
  infoValue: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold'
  },
  ticketFooter: {
    alignItems: 'center'
  },
  magicButton: {
    backgroundColor: '#fff',
    paddingVertical: 14,
    paddingHorizontal: 40,
    borderRadius: 30
  },
  magicButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 16
  },
  
  // SHARED & LISTS
  loadingText: {
    color: '#94a3b8',
    textAlign: 'center',
    marginTop: 100
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 20
  },
  activeQueueBanner: {
    backgroundColor: 'rgba(139, 92, 246, 0.2)',
    borderColor: '#8b5cf6',
    borderWidth: 1,
    padding: 20,
    borderRadius: 16,
    marginBottom: 30,
    alignItems: 'center'
  },
  activeQueueTitle: {
    color: '#8b5cf6',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5
  },
  activeQueueSub: {
    color: '#f1f5f9',
    textAlign: 'center',
    marginBottom: 15
  },
  cancelButton: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    paddingVertical: 8,
    paddingHorizontal: 20,
    borderRadius: 20
  },
  cancelButtonText: {
    color: '#ef4444'
  },
  queueItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    padding: 20,
    borderRadius: 16,
    marginBottom: 15
  },
  queueHigh: {
    borderColor: 'rgba(239, 68, 68, 0.3)',
    backgroundColor: 'rgba(239, 68, 68, 0.05)'
  },
  queueName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4
  },
  queuePeople: {
    color: '#94a3b8',
    fontSize: 12
  },
  queueRight: {
    alignItems: 'flex-end',
    gap: 10
  },
  queueWait: {
    color: '#10b981',
    fontWeight: 'bold',
    fontSize: 18
  },
  joinButton: {
    backgroundColor: '#06b6d4',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 8
  },
  joinButtonText: {
    color: '#000',
    fontWeight: 'bold',
    fontSize: 12
  },
  
  // MAP COMPONENT
  mapContainer: {
    flex: 1
  },
  mapSub: {
    color: '#94a3b8',
    marginBottom: 30
  },
  mapVisuals: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 20
  },
  mapPoint: {
    width: '45%',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
    padding: 15,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)'
  },
  mapPointName: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 15,
    fontWeight: '500'
  },
  mapPointCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center'
  },
  mapPointText: {
    color: '#fff',
    fontWeight: 'bold'
  }
});
