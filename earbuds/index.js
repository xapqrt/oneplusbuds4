/**
 * Legacy Ghost-Key (:5050) entry point — retired.
 * All OnePlus Buds 4 & Ghost-Key functionality is now unified in ../server.js on http://localhost:3456.
 */
const http = require('http');

const TARGET_PORT = process.env.PORT || 3456;
const LEGACY_PORT = process.env.LEGACY_PORT || 5050;

console.log(`[Legacy Notice] earbuds/index.js (:5050) has been retired.`);
console.log(`[Legacy Notice] Use the unified server at http://localhost:${TARGET_PORT} (run: npm start or node server.js).`);

if (require.main === module) {
  const server = http.createServer((req, res) => {
    const targetUrl = `http://localhost:${TARGET_PORT}${req.url || '/'}`;
    res.writeHead(307, {
      Location: targetUrl,
      'Content-Type': 'application/json',
    });
    res.end(JSON.stringify({
      legacy: true,
      message: `Retired :${LEGACY_PORT} endpoint; redirected to unified server on :${TARGET_PORT}`,
      location: targetUrl,
    }));
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.warn(`[Legacy Notice] Port ${LEGACY_PORT} already in use; skipping redirect server.`);
      process.exit(0);
    }
    console.error('[Legacy Redirect Error]:', err.message);
    process.exit(1);
  });

  server.listen(LEGACY_PORT, () => {
    console.log(`[Legacy Redirect] Forwarding http://localhost:${LEGACY_PORT} -> http://localhost:${TARGET_PORT}`);
  });
}

module.exports = {
  retired: true,
  targetPort: TARGET_PORT,
};
