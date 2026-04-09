import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';

const app = express();
app.use(cors());

const server = createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const ZONES = [
  { id: 'gate_n', name: 'North Gate', type: 'gate' },
  { id: 'gate_s', name: 'South Gate', type: 'gate' },
  { id: 'conc_east', name: 'East Concourse', type: 'concourse' },
  { id: 'conc_west', name: 'West Concourse', type: 'concourse' },
  { id: 'concession_1', name: 'Burger Stand 1', type: 'concession' },
  { id: 'concession_2', name: 'Beverage Bar', type: 'concession' },
  { id: 'restroom_n', name: 'North Restrooms', type: 'restroom' },
  { id: 'restroom_s', name: 'South Restrooms', type: 'restroom' }
];

let globalState = {
  activeAttendees: 0,
  queues: {},
  heatmap: {}
};

// Initialize random data
ZONES.forEach(zone => {
  globalState.queues[zone.id] = { waitTime: Math.floor(Math.random() * 10), length: Math.floor(Math.random() * 50) };
  globalState.heatmap[zone.id] = { density: Math.floor(Math.random() * 100) };
});

function simulateTick() {
  // Randomly fluctuate states
  globalState.activeAttendees = 42500 + Math.floor(Math.random() * 500);

  ZONES.forEach(zone => {
    // Modify queue wait times a bit
    let queueObj = globalState.queues[zone.id];
    queueObj.waitTime = Math.max(0, queueObj.waitTime + (Math.random() > 0.5 ? 1 : -1));
    queueObj.length = Math.max(0, queueObj.length + (Math.floor(Math.random() * 5) - 2));

    // Density 0-100
    let heatObj = globalState.heatmap[zone.id];
    heatObj.density = Math.max(0, Math.min(100, heatObj.density + (Math.floor(Math.random() * 10) - 5)));
  });

  io.emit('stadiumUpdate', globalState);
}

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  // Send initial state immediately
  socket.emit('stadiumUpdate', globalState);
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

setInterval(simulateTick, 2000); // Send an update every 2 seconds

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => {
  console.log(`Simulator Digital Twin running on port ${PORT}`);
});
