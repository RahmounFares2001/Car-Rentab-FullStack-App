# Rent A Car — Full-Stack Car Rental Platform

A full-stack car rental management system built with **Next.js 15** (`client`), **React + Vite** (`admin`), and **NestJS 10 + MongoDB** (`server`), served behind an **Nginx** reverse proxy, containerized with **Docker Compose**, and automated with **GitHub Actions CI/CD**.

---

## Main Features

- **Client Website (`/client` — Next.js 15 App Router)**:
  - Filterable vehicle catalog, sorting, and pagination.
  - Online booking with per-plate (`matriculation`) availability calendar and automatic duration discounts.
  - Document upload (CIN & driver's license) and online payment via ClicToPay (30% deposit or 100%).
  - Rental prolongation requests, contact form, WhatsApp support, multi-language (`fr`/`en`/`ar`), and multi-currency (`TND`/`EUR`/`USD`).
- **Admin Dashboard (`/admin` — React + Vite + Nginx)**:
  - JWT HTTP-only cookie authentication and email password reset.
  - Analytics dashboard, fleet & plate management, reservation/prolongation handling (agency or payment link), and secure client document viewing.
- **Backend API (`/server` — NestJS 10 + MongoDB)**:
  - Modular architecture (`auth`, `car`, `user`, `agency`, `dashboard`, `reservation`, `client-reservation`, `prolongation`, `secure-docs`, `contact`, `cron`).
  - Scheduled cron jobs (`08:00`, `14:00`, `20:00`) for rental status updates and automated confirmation emails/PDFs.
- **Reverse Proxy (`/nginx`)**:
  - Routes `location.com` (`/api/`, `/public/`, `/`) and `admin.location.com` (`/`), with production HTTPS template (`nginx/ssl.conf.example`).

---

## Quick Start (Docker — Local)

1. **Create environment files**
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your MongoDB root credentials, and ensure `server/.env` has your `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `MAILER_*`, and `KONNECT_*` values.

2. **Build and start all containers**
   ```bash
   docker compose up --build
   ```

3. **Access locally**
   - **Client**: `http://localhost:8080` (or `http://localhost` via Nginx)
   - **Admin**: `http://localhost:8081`
   - **API**: `http://localhost:5000/api` (or `http://localhost/api` via Nginx)

4. **Test `location.com` locally via Nginx** *(optional)*
   Add to `/etc/hosts`:
   ```text
   127.0.0.1 location.com www.location.com admin.location.com
   ```
   Then open `http://location.com` and `http://admin.location.com`.

---

## Local Development (Without Docker)

```bash
# Install dependencies
npm --prefix server install
npm --prefix client install
npm --prefix admin install

# Run each service in a separate terminal
npm --prefix server run dev   # http://localhost:5000
npm --prefix client run dev   # http://localhost:3000
npm --prefix admin run dev    # http://localhost:8080
```

---

## Production Deployment (VPS + CI/CD + Auto HTTPS)

1. **DNS**: Point `A` records for `location.com`, `www.location.com`, and `admin.location.com` to your VPS IP.
2. **VPS**: Install Docker & Docker Compose, open ports `22`, `80`, `443`, and place `.env` + `server/.env` inside your deploy directory (e.g. `~/rentcar`).
3. **GitHub Settings → Secrets and variables → Actions**:
   - **Secrets**: `SSH_HOST`, `SSH_USER`, `SSH_KEY`, `DEPLOY_PATH`, `SSL_EMAIL`
   - **Variables**: `DEPLOY_ENABLED=true`, `DOMAIN=location.com`, `NEXT_PUBLIC_API_BASE=https://location.com`, `NEXT_PUBLIC_API_BASE_PUBLIC=https://location.com/public`, `NEXT_PUBLIC_API_SECURE_DOCS=https://location.com/var/secure_docs`, `VITE_API_BASE=https://location.com`, `VITE_API_BASE_PUBLIC=https://location.com/public`, `VITE_API_SECURE_DOCS=https://location.com/var/secure_docs`
4. **Deploy**:
   - Automatic on every `git push origin main`, or manually via **Actions → CI/CD Pipeline → Run workflow**.
   - The pipeline builds/checks all apps, pushes images to `ghcr.io`, SSHs into the VPS, issues Let's Encrypt HTTPS certificates via Certbot if missing, enables Nginx SSL, and runs `docker compose up -d --build`.

---

## Useful Commands

```bash
docker compose up --build        # Build & start with live logs
docker compose up --build -d     # Build & start in background
docker compose ps                # Check container status
docker compose logs -f           # Stream logs
docker compose down              # Stop and remove containers
```

---

## Documentation
- French System Design & Architecture PDF: [`system design/system_design.pdf`](system%20design/system_design.pdf)
