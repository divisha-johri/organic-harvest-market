const autocannon = require('autocannon');

const BASE_URL = process.env.LOAD_TEST_URL || 'http://localhost:5000';
const DURATION_SECONDS = Number(process.env.LOAD_TEST_DURATION) || 10;
const CONNECTIONS = Number(process.env.LOAD_TEST_CONNECTIONS) || 25;

function runScenario(title, path) {
  return new Promise((resolve, reject) => {
    const instance = autocannon(
      {
        url: `${BASE_URL}${path}`,
        connections: CONNECTIONS,
        duration: DURATION_SECONDS,
        pipelining: 1,
      },
      (err, result) => {
        if (err) return reject(err);
        resolve({ title, path, result });
      }
    );

    autocannon.track(instance, { renderProgressBar: false, renderLatencyTable: false });
  });
}

async function main() {
  console.log(
    `[LoadTest] Target=${BASE_URL}, connections=${CONNECTIONS}, duration=${DURATION_SECONDS}s per endpoint`
  );

  const scenarios = [
    ['Health Check', '/api/health'],
    ['Product List (cached)', '/api/products?limit=12'],
    ['Farms List (cached)', '/api/farms'],
  ];

  const summary = [];
  for (const [title, path] of scenarios) {
    const { result } = await runScenario(title, path);
    summary.push({
      Endpoint: path,
      'Req/sec (avg)': Math.round(result.requests.average),
      'Latency p50 (ms)': result.latency.p50,
      'Latency p99 (ms)': result.latency.p99,
      '2xx': result['2xx'],
      'Non-2xx': result.non2xx,
      Errors: result.errors,
      Timeouts: result.timeouts,
    });
  }

  console.log('\n=== Autocannon Load Test Summary ===');
  console.table(summary);
}

main().catch((err) => {
  console.error('[LoadTest] Failed:', err);
  process.exit(1);
});
