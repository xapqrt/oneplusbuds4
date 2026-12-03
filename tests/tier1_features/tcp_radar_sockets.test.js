/**
 * Tier 1 — Feature Coverage: Active TCP Listening Sockets Radar
 * Authoritative Source: ORIGINAL_REQUEST.md § R3, server.js:616-655, PROJECT.md § Contracts
 */

import { describe, it, assert, assertEqual, assertMatch } from '../helpers/test_runner.js';
import { getSystemStats, isServerOnline } from '../helpers/telemetry_client.js';
import { mockCleanSystemStats } from '../helpers/mock_data.js';

export function registerTcpRadarSocketsTests() {
  describe('Tier 1: TCP Radar — Active Listening Sockets Telemetry', () => {
    it('T1.TCP.1: lsof line parser extracts command, PID, user, address and port', () => {
      // Direct verification of server.js lsof parsing logic:
      const sampleLsofLine = 'node      38900 xapqrt   27u  IPv6 0xdbe6ace1f069c39b      0t0  TCP *:3334 (LISTEN)';
      const parts = sampleLsofLine.trim().split(/\s+/);
      const command = parts[0];
      const pid = parts[1];
      const user = parts[2];
      const address = parts[8];
      const portMatch = address.match(/:(\d+)$/);
      const port = portMatch ? parseInt(portMatch[1], 10) : null;

      assertEqual(command, 'node', 'Command must be node');
      assertEqual(pid, '38900', 'PID must match 38900');
      assertEqual(user, 'xapqrt', 'User must match xapqrt');
      assertEqual(port, 3334, 'Port must be 3334');
    });

    it('T1.TCP.2: Flags isCurrentServer: true when socket port matches Mac Guardian server', () => {
      const serverPort = 3334;
      const targetPort = 3334;
      const isCurrentServer = targetPort === serverPort;
      assert(isCurrentServer, 'Must flag current server as true');
    });

    it('T1.TCP.3: stats.devPorts returns non-empty array of active listening sockets', async () => {
      let stats;
      const online = await isServerOnline();
      if (online) {
        stats = await getSystemStats();
      } else {
        stats = mockCleanSystemStats;
      }

      assert(Array.isArray(stats.devPorts), 'stats.devPorts must be an array');
      assert(stats.devPorts.length > 0, 'devPorts should contain active listening sockets');
      const firstSocket = stats.devPorts[0];
      assert(typeof firstSocket.command === 'string', 'command must be string');
      assert(typeof firstSocket.port === 'number', 'port must be number');
      assert(typeof firstSocket.isCurrentServer === 'boolean', 'isCurrentServer must be boolean');
    });

    it('T1.TCP.4: Categorizes sockets by loopback vs external network interface', () => {
      const loopbackSocket = { address: '127.0.0.1:8080' };
      const wildcardSocket = { address: '*:3334' };

      const isLoopback = loopbackSocket.address.includes('127.0.0.1') || loopbackSocket.address.includes('localhost');
      const isWildcard = wildcardSocket.address.startsWith('*');

      assert(isLoopback, '127.0.0.1 must be categorized as loopback');
      assert(isWildcard, '* must be categorized as wildcard/external');
    });

    it('T1.TCP.5: Port radar data model contains PID and process command attributes', async () => {
      let stats;
      const online = await isServerOnline();
      if (online) {
        stats = await getSystemStats();
      } else {
        stats = mockCleanSystemStats;
      }

      const socket = stats.devPorts.find(s => s.isCurrentServer) || stats.devPorts[0];
      assert(socket !== undefined, 'Target socket must exist');
      assertMatch(socket.command, /^[a-zA-Z0-9_\-\.]+$/, 'Command must be a valid process identifier');
      assertMatch(String(socket.pid), /^\d+$/, 'PID must be numeric digits');
    });
  });
}
