# Deao QR — Full Deployment Guide
**VPS:** `root@76.13.55.60`  
**Domain:** `qr.deaostudios.cloud`  
**Stack:** Next.js 14 · PostgreSQL · Redis · BullMQ · Nginx · PM2

---

> **Read this whole guide once before starting.** Each section flows into the next. Do not skip steps.

---

## PART 1 — Upload from Your Computer to the VPS

Do this on **your local machine** (not the VPS).

### Step 1 — Archive the project (excluding node_modules and .git)

```bash
cd /Users/macbook/Documents/deao-qr
tar --exclude='node_modules' --exclude='.git' -czvf qrgenerator.tar.gz .
```

---

### Step 2 — Upload to the VPS

```bash
scp qrgenerator.tar.gz root@76.13.55.60:/tmp/
```

It will ask for the root password. Type it and press Enter (characters won't show — that's normal).

---

### Step 3 — Extract on the VPS

SSH into your VPS:

```bash
ssh root@76.13.55.60
```

Then extract the archive:

```bash
mkdir -p /opt/qrgenerator
cd /opt/qrgenerator
tar -xzvf /tmp/qrgenerator.tar.gz
rm /tmp/qrgenerator.tar.gz
```

Confirm the files are there:

```bash
ls /opt/qrgenerator
```

You should see files like `package.json`, `app/`, `prisma/`, etc. If you do, move on to Part 2.

---

## PART 2 — First-Time Server Setup

SSH into your VPS. **Everything from here runs on the VPS.**

```bash
ssh root@76.13.55.60
```

---

### Step 4 — Update the system

```bash
apt update && apt upgrade -y
```

This may take a few minutes.

---

### Step 5 — Install Node.js 20

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
apt install -y nodejs
```

Verify:
```bash
node -v   # should print v20.x.x
npm -v    # should print 10.x.x
```

---

### Step 6 — Install PostgreSQL

```bash
apt install -y postgresql postgresql-contrib
systemctl start postgresql
systemctl enable postgresql
```

Verify it's running:
```bash
systemctl status postgresql
# Should show: active (running)
```

---

### Step 7 — Install Redis

```bash
apt install -y redis-server
systemctl start redis-server
systemctl enable redis-server
```

Verify:
```bash
redis-cli ping
# Should print: PONG
```

---

### Step 8 — Install Nginx

```bash
apt install -y nginx
systemctl start nginx
systemctl enable nginx
```

---

### Step 9 — Install Certbot (for SSL)

```bash
apt install -y certbot python3-certbot-nginx
```

---

### Step 10 — Install PM2

```bash
npm install -g pm2
```

---

## PART 3 — Configure the Database

### Step 11 — Create the PostgreSQL database and user

```bash
sudo -u postgres psql
```

You're now inside the PostgreSQL shell. Run these commands **exactly** (change the password to something strong):

```sql
CREATE DATABASE qrgenerator;
CREATE USER deao_user WITH PASSWORD 'Vgvkhj167967#2243@';
GRANT ALL PRIVILEGES ON DATABASE deao_qr TO deao_user;
\q
```

> Write down the password you use — you'll need it in Step 13.

---

## PART 4 — Configure the App

### Step 12 — Go to the project folder

```bash
cd /opt/qrgenerator
```

---

### Step 13 — Create the .env file

```bash
cp .env.example .env
nano .env
```

Fill in every value. Here's what each one means:

```env
# Your PostgreSQL connection — use the password from Step 11
DATABASE_URL=postgresql://deao_user:Vgvkhj167967#2243@@localhost:5432/deao_qr

# Redis — leave this as-is unless you changed Redis config
REDIS_URL=redis://localhost:6379

# SMTP — your email sending service (e.g. Resend, Mailgun, Gmail, Brevo)
SMTP_HOST=smtp.your-provider.com
SMTP_PORT=587
SMTP_USER=noreply@deaostudios.cloud
SMTP_PASS=your-smtp-password-here
SMTP_FROM=Deao QR <noreply@deaostudios.cloud>
REPORT_EMAIL=hello@deaostudios.cloud

# Your domain — exactly as below
NEXT_PUBLIC_BASE_URL=https://qr.deaostudios.cloud
BASE_URL=https://qr.deaostudios.cloud

