# Barangay Document Request & Resident Services Management System

Full-stack CRUD web application and PostgreSQL database for managing barangay document requests in **Barangay Mabalodbalod, Tigaon, Camarines Sur** (Barangay Clearance, Certificate of Indigency, Certificate of Residency, Business Clearance, First-Time Jobseeker Certificate, and Good Moral Certification).

- **Live App URL:** https://barangay-document-requests.vercel.app
- **API URL:** https://barangay-requests-api.vercel.app
- **Project Holder:** Jonnel Casquejo (Solo: Database Design, PostgreSQL Migration, Express API, React Frontend, Deployment & Documentation)

## 1. Major Table Structure (`document_requests`)

`document_requests` is the main table with full CRUD. Supporting lookup tables (`residents`, `document_types`, `barangay_officials`) are read-only dropdown sources displayed by name using SQL `JOIN`.

| Column | Type (PostgreSQL) | Editable | Validation & Constraints |
|---|---|---|---|
| `id` | `SERIAL` | No (PK) | Auto-increment positive integer (`setval` synced) |
| `resident_id` | `INT` | Yes | Required, positive int, FK to `residents(id)` (`ON DELETE RESTRICT`) |
| `document_type_id` | `INT` | Yes | Required, positive int, FK to `document_types(id)` (`ON DELETE RESTRICT`) |
| `processed_by` | `INT` | Yes | Optional (`NULL`), FK to `barangay_officials(id)` (`ON DELETE RESTRICT`) |
| `purpose` | `VARCHAR(150)` | Yes | Required, trimmed 3-150 characters |
| `copies` | `INT` | Yes | Required whole number, `CHECK (copies BETWEEN 1 AND 10)` |
| `fee_paid` | `NUMERIC(8,2)` | Yes | Required decimal, `CHECK (fee_paid >= 0 AND fee_paid <= 5000)`, max 2 decimals |
| `status` | `VARCHAR(20)` | Yes | Required, `CHECK (status IN ('pending','processing','ready','released','rejected'))` |
| `date_requested` | `DATE` | Yes | Required valid `YYYY-MM-DD`, cannot be in the future (`Asia/Manila`) |
| `remarks` | `TEXT` | Yes | Optional, max 500 characters |
| `created_at` | `TIMESTAMPTZ` | No | Default `NOW()` |
| `updated_at` | `TIMESTAMPTZ` | No | Default `NOW()`, updated explicitly in `PUT` route |

## 2. API Routes

| Method | Route | Purpose | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/document-requests` | List requests newest first (supports `?q=`, `?status=`, `?document_type_id=`) | `200` + JSON array | `400`, `500` |
| `GET` | `/api/document-requests/:id` | Get single request with resident, document type & official details | `200` + JSON object | `400`, `404`, `500` |
| `POST` | `/api/document-requests` | Create a new document request | `201` + created object | `400`, `500` |
| `PUT` | `/api/document-requests/:id` | Update an existing document request | `200` + updated object | `400`, `404`, `500` |
| `DELETE` | `/api/document-requests/:id` | Delete a document request (cascades to status logs & requirements) | `204` (empty body) | `400`, `404`, `500` |
| `GET` | `/api/residents` | Active residents with purok name (dropdown source) | `200` + JSON array | `500` |
| `GET` | `/api/document-types` | Document types with standard fee & validity (dropdown source) | `200` + JSON array | `500` |
| `GET` | `/api/officials` | Active barangay officials with position (dropdown source) | `200` + JSON array | `500` |

## 3. Environment Variables (`.env.example`)

Copy each `.env.example` to `.env` locally (never commit `.env` files):

| File | Variable | Purpose |
|---|---|---|
| `server/.env` | `DATABASE_URL` | Supabase PostgreSQL Transaction Pooler URI (port `6543`) |
| `server/.env` | `CLIENT_URL` | Allowed CORS origin (`http://localhost:5173` locally or Vercel client URL) |
| `server/.env` | `PORT` | Local Express port (`3000` default) |
| `client/.env` | `VITE_API_URL` | Base API URL without trailing slash or `/api` (`http://localhost:3000`) |

## 4. How to Run Locally

1. **Database Setup (Supabase PostgreSQL):** Create a Supabase project (Singapore region), open **SQL Editor**, paste `database/supabase_schema.sql`, and click **Run** to create all 8 tables, enable RLS, seed 20 realistic requests + lookups, reset sequences, and add indexes.
2. **Start the Express API (`server/`):**
   ```bash
   cd server
   npm install
   cp .env.example .env   # Fill in DATABASE_URL
   npm run dev
   ```
3. **Start the React Client (`client/`):**
   ```bash
   cd client
   npm install
   cp .env.example .env   # VITE_API_URL=http://localhost:3000
   npm run dev
   ```

## 5. Changes from the Database Project & Why

1. **MySQL to PostgreSQL Types (`database/db_project.sql` -> `database/supabase_schema.sql`):** Converted `INT AUTO_INCREMENT` to `SERIAL`, `TINYINT(1)` to `BOOLEAN`, `DECIMAL(8,2)` to `NUMERIC(8,2)`, `TIMESTAMP` to `TIMESTAMPTZ`, and `ENUM(...)` to `VARCHAR(20) CHECK (...)` for Supabase PostgreSQL compatibility.
2. **Removed `ON UPDATE CURRENT_TIMESTAMP`:** PostgreSQL has no column-level `ON UPDATE` clause, so the `PUT /api/document-requests/:id` route explicitly sets `updated_at = NOW()`.
3. **Added Row Level Security (`ENABLE ROW LEVEL SECURITY`):** Enabled RLS on all 8 tables with no anon policies so Supabase's public Data API stays locked down while Express connects directly via `DATABASE_URL`.
4. **Added Performance Indexes:** Added indexes on `(status, date_requested DESC, id DESC)`, `(resident_id)`, `(document_type_id, date_requested DESC)`, `(purok_id)`, and `(logged_at DESC)` to avoid full table scans on common lookups.

## 6. Screenshots

- **List & Filter View (Desktop):**

![List View](docs/screenshots/list-view.png)

- **Add / Edit Form with Validation:**

![Form View](docs/screenshots/form-view.png)

- **Mobile Responsive View (360 px):**

![Mobile View](docs/screenshots/mobile-360px.png)
