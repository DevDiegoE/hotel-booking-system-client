const { spawnSync } = require('child_process');
const path = require('path');

const threshold = 80;
const ngBinary = path.join(
  __dirname,
  '..',
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'ng.cmd' : 'ng'
);

const result = spawnSync(
  ngBinary,
  ['test', '--watch=false', '--browsers=ChromeHeadless', '--code-coverage'],
  { encoding: 'utf8' }
);

if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);

if (result.status !== 0) {
  process.exit(result.status || 1);
}

const metrics = ['Statements', 'Branches', 'Functions', 'Lines'];
const failures = metrics
  .map((metric) => {
    const match = result.stdout.match(new RegExp(`${metric}\\s*:\\s*([\\d.]+)%`));
    return match ? { metric, value: Number(match[1]) } : { metric, value: NaN };
  })
  .filter(({ value }) => Number.isNaN(value) || value < threshold);

if (failures.length > 0) {
  console.error(
    `Coverage gate failed. Required ${threshold}% for statements, branches, functions and lines.`
  );
  for (const { metric, value } of failures) {
    console.error(`- ${metric}: ${Number.isNaN(value) ? 'not found' : `${value}%`}`);
  }
  process.exit(1);
}

console.log(`Coverage gate passed: all metrics are >= ${threshold}%.`);