# Security secrets — generate two random strings (see tip below)
ADMIN_SECRET_KEY=REPLACE_WITH_64_CHAR_RANDOM_STRING
JWT_SECRET=REPLACE_WITH_ANOTHER_64_CHAR_RANDOM_STRING
```

**To generate secure random secrets, run this on the VPS:**
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
Run it twice — use one output for `ADMIN_SECRET_KEY` and one for `JWT_SECRET`.

Save and exit nano: press `Ctrl+X`, then `Y`, then `Enter`.

---

### Step 14 — Install dependencies

```bash
npm install
```

---

### Step 15 — Generate Prisma client and run migrations

```bash
npm run db:generate
npm run db:push
```

You should see Prisma confirm all tables were created. If you get a connection error, double-check your `DATABASE_URL` in `.env`.

---

### Step 16 — Create the admin user

```bash
ADMIN_USERNAME=admin ADMIN_PASSWORD=your-admin-password npm run db:seed
```

> Replace `your-admin-password` with a strong password. You'll use this to log into `/admin`.  
> Write it down — you can't recover it without re-running this command.

---

### Step 17 — Build the app

```bash
npm run build
```

This will take 1–3 minutes. You should see output ending with something like:
```
✓ Compiled successfully
Route (app) ...
```

If it fails, check that your `.env` has all values filled in, then try again.

---

## PART 5 — Configure Nginx

### Step 18 — Copy the Nginx config

```bash
cp /opt/qrgenerator/nginx.conf /etc/nginx/sites-available/deao-qr
ln -s /etc/nginx/sites-available/deao-qr /etc/nginx/sites-enabled/deao-qr
```

Remove the default Nginx site so it doesn't conflict:
```bash
rm -f /etc/nginx/sites-enabled/default
```

Test the config:
```bash
nginx -t
```

You should see:
```
nginx: configuration file /etc/nginx/nginx.conf test is successful
```

---

### Step 19 — Get your SSL certificate

> ⚠️ Your DNS must already point `qr.deaostudios.cloud` to `76.13.55.60` before this step works.  
> If you haven't done that yet, go to your domain registrar / DNS provider and add an **A record**:
> - Name: `qr`
> - Value: `76.13.55.60`
> - TTL: 300 (or Auto)
>
> DNS can take up to 30 minutes to propagate. You can check with:
> ```bash
> dig qr.deaostudios.cloud +short
> # Should print: 76.13.55.60
> ```

Once DNS is pointing correctly:
```bash
certbot --nginx -d qr.deaostudios.cloud
```

Follow the prompts:
- Enter your email address when asked
- Agree to the Terms of Service (`A`)
- Choose whether to share your email with EFF (up to you)

When it finishes, you'll see a success message with your certificate path.

Reload Nginx:
```bash
systemctl reload nginx
```

---

## PART 6 — Start the App

### Step 20 — Start with PM2

```bash
cd /opt/qrgenerator
pm2 start ecosystem.config.js
```

You should see both processes start:
```
┌────┬──────────────────────┬─────────┬──────┬───────────┬──────────┐
│ id │ name                 │ mode    │ ↺    │ status    │ cpu      │
├────┼──────────────────────┼─────────┼──────┼───────────┼──────────┤
│ 0  │ deao-qr-web          │ cluster │ 0    │ online    │ 0%       │
│ 1  │ deao-qr-worker       │ fork    │ 0    │ online    │ 0%       │
└────┴──────────────────────┴─────────┴──────┴───────────┴──────────┘
```

---

### Step 21 — Make PM2 survive reboots

```bash
pm2 save
pm2 startup
```

`pm2 startup` will print a command like:
```
sudo env PATH=... pm2 startup systemd -u root --hp /root
```

**Copy and run that exact command.** It registers PM2 as a system service.

---

## PART 7 — Firewall

### Step 22 — Lock down the server

```bash
ufw allow 22       # SSH — MUST do this first or you'll lock yourself out
ufw allow 80       # HTTP
ufw allow 443      # HTTPS
ufw deny 3000      # Block direct app access (go through Nginx only)
ufw deny 5432      # Block direct PostgreSQL access
ufw deny 6379      # Block direct Redis access
ufw enable
```

When it asks "Command may disrupt existing ssh connections. Proceed with operation (y|n)?", type `y`.

---

## PART 8 — Verify Everything Works

### Step 23 — Run through this checklist

Open a browser and test each URL:

```
✅ https://qr.deaostudios.cloud          → Landing page loads
✅ https://qr.deaostudios.cloud/admin    → Redirects to login page
```

Log into admin with the credentials from Step 16. You should land on the dashboard.

Back on the landing page:
1. Enter a URL (e.g. `https://google.com`)
2. Set type to **Dynamic**
3. Enter your email
4. Click **Generate QR Code**
5. You should see the QR preview appear immediately
6. Check your email — you should receive the manage link email within ~30 seconds

