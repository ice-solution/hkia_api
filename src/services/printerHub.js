let io = null;

const locationRoom = (location) => `location:${location}`;

const initPrinterHub = (socketIo) => {
  io = socketIo;

  io.on('connection', (socket) => {
    const location = String(socket.handshake.query.location || '').trim();
    if (!location) {
      socket.emit('error_message', { message: '連線時必須提供 location query，例如 /printer-ws?location=HKIA T1' });
      socket.disconnect(true);
      return;
    }

    socket.join(locationRoom(location));
    socket.data.location = location;
    socket.emit('subscribed', { location });

    socket.on('disconnect', () => {
      // no-op; room membership cleaned by socket.io
    });
  });
};

const emitPrintJob = (location, sessionPayload) => {
  if (!io || !location) return;
  io.to(locationRoom(location)).emit('print_job', sessionPayload);
};

const emitPrintStatusUpdated = (location, sessionPayload) => {
  if (!io || !location) return;
  io.to(locationRoom(location)).emit('print_status_updated', sessionPayload);
};

module.exports = {
  initPrinterHub,
  emitPrintJob,
  emitPrintStatusUpdated,
};
