import { createSocket } from "node:dgram";

export function readProgram(packet, displayIndex) {
  // Check the envelope before digging in. UDP occasionally delivers a dog's breakfast.
  if (packet.length < 12 || packet[2] !== 0 || (packet[3] & 0xfe)) return null;
  const size = packet.readUInt16LE(0);
  if (size !== packet.length - 2 && size !== packet.length) return null;
  const unicode = Boolean(packet[3] & 1);
  let program = null;
  for (let offset = 6; offset < packet.length;) {
    if (offset + 6 > packet.length) return null;
    const index = packet.readUInt16LE(offset);
    const control = packet.readUInt16LE(offset + 2);
    const length = packet.readUInt16LE(offset + 4);
    const end = offset + 6 + length;
    if (end > packet.length) return null;
    if (index === displayIndex && !(control & 0x8000) && (!unicode || length % 2 === 0)) {
      const label = packet.toString(unicode ? "utf16le" : "ascii", offset + 6, end);
      const match = /^(\d+):[^:]+:([^\0]+)/.exec(label);
      if (match && Number(match[1]) <= 65535 && match[2].trim()) {
        program = { id: Number(match[1]), name: match[2].trim() };
      }
    }
    offset = end;
  }
  return program;
}

export function listenForRossBuses({ port, displayIndex, previewIndex, sender, onBuses, onError }) {
  const socket = createSocket("udp4");
  socket.on("error", onError);
  socket.on("message", (packet, remote) => {
    if (sender && remote.address !== sender) return;
    const program = readProgram(packet, displayIndex);
    const preview = readProgram(packet, previewIndex);
    // Keep both updates together so a take and its Preview swap arrive as one job.
    if (program || preview) onBuses({ program, preview });
  });
  socket.bind(port, "0.0.0.0");
  return socket;
}