Click the manage link. It should show the analytics dashboard.

Scan the QR code with your phone. It should redirect to `https://google.com`. Then refresh the analytics page — click count should go up.

---

### Step 24 — Smoke-test the redirect routes directly

```bash
# From the VPS, test a redirect (replace SLUG with the actual slug from your test)
curl -I https://qr.deaostudios.cloud/r/SLUG
# Should return: HTTP/2 302 and Location: https://google.com
```

---

### Step 25 — Check logs if anything is wrong

```bash
# App logs
pm2 logs deao-qr-web --lines 50

# Email worker logs
pm2 logs deao-qr-worker --lines 50

# Nginx error logs
tail -50 /var/log/nginx/error.log

# Full process monitor
pm2 monit
```

---

## PART 9 — Future Deployments (Updating the App)

When you make changes and want to re-deploy:

**On your local machine:**
```bash
cd /Users/macbook/Documents/deao-qr
tar --exclude='node_modules' --exclude='.git' -czvf qrgenerator.tar.gz .
scp qrgenerator.tar.gz root@76.13.55.60:/tmp/
```

**On the VPS:**
```bash
cd /opt/qrgenerator
tar -xzvf /tmp/qrgenerator.tar.gz
rm /tmp/qrgenerator.tar.gz
npm install
npm run db:generate
npm run build
pm2 restart deao-qr-web
pm2 restart deao-qr-worker
```

> Your `.env` file stays on the server and won't be overwritten by uploads since it's in `.gitignore`.

---

## PART 10 — Common Problems & Fixes

### "502 Bad Gateway" in browser
The app isn't running. Check:
```bash
pm2 status
pm2 logs deao-qr-web --lines 30
```
Usually caused by a missing `.env` value or failed build.

---

### "Cannot connect to database"
```bash
# Check PostgreSQL is running
systemctl status postgresql

# Test the connection manually
psql postgresql://deao_user:YOUR_PASSWORD@localhost:5432/deao_qr -c "SELECT 1;"
```

---

### Email not arriving
```bash
pm2 logs deao-qr-worker --lines 50
```
Look for SMTP errors. Common causes:
- Wrong `SMTP_HOST` / `SMTP_PORT`
- Wrong credentials
- Your SMTP provider requires port 465 with `secure: true` — update `SMTP_PORT=465` in `.env` and restart the worker

---

### SSL certificate renewal
Certbot auto-renews, but you can test it with:
```bash
certbot renew --dry-run
```

---

### Redis not responding
```bash
systemctl restart redis-server
pm2 restart deao-qr-worker
```

---

### Forgot admin password
```bash
cd /opt/qrgenerator
ADMIN_USERNAME=admin ADMIN_PASSWORD=new-password npm run db:seed
```

---

## Quick Reference

| What | Command |
|------|---------|
| SSH into server | `ssh root@76.13.55.60` |
| View app status | `pm2 status` |
| View live logs | `pm2 monit` |
| Restart app | `pm2 restart deao-qr-web` |
| Restart worker | `pm2 restart deao-qr-worker` |
| Restart both | `pm2 restart all` |
| Stop everything | `pm2 stop all` |
| Reload Nginx | `systemctl reload nginx` |
| Check Nginx config | `nginx -t` |
| Renew SSL | `certbot renew` |
| Open DB browser | `npm run db:studio` (then SSH tunnel) |