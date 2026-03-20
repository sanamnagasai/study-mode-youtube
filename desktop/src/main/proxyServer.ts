import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import url from 'node:url';
import axios from "axios";

function buildYouTubeUrl(req: http.IncomingMessage): string {
  const raw = req.url || "";
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  const host = req.headers.host || "www.youtube.com";
  const path = raw.startsWith("/") ? raw : "/" + raw;
  return `https://${host}${path}`;
}

async function checkVideo(url: string) {
  try {
    const res = await axios.post("http://127.0.0.1:8000/videos/check", { url });
    return res.data.decision;
  } catch (err) {
    console.error("Backend error:", err);
    return "allow";
  }
}

let server: http.Server | null = null;
let studyModeEnabled = false;

export function setStudyModeEnabled(enabled: boolean) {
  studyModeEnabled = enabled;
}

export async function startProxy(port = 8888) {
  if (server) return;

  server = http.createServer(async (clientReq, clientRes) => {
    const parsed = url.parse(clientReq.url || '');
    const targetHost = parsed.hostname || clientReq.headers.host || '';

    const isYouTube =
      !!targetHost &&
      (targetHost.includes('youtube.com') || targetHost.includes('youtu.be'));

    const isEmbedded = clientReq.headers['x-study-embedded'] === '1';

    if (studyModeEnabled && isYouTube && !isEmbedded) {
      const fullUrl = buildYouTubeUrl(clientReq);
      const decision = await checkVideo(fullUrl);
  
      if (decision === "block") {
          clientRes.writeHead(403, { 'Content-Type': 'text/plain' });
          clientRes.end('Blocked by Study Mode AI');
          return;
      }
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
  console.log(`Proxy server running on http://127.0.0.1:${port}`);
}

export async function stopProxy() {
  if (!server) return;
  await new Promise<void>((resolve) => server!.close(() => resolve()));
  server = null;
}