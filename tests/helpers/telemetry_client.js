/**
 * Mac Guardian Pro — Telemetry Client Helper
 * Provides verified HTTP and WebSocket clients against server.js (default port 3456).
 */

import http from 'node:http';
import WebSocket from 'ws';

export const SERVER_PORT = process.env.MAC_GUARDIAN_PORT || 3456;
export const BASE_URL = `http://localhost:${SERVER_PORT}`;
export const WS_URL = `ws://localhost:${SERVER_PORT}`;

export async function isServerOnline(timeoutMs = 1500) {
  return new Promise((resolve) => {
    const req = http.get(`${BASE_URL}/api/stats`, { timeout: timeoutMs }, (res) => {
      resolve(res.statusCode === 200);
      res.resume();
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
  });
}

export async function getSystemStats(timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const req = http.get(`${BASE_URL}/api/stats`, { timeout: timeoutMs }, (res) => {
      let rawData = '';
      res.on('data', (chunk) => { rawData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          resolve(parsed);
        } catch (e) {
          reject(new Error(`Failed to parse /api/stats JSON: ${e.message}`));
        }
      });
    });
    req.on('error', (err) => reject(new Error(`HTTP error fetching /api/stats: ${err.message}`)));
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout fetching /api/stats'));
    });
  });
}

export async function getEarbudsStatus(timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const req = http.get(`${BASE_URL}/api/earbuds/status`, { timeout: timeoutMs }, (res) => {
      let rawData = '';
      res.on('data', (chunk) => { rawData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          resolve(parsed);
        } catch (e) {
          reject(new Error(`Failed to parse /api/earbuds/status JSON: ${e.message}`));
        }
      });
    });
    req.on('error', (err) => reject(new Error(`HTTP error fetching /api/earbuds/status: ${err.message}`)));
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout fetching /api/earbuds/status'));
    });
  });
}

export async function postAction(actionPayload, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(actionPayload);
    const options = {
      hostname: 'localhost',
      port: SERVER_PORT,
      path: '/api/action',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data),
      },
      timeout: timeoutMs,
    };

    const req = http.request(options, (res) => {
      let rawData = '';
      res.on('data', (chunk) => { rawData += chunk; });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(rawData);
          resolve({ statusCode: res.statusCode, body: parsed });
        } catch {
          resolve({ statusCode: res.statusCode, rawBody: rawData });
        }
      });
    });

    req.on('error', (err) => reject(new Error(`HTTP error posting /api/action: ${err.message}`)));
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Timeout posting /api/action'));
    });

    req.write(data);
    req.end();
  });
}

export async function collectWebSocketMessages(options = {}) {
  const { maxMessages = 1, timeoutMs = 4000 } = options;
  return new Promise((resolve, reject) => {
    const messages = [];
    let ws;
    let timer;

    try {
      ws = new WebSocket(WS_URL);
    } catch (err) {
      return reject(new Error(`Failed to initialize WebSocket: ${err.message}`));
    }

    const cleanup = () => {
      clearTimeout(timer);
      if (ws && ws.readyState === WebSocket.OPEN) {
        ws.close();
      }
    };

    timer = setTimeout(() => {
      cleanup();
      resolve(messages);
    }, timeoutMs);

    ws.on('open', () => {
      // Connected
    });

    ws.on('message', (data) => {
      try {
        const parsed = JSON.parse(data.toString());
        messages.push(parsed);
        if (messages.length >= maxMessages) {
          cleanup();
          resolve(messages);
        }
      } catch {
        messages.push(data.toString());
      }
    });

    ws.on('error', (err) => {
      cleanup();
      reject(new Error(`WebSocket connection error: ${err.message}`));
    });
  });
}
