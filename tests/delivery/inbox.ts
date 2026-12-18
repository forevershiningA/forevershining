import { createServer, type Socket } from 'node:net';
import { once } from 'node:events';

// Plain SMTP on an ephemeral loopback port. No relay, filesystem or DNS.
export async function openInbox() {
  const messages: { recipients: string[]; source: string }[] = [];
  const sockets = new Set<Socket>();
  const server = createServer((socket) => {
    sockets.add(socket);
    socket.once('close', () => sockets.delete(socket));
    socket.on('error', () => socket.destroy());
    socket.setEncoding('utf8');
    socket.setTimeout(10000, () => socket.destroy());
    const reply = (line: string) => socket.write(line + '\r\n');
    let pending = '';
    let recipients: string[] = [];
    let lines: string[] | undefined;
    reply('220 localhost');
    socket.on('data', (chunk) => {
      pending += chunk;
      let end;
      while ((end = pending.indexOf('\r\n')) >= 0) {
        const line = pending.slice(0, end);
        pending = pending.slice(end + 2);
        if (lines) {
          if (line !== '.') {
            lines.push(line.replace(/^\.\./, '.'));
            continue;
          }
          messages.push({ recipients, source: lines.join('\r\n') });
          lines = undefined;
          recipients = [];
          reply('250 Accepted');
        } else if (/^(EHLO|HELO|MAIL FROM:)/i.test(line))
          reply('250 localhost');
        else if (/^RCPT TO:/i.test(line)) {
          recipients.push(line.split('<')[1].split('>')[0]);
          reply('250 OK');
        } else if (line === 'DATA') {
          lines = [];
          reply('354 Send message');
        } else if (line === 'QUIT') socket.end('221 Bye\r\n');
        else reply('502 Unsupported');
      }
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string')
    throw Error('SMTP listener unavailable');
  return {
    port: address.port,
    messages,
    async close() {
      for (const socket of sockets) socket.destroy();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}
