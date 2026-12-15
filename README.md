# Rent A Car — Full-Stack Car Rental Platform

A full-stack car rental management system built with **NestJS + MongoDB** (`server`), **Next.js 15** (`client`) and **React + Vite** (`admin`), containerized with **Docker Compose** and automated with **GitHub Actions**.

---

## Main Features

### Client Website (`/client` — Next.js 15)
- **Vehicle Catalog**: Browse cars with filters (category, price range, search, sorting) and pagination.
- **Online Reservation**: Select pickup/dropoff agencies or airports, check real-time availability per vehicle plate (`matriculation`), upload identity/license documents, and pay 30% or 100% online via ClicToPay.
- **Rental Prolongation**: Extend an active reservation by license number with automatic conflict checking and discount calculation.
- **Multi-language & Multi-currency**: Supports French, English, and Arabic (`i18next`) and `TND` / `EUR` / `USD` conversion.
- **Contact & Support**: Contact form with email delivery and floating WhatsApp support button.

### Admin Dashboard (`/admin` — React + Vite)
- **Authentication**: Protected admin routes using HTTP-only JWT cookies, login, and password reset via email.
- **Dashboard Analytics**: Overview of total vehicles, active clients, ongoing rentals, popular vehicles, and recent activity.
- **Fleet Management**: Create, edit, and delete vehicles, images, and per-plate statuses (`available`, `rented`, `maintenance`).
- **Reservations & Prolongations**: Manage reservations, approve/reject prolongation requests, and send payment links.
- **Clients**: View registered clients and securely stream uploaded identity/license documents.

### Backend API (`/server` — NestJS + MongoDB)
- Modular NestJS architecture (`auth`, `car`, `user`, `agency`, `dashboard`, `reservation`, `client-reservation`, `prolongation`, `secure-docs`, `contact`, `cron`).
- Scheduled cron jobs (`08:00`, `14:00`, `20:00`) to update active/completed rentals and expire pending requests.
- Automated confirmation emails and PDF generation (`nodemailer`, `html-pdf-node`).

---

## Quick Start (Docker)

1. **Configure environment variables**
   ```bash
   cp .env.example .env
   ```
   Update `.env` with your `MONGO_INITDB_ROOT_USERNAME` and `MONGO_INITDB_ROOT_PASSWORD`, and ensure `server/.env` contains your `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `MAILER_*`, and `KONNECT_*` settings.

2. **Build and run all services**
   ```bash
   docker compose up --build
   ```

3. **Access the applications**
   - **Client**: `http://localhost:8080`
   - **Admin**: `http://localhost:8081`
   - **API**: `http://localhost:5000/api`

4. **Stop services**
   ```bash
   docker compose down
   ```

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
