# Production Deployment Guide: JodiMaker (VPS + Apache2 + PM2 + SSL)

This is the complete, step-by-step production deployment guide for deploying **JodiMaker** to your VPS with **Apache2** (as reverse proxy & static file server), **PM2** (for Node.js backend process management), and **Let's Encrypt Certbot** (for free auto-renewing SSL).

---

## 1. Deployment Architecture & Specifications

| Parameter | Production Value |
| :--- | :--- |
| **Domain** | `biodata-generator-eight.vercel.app` & `biodata-generator-eight.vercel.app` |
| **VPS IP** | `<your-server-ip>` |
| **Operating System** | Ubuntu 22.04 LTS / 24.04 LTS or Debian 12 |
| **Web Server** | Apache 2.4 (Reverse Proxy + Static SPA Host + SSL) |
| **Process Manager** | PM2 |
| **Node.js Runtime** | Node.js v20 LTS |
| **App Directory** | `/var/www/biodata-generator-eight.vercel.app` |
| **Backend Port** | `3001` (internal `127.0.0.1:3001`) |
| **Database** | MongoDB (Local service or MongoDB Atlas) |

---

## 2. DNS Configuration (Do this first)

In your domain registrar (GoDaddy, Namecheap, Cloudflare, Hostinger, etc.), create the following **A Records**:

| Type | Name / Host | Target / Value | TTL |
| :--- | :--- | :--- | :--- |
| **A** | `@` (or `biodata-generator-eight.vercel.app`) | `<your-server-ip>` | Automatic / 300s |
| **A** | `www` (or `biodata-generator-eight.vercel.app`) | `<your-server-ip>` | Automatic / 300s |

