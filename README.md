# Deao QR — Complete Setup & Deployment Guide

## 🏗 Project Structure

```
deao-qr/
├── app/
│   ├── page.tsx                    # Landing page (QR generator form)
│   ├── layout.tsx                  # Root layout
│   ├── globals.css                 # Global styles
│   ├── api/
│   │   ├── generate/route.ts       # POST: generate QR | GET: check slug
│   │   ├── manage/route.ts         # GET: analytics by token
│   │   ├── report/route.ts         # POST: abuse report
│   │   └── admin/
│   │       ├── login/route.ts      # POST: admin login | DELETE: logout
│   │       ├── qrcodes/route.ts    # GET: list QRs | PATCH: block/delete
│   │       └── reports/route.ts    # GET: list reports | PATCH: update status
│   ├── r/[slug]/route.ts           # Dynamic QR redirect
│   ├── s/[id]/route.ts             # Static QR redirect
│   ├── manage/[token]/page.tsx     # User analytics dashboard
│   ├── report/[qrId]/page.tsx      # Abuse report form
│   └── admin/
│       ├── page.tsx                # Redirect to login or dashboard
│       ├── login/page.tsx          # Admin login form
│       └── dashboard/page.tsx      # Full admin dashboard
├── lib/
│   ├── prisma.ts                   # Prisma client singleton
│   ├── redis.ts                    # Redis client
│   ├── emailQueue.ts               # BullMQ email queue
│   ├── qrGenerator.ts              # QR code generation
│   ├── rateLimit.ts                # IP-based rate limiting
│   └── auth.ts                     # JWT auth, reserved slugs, IP util
├── prisma/schema.prisma            # Database schema
├── workers/emailWorker.ts          # Background email worker
├── scripts/seed-admin.ts           # Create admin user
├── nginx.conf                      # Nginx config
├── ecosystem.config.js             # PM2 config
└── .env.example                    # Environment variables template
```

---

## ⚙️ Local Development Setup

### 1. Clone & install

```bash
git clone <your-repo>
cd deao-qr
npm install
```

### 2. Setup environment

```bash
cp .env.example .env
# Edit .env with your values
```

### 3. Start PostgreSQL and Redis

```bash
# With Docker:
docker run -d --name deao-pg -e POSTGRES_DB=deao_qr -e POSTGRES_USER=postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 postgres:14
docker run -d --name deao-redis -p 6379:6379 redis:7
```

### 4. Run migrations & generate Prisma client

```bash
npm run db:generate
npm run db:push
```

### 5. Seed admin user

```bash
ADMIN_USERNAME=admin ADMIN_PASSWORD=your-password npx ts-node scripts/seed-admin.ts
```

### 6. Start development server

```bash
npm run dev
# In another terminal:
npx ts-node workers/emailWorker.ts
```

---

## 🚀 Production Deployment (Ubuntu VPS)

### 1. Server setup

```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Install PostgreSQL 14
sudo apt install -y postgresql postgresql-contrib

# Install Redis
sudo apt install -y redis-server
sudo systemctl enable redis-server

# Install PM2
npm install -g pm2

# Install Nginx
sudo apt install -y nginx certbot python3-certbot-nginx
```

### 2. PostgreSQL setup

```bash
sudo -u postgres psql
CREATE DATABASE deao_qr;
CREATE USER deao_user WITH PASSWORD 'your-strong-password';
GRANT ALL PRIVILEGES ON DATABASE deao_qr TO deao_user;
\q
```

### 3. Upload & build

```bash
# On your local machine:
rsync -avz --exclude node_modules --exclude .next . user@your-vps:/var/www/deao-qr/

# On VPS:
cd /var/www/deao-qr
npm install --production=false
npm run db:generate
npm run db:migrate  # or: npx prisma migrate deploy
ADMIN_USERNAME=admin ADMIN_PASSWORD=your-secure-password npx ts-node scripts/seed-admin.ts
npm run build
```

### 4. Configure environment

```bash
# Edit .env with production values
nano .env
```

Required values:
```
DATABASE_URL=postgresql://deao_user:your-strong-password@localhost:5432/deao_qr
REDIS_URL=redis://localhost:6379
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_USER=noreply@deaostudios.cloud
SMTP_PASS=your-smtp-password
SMTP_FROM=Deao QR <noreply@deaostudios.cloud>
REPORT_EMAIL=hello@deaostudios.cloud
NEXT_PUBLIC_BASE_URL=https://qr.deaostudios.cloud
BASE_URL=https://qr.deaostudios.cloud
ADMIN_SECRET_KEY=<random-64-char-string>
JWT_SECRET=<another-random-64-char-string>
```

### 5. Start with PM2

```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup  # Follow the printed command
```

### 6. Nginx & SSL

```bash
# Copy nginx config
sudo cp nginx.conf /etc/nginx/sites-available/deao-qr
sudo ln -s /etc/nginx/sites-available/deao-qr /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx

# Get SSL cert
sudo certbot --nginx -d qr.deaostudios.cloud
```

### 7. Firewall

```bash
sudo ufw enable
sudo ufw allow 22
sudo ufw allow 80
sudo ufw allow 443
sudo ufw deny 3000   # Block direct access to app port
```

---

## ✅ Post-Deploy Checklist

- [ ] DNS `qr.deaostudios.cloud` → VPS IP
- [ ] SSL certificate active and auto-renewing
- [ ] `https://qr.deaostudios.cloud` loads correctly
- [ ] QR generation works end-to-end
- [ ] Email delivery works (check spam folder)
- [ ] `/manage/:token` shows analytics
- [ ] `/admin` → login → dashboard works
- [ ] Rate limiting active (test with 6 rapid requests)
- [ ] QR redirect (`/r/slug` and `/s/id`) works
- [ ] Report form submits and sends email
- [ ] Block/delete from admin works
- [ ] Reserved slugs are blocked

---

## 🔐 Security Notes

- Change `JWT_SECRET` and `ADMIN_SECRET_KEY` to long random strings
- Change the admin password after first login
- Keep PostgreSQL and Redis on localhost only (no public ports)
- Set up automated database backups
- Monitor PM2 logs: `pm2 logs`

---

## 📊 Monitoring

```bash
# PM2 process monitor
pm2 monit

# Logs
pm2 logs deao-qr-web
pm2 logs deao-qr-worker

# Database
npm run db:studio  # Prisma Studio GUI
```
