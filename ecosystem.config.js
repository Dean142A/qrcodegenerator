// ecosystem.config.js
// Production deployment config for PM2
// Requires tsx: npm install tsx (already in devDependencies)

module.exports = {
  apps: [
    {
      name: 'deao-qr-web',
      script: 'node_modules/.bin/next',
      args: 'start',
      instances: 2,
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      max_memory_restart: '512M',
    },
    {
      name: 'deao-qr-worker',
      script: 'workers/emailWorker.ts',
      interpreter: 'node_modules/.bin/tsx',
      instances: 1,
      env: {
        NODE_ENV: 'production',
      },
      max_memory_restart: '256M',
      restart_delay: 5000,
    },
  ],
}