> [!NOTE]
> DNS propagation typically takes between 5 to 30 minutes. You can check DNS propagation using `ping biodata-generator-eight.vercel.app` or [whatsmydns.net](https://www.whatsmydns.net/#A/biodata-generator-eight.vercel.app).

---

## 3. VPS Initial Setup & Installing Dependencies

SSH into your VPS as `root` (or a `sudo` user):

```bash
ssh root@<your-server-ip>
```

### 3.1 Update System Packages
```bash
sudo apt update && sudo apt upgrade -y
```

### 3.2 Install Essential Tools, Git, and Build Tools
```bash
sudo apt install -y curl wget git unzip ufw software-properties-common
```

### 3.3 Install Node.js 20 LTS & PM2
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
sudo npm install -g pm2
node -v && npm -v && pm2 -v
```

### 3.4 Install Apache2 and Certbot
```bash
sudo apt install -y apache2 certbot python3-certbot-apache
```

### 3.5 Enable Required Apache Modules
```bash
sudo a2enmod proxy proxy_http rewrite ssl headers expires deflate
sudo systemctl restart apache2
```

### 3.6 Configure UFW Firewall
```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Apache Full'
sudo ufw --force enable
sudo ufw status
```

---

## 4. Install MongoDB (If using local MongoDB)

If you are using **MongoDB Atlas (Cloud)**, you can skip this step and use your MongoDB connection string in `.env`.

If you prefer **Local MongoDB** on the VPS:
```bash
sudo apt install -y gnupg curl
curl -fsSL https://www.mongodb.org/static/pgp/server-7.0.asc | \
   sudo gpg -o /usr/share/keyrings/mongodb-server-7.0.gpg --dearmor

echo "deb [ arch=amd64,arm64 signed-by=/usr/share/keyrings/mongodb-server-7.0.gpg ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/7.0 multiverse" | \
   sudo tee /etc/apt/sources.list.d/mongodb-org-7.0.list

sudo apt update
sudo apt install -y mongodb-org
sudo systemctl enable --now mongod
sudo systemctl status mongod
```

---

## 5. Clone Repository & Setup Application

### 5.1 Clone Project to `/var/www/biodata-generator-eight.vercel.app`
```bash
sudo mkdir -p /var/www/biodata-generator-eight.vercel.app
sudo chown -R $USER:$USER /var/www/biodata-generator-eight.vercel.app
cd /var/www/biodata-generator-eight.vercel.app

# Clone repo (replace with your repo URL if needed)
git clone https://github.com/iamdevdiv/Biodata-Generator.git .
```

### 5.2 Install Project Dependencies
```bash
npm install
```

---

## 6. Configure Production Environment (`.env`)

Create the production `.env` file in `/var/www/biodata-generator-eight.vercel.app/.env`:

```bash
nano /var/www/biodata-generator-eight.vercel.app/.env
```

Paste and customize your production credentials:

```env
PORT=3001
NODE_ENV=production

# Database (Local MongoDB or MongoDB Atlas URL)
MONGODB_URI=mongodb://localhost:27017/jodimaker
# Or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.abcde.mongodb.net/jodimaker?retryWrites=true&w=majority

# JWT Authentication Secret (Generate a strong 32+ character random string)
JWT_SECRET=your_super_secure_jwt_secret_key_change_me_12345

# Initial Super Admin credentials (created automatically on first boot)
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=YourStrongAdminPassword2026!

# URLs
FRONTEND_URL=https://biodata-generator-eight.vercel.app,https://biodata-generator-eight.vercel.app
SERVER_URL=https://biodata-generator-eight.vercel.app

# Razorpay Standard (Customer Payments)
RAZORPAY_KEY_ID=rzp_live_yourKeyIdHere
RAZORPAY_KEY_SECRET=yourRazorpaySecretHere
RAZORPAY_WEBHOOK_SECRET=yourWebhookSecretHere

# RazorpayX (Referral UPI Payouts)
RAZORPAYX_KEY_ID=
RAZORPAYX_KEY_SECRET=
RAZORPAYX_ACCOUNT_NUMBER=

# Optional SMTP Email Delivery (can also be configured from Admin Panel)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=support@example.com
SMTP_PASS=yourAppPasswordHere
```

Save with `Ctrl + O`, `Enter`, and exit with `Ctrl + X`.

---

## 7. Build Frontend Static Assets

Build the optimized production frontend bundle:

```bash
npm run build
```

Verify that the `dist/` directory is created:
```bash
ls -la /var/www/biodata-generator-eight.vercel.app/dist
```

Ensure upload folders exist with proper permissions:
```bash
mkdir -p /var/www/biodata-generator-eight.vercel.app/server/uploads/templates
mkdir -p /var/www/biodata-generator-eight.vercel.app/server/uploads/screenshots
mkdir -p /var/www/biodata-generator-eight.vercel.app/server/uploads/output
chmod -R 775 /var/www/biodata-generator-eight.vercel.app/server/uploads
```

---

## 8. Start Backend with PM2

Start the Node.js API using `ecosystem.config.cjs`:

```bash
cd /var/www/biodata-generator-eight.vercel.app
pm2 start ecosystem.config.cjs
```

### 8.1 Setup PM2 to auto-start on server reboot
```bash
pm2 save
pm2 startup
```
*(Copy and run the `sudo env PATH=...` command printed on the screen by `pm2 startup`)*

### 8.2 Verify Backend Status
```bash
pm2 status
curl http://127.0.0.1:3001/api/health
```
You should receive `{"status":"ok","ts":"..."}`.

---

## 9. Configure Apache2 VirtualHost

Create the Apache virtual host configuration:

```bash
sudo nano /etc/apache2/sites-available/biodata-generator-eight.vercel.app.conf
```

Paste the following full configuration:

```apache
<VirtualHost *:80>
    ServerName biodata-generator-eight.vercel.app
    ServerAlias biodata-generator-eight.vercel.app
    ServerAdmin admin@example.com

    DocumentRoot /var/www/biodata-generator-eight.vercel.app/dist

    # SPA Frontend Configuration
    <Directory /var/www/biodata-generator-eight.vercel.app/dist>
        Options -Indexes +FollowSymLinks
        AllowOverride All
        Require all granted

        # Fallback to index.html for React Router SPA routes
        RewriteEngine On
        RewriteCond %{REQUEST_FILENAME} !-f
        RewriteCond %{REQUEST_FILENAME} !-d
        RewriteRule ^ index.html [QSA,L]
    </Directory>

    # Reverse Proxy to Node.js Backend for API routes
    ProxyPreserveHost On
    ProxyPass /api http://127.0.0.1:3001/api
    ProxyPassReverse /api http://127.0.0.1:3001/api

    # Reverse Proxy for Uploads
    ProxyPass /uploads http://127.0.0.1:3001/uploads
    ProxyPassReverse /uploads http://127.0.0.1:3001/uploads

    # Gzip / Deflate Compression
    <IfModule mod_deflate.c>
        AddOutputFilterByType DEFLATE text/html text/plain text/xml text/css text/javascript application/javascript application/json application/xml
    </IfModule>

    # Cache headers for static assets
    <IfModule mod_expires.c>
        ExpiresActive On
        ExpiresByType image/jpg "access plus 1 month"
        ExpiresByType image/jpeg "access plus 1 month"
        ExpiresByType image/png "access plus 1 month"
        ExpiresByType image/webp "access plus 1 month"
        ExpiresByType image/svg+xml "access plus 1 month"
        ExpiresByType text/css "access plus 1 week"
        ExpiresByType application/javascript "access plus 1 week"
    </IfModule>

    ErrorLog ${APACHE_LOG_DIR}/jodimakers_error.log
    CustomLog ${APACHE_LOG_DIR}/jodimakers_access.log combined
</VirtualHost>
```

Save and exit (`Ctrl + O`, `Enter`, `Ctrl + X`).

### 9.1 Enable Site and Disable Default
```bash
sudo a2dissite 000-default.conf
sudo a2ensite biodata-generator-eight.vercel.app.conf
sudo apache2ctl configtest
sudo systemctl reload apache2
```
*If `Syntax OK` is shown, Apache is configured properly.*

---

## 10. Install Free SSL Certificate (HTTPS) with Let's Encrypt

Obtain and configure SSL certificates for both `biodata-generator-eight.vercel.app` and `biodata-generator-eight.vercel.app`:

```bash
sudo certbot --apache -d biodata-generator-eight.vercel.app -d biodata-generator-eight.vercel.app
```

- When prompted, enter your email address for renewal notices.
- Agree to terms.
- Select option to automatically redirect HTTP traffic to HTTPS (Recommended).

Certbot will automatically update `/etc/apache2/sites-available/biodata-generator-eight.vercel.app-le-ssl.conf` with HTTPS rules and automatic redirects.

### 10.1 Test SSL Auto-Renewal
```bash
sudo certbot renew --dry-run
```

---

## 11. Razorpay Webhook Setup

To ensure payments are verified in real time when customers complete orders:

1. Log in to [Razorpay Dashboard](https://dashboard.razorpay.com/).
2. Navigate to **Settings → Webhooks → Add New Webhook**.
3. **Webhook URL**: `https://biodata-generator-eight.vercel.app/api/payment/webhook`
4. **Secret**: Enter the exact string set in `RAZORPAY_WEBHOOK_SECRET` in your `.env`.
5. **Active Events**:
   - `payment.captured`
   - `payment.failed`
   - `order.paid`
6. Click **Save Webhook**.

---

## 12. Post-Deployment Verification Checklist

1. **Root Domain**: Open `https://biodata-generator-eight.vercel.app` in your browser. Verify the home page loads with SSL lock.
2. **WWW Subdomain**: Open `https://biodata-generator-eight.vercel.app` in your browser. Verify it loads smoothly or redirects to root with SSL.
3. **Admin Login**: Open `https://biodata-generator-eight.vercel.app/admin/login` and log in with your `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
4. **Template Generation**: Create a biodata, customize fields, and test downloading sample preview.
5. **API Health**: Visit `https://biodata-generator-eight.vercel.app/api/health`.

---

## 13. Helpful Server Maintenance & Update Commands

### How to Deploy Future Code Updates
```bash
cd /var/www/biodata-generator-eight.vercel.app
git pull origin main
npm install
npm run build
pm2 restart jodimakers-api
sudo systemctl reload apache2
```

### Viewing Backend Realtime Logs
```bash
pm2 logs jodimakers-api
```

### Viewing Apache Access & Error Logs
```bash
sudo tail -f /var/log/apache2/jodimakers_error.log
sudo tail -f /var/log/apache2/jodimakers_access.log
```

### Restarting Services
```bash
# Restart Backend
pm2 restart jodimakers-api

# Restart Apache
sudo systemctl restart apache2

# Restart MongoDB
sudo systemctl restart mongod
```
