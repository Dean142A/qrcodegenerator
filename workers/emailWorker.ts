// workers/emailWorker.ts
// Run separately: npx ts-node workers/emailWorker.ts
import { startEmailWorker } from '../lib/emailQueue'

console.log('🚀 Starting email worker...')
const worker = startEmailWorker()

process.on('SIGINT', async () => {
  await worker.close()
  process.exit(0)
})
