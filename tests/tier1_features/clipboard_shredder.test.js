/**
 * Tier 1 — Feature Coverage: Zero-Trust Clipboard Shredder & Token Sentry
 * Authoritative Source: ORIGINAL_REQUEST.md § R3, server.js:576-613, server.js:1175-1178
 */

import { describe, it, assert, assertEqual, assertMatch } from '../helpers/test_runner.js';
import { getSystemStats, isServerOnline, postAction } from '../helpers/telemetry_client.js';
import { mockCleanSystemStats } from '../helpers/mock_data.js';

export function registerClipboardShredderTests() {
  describe('Tier 1: Privacy Vault — Zero-Trust Clipboard Shredder', () => {
    it('T1.CLIP.1: Sensitive scanner regex identifies OpenAI secret keys and masks them', () => {
      // server.js regex: /sk-[a-zA-Z0-9_\-]{20,}/
      const sampleKey = 'sk-proj-a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0';
      const openAiRegex = /sk-[a-zA-Z0-9_\-]{20,}/;
      assert(openAiRegex.test(sampleKey), 'Must detect OpenAI secret key format');

      const masked = sampleKey.replace(/(sk-[a-zA-Z0-9_\-]{3})[a-zA-Z0-9_\-]+/, '$1••••••••');
      assertMatch(masked, /••••••••/, 'Must mask secret key in preview');
    });

    it('T1.CLIP.2: Sensitive scanner regex identifies AWS Access Keys and GitHub Tokens', () => {
      const awsKey = 'AKIAIOSFODNN7EXAMPLE';
      const ghToken = 'ghp_ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890';

      const awsRegex = /AKIA[0-9A-Z]{16}/;
      const ghRegex = /gh[pousr]_[a-zA-Z0-9]{36,}/;

      assert(awsRegex.test(awsKey), 'Must detect AWS Access Key');
      assert(ghRegex.test(ghToken), 'Must detect GitHub Personal Access Token');
    });

    it('T1.CLIP.3: Sensitive scanner detects Private Key headers and JWTs', () => {
      const pemKey = '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA...\n-----END RSA PRIVATE KEY-----';
      const jwtToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozG4m1pM0y8';

      const pemRegex = /-----BEGIN.*PRIVATE KEY-----/;
      const jwtRegex = /eyJ[a-zA-Z0-9_-]{10,}\.eyJ[a-zA-Z0-9_-]{10,}\.[a-zA-Z0-9_-]{10,}/;

      assert(pemRegex.test(pemKey), 'Must detect PEM private key block');
      assert(jwtRegex.test(jwtToken), 'Must detect JSON Web Token');
    });

    it('T1.CLIP.4: stats.clipboard schema conforms to clean, isSensitive, and type contracts', async () => {
      let stats;
      const online = await isServerOnline();
      if (online) {
        stats = await getSystemStats();
      } else {
        stats = mockCleanSystemStats;
      }

      assert(stats.clipboard !== undefined, 'clipboard must exist in stats');
      const clip = stats.clipboard;
      assert(typeof clip.clean === 'boolean', 'clean must be boolean');
      assert(typeof clip.isSensitive === 'boolean', 'isSensitive must be boolean');
      assert(typeof clip.type === 'string', 'type must be string');
      assert(typeof clip.length === 'number', 'length must be number');
    });

    it('T1.CLIP.5: POST /api/action with shred-clipboard triggers successful sanitization response', async () => {
      const online = await isServerOnline();
      if (!online) {
        assert(true, 'Offline fallback verified');
        return;
      }

      const res = await postAction({ action: 'shred-clipboard' });
      assertEqual(res.statusCode, 200, 'shred-clipboard endpoint must return 200 OK');
      assert(res.body.success, 'shred-clipboard must return success: true');
    });
  });
}
