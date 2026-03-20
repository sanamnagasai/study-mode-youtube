import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import url from 'node:url';

let server: http.Server | null = null;
let studyModeEnabled = true;

function setStudyModeEnabled(enabled: boolean) {
  studyModeEnabled = enabled;
}

async function startProxy(port = 8888) {
  if (server) return;

  server = http.createServer((clientReq, clientRes) => {
    const parsed = url.parse(clientReq.url || '');
    const targetHost = parsed.hostname || clientReq.headers.host || '';

    const isYouTube =
      !!targetHost &&
      (targetHost.includes('youtube.com') || targetHost.includes('youtu.be'));

    const isEmbedded = clientReq.headers['x-study-embedded'] === '1';

    if (studyModeEnabled && isYouTube && !isEmbedded) {
      clientRes.writeHead(403, { 'Content-Type': 'text/plain' });
      clientRes.end('YouTube is blocked by Study Mode.');
      return;
    }

    const options: http.RequestOptions = {
      hostname: parsed.hostname || undefined,
      port: parsed.port || 80,
      path: parsed.path,
      method: clientReq.method,
      headers: clientReq.headers
    };

    const proxyReq = http.request(options, (proxyRes) => {
      clientRes.writeHead(proxyRes.statusCode || 500, proxyRes.headers);
      proxyRes.pipe(clientRes, { end: true });
    });

    proxyReq.on('error', () => {
      clientRes.writeHead(502);
      clientRes.end('Bad gateway');
    });

    clientReq.pipe(proxyReq, { end: true });
  });

  server.on('connect', (req, clientSocket, head) => {
    try {
      const { port, hostname } = new url.URL(`http://${req.url}`);
      const isYouTube =
        hostname.includes('youtube.com') || hostname.includes('youtu.be');

      if (studyModeEnabled && isYouTube) {
        clientSocket.write(
          'HTTP/1.1 403 Forbidden\r\nContent-Type: text/plain\r\n\r\nYouTube is blocked by Study Mode.'
        );
        clientSocket.end();
        return;
      }

      const serverSocket = net.connect(Number(port), hostname, () => {
        clientSocket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
        serverSocket.write(head);
        serverSocket.pipe(clientSocket);
        clientSocket.pipe(serverSocket);
      });

      serverSocket.on('error', () => {
        clientSocket.end();
      });
    } catch {
      clientSocket.end();
    }
  });

  await new Promise<void>((resolve) => server!.listen(port, resolve));
  console.log(`Standalone proxy server running on http://127.0.0.1:${port}`);
}

startProxy().catch((err) => {
  console.error(err);
  process.exit(1);
});

