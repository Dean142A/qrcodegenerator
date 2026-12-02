// scripts/seed-admin.ts
// Run with: npm run db:seed
// Or: npx tsx scripts/seed-admin.ts
import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  const username = process.env.ADMIN_USERNAME || 'admin'
  const password = process.env.ADMIN_PASSWORD || 'change-me-immediately'

  const hash = await bcrypt.hash(password, 12)

  await prisma.admin.upsert({
    where: { username },
    update: { passwordHash: hash },
    create: { username, passwordHash: hash },
  })

  console.log(`✅ Admin user "${username}" created/updated.`)
  console.log(`⚠️  Make sure to change the password before going live!`)
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect())
