# Sharely — Technical Documentation

> **Version:** 1.0.0 · **License:** MIT · **Node.js:** ≥ 22

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Architecture](#2-architecture)
3. [Tech Stack](#3-tech-stack)
4. [Directory Structure](#4-directory-structure)
5. [Configuration & Environment Variables](#5-configuration--environment-variables)
6. [Data Models](#6-data-models)
7. [REST API](#7-rest-api)
8. [WebSocket API](#8-websocket-api)
9. [File Serving Routes](#9-file-serving-routes)
10. [Authentication & Security](#10-authentication--security)
11. [Upload System](#11-upload-system)
12. [Thumbnail Generation](#12-thumbnail-generation)
13. [Email & SMTP](#13-email--smtp)
14. [Internationalization](#14-internationalization)
15. [Frontend (React SPA)](#15-frontend-react-spa)
16. [Admin Dashboard](#16-admin-dashboard)
17. [GDPR / Privacy](#17-gdpr--privacy)
18. [Background Jobs](#18-background-jobs)
19. [Deployment](#19-deployment)
20. [Development Environment](#20-development-environment)
21. [Migrations & Scripts](#21-migrations--scripts)
22. [End-to-End Tests](#22-end-to-end-tests)

---

## 1. Project Overview

Sharely is a **self-hosted file sharing platform** with a clean web interface, ShareX integration, and API access. Users upload screenshots, files, and media and share them instantly via short links.

### Core Features

| Feature | Description |
|---|---|
| Web Upload | Drag-and-drop, up to 500 files at once |
| Chunked Upload | Files up to 2 GB via parallel multi-part upload |
| ShareX Integration | `.sxcu` configuration file downloadable with one click |
| API Upload | Bearer token authentication, compatible with curl/wget |
| File Viewer | Zoom images, stream videos/audio (HTTP Range), PDFs inline, code syntax-highlighted |
| Embed Modes | *embed* (OG/Twitter Card HTML) or *raw* (direct redirect) |
| Thumbnails | Automatic JPEG previews for videos (ffmpeg) and PDFs (ghostscript) |
| Collections | Group collections of files with optional password and expiry date |
| Share Links | Per-file links with password, expiry, and download limit |
| Real-Time UI | WebSocket-based live updates (upload, delete, view counter, admin stats) |
| Multilingual | 8 languages: EN, DE, FR, ES, IT, PT, JA, ZH |
| Admin Dashboard | Statistics, user management, file management, audit log (CSV export) |
| GDPR Compliance | Privacy features compliant with EU GDPR (Art. 17, 20, 32 et al.) |
| XBackBone Import | Migration of existing XBackBone installations |
| Docker-ready | `docker compose up -d` starts the complete environment |

---

## 2. Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser / Client                      │
│            React 18 SPA  ·  Vite  ·  Tailwind CSS           │
│   ┌──────────────────────────────────────────────────────┐   │
│   │  HTTP REST (/api/*)            WebSocket (/ws)       │   │
│   └──────────────────────────────────────────────────────┘   │
└───────────────────────────┬────────────────────┬─────────────┘
                            │ HTTP               │ WS
┌───────────────────────────▼────────────────────▼─────────────┐
│                    Express.js (app.js)                        │
│                                                               │
│  ┌──────────────┐  ┌───────────┐  ┌──────────┐  ┌────────┐  │
│  │  /api/auth   │  │  /api/*   │  │   /f/*   │  │  /s/*  │  │
│  │  /api/install│  │  routes   │  │  files   │  │ shares │  │
│  └──────────────┘  └───────────┘  └──────────┘  └────────┘  │
│                                                               │
│  Middleware: session · rate-limit · CSRF · CSP · auth        │
│                                                               │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌────────────┐  │
│  │  multer  │  │  ws.js   │  │  mailer  │  │ retention  │  │
│  │  upload  │  │ WebSocket│  │ nodemailer│  │  cleanup   │  │
│  └──────────┘  └──────────┘  └──────────┘  └────────────┘  │
└───────────────────────────┬───────────────────────────────────┘
                            │
┌───────────────────────────▼───────────────────────────────────┐
│                      MongoDB (Mongoose)                        │
│  User · File · Collection · ShareLink · SiteSettings          │
│  AuditLog                                                      │
└───────────────────────────────────────────────────────────────┘
                            │
              ┌─────────────▼───────────────┐
              │     Dateisystem (uploads/)   │
              │  {folderName}/  ·  .chunks/  │
              │  .thumbnails/   ·  .avatars/ │
              └─────────────────────────────┘
```

### Data Flow: Standard Upload

```
Browser → POST /api/web-upload (multipart/form-data)
       → multer: Datei in uploads/{folderName}/
       → normalizeMime(): reduce MIME type to exactly one "type/subtype"
       → stripIfEnabled(): strip image metadata (if enabled)
       → sealUpload(): encrypt with ENCRYPTION_KEY (otherwise unchanged)
       → File.createUnique() → MongoDB
       → startThumbnail() (async, non-blocking; then delete plaintext copy)
       → logAudit()
       → broadcast('file:uploaded') via WebSocket
       ← JSON: { files: [...] }
```

### Data Flow: ShareX Upload

```
ShareX → POST /upload (token im Formular-Body)
       → multer: Datei temporär in uploads/
       → requireApiKey: Token-Lookup → User (on failure the file is deleted immediately)
       → fs.renameSync → uploads/{folderName}/
       → normalizeMime() · sealUpload() · File.createUnique() → MongoDB
       → startThumbnail()
       ← JSON: { url, delete_url }
```

---

## 3. Tech Stack

| Layer | Technology | Version |
|---|---|---|
| **Runtime** | Node.js | ≥ 22 |
| **Backend Framework** | Express.js | 5.x |
| **Database** | MongoDB + Mongoose | Mongo 9, Mongoose 9.x |
| **Sessions** | express-session + connect-mongo | — |
| **Real-Time** | WebSocket (`ws`) | 8.x |
| **File Upload** | Multer | 2.x |
| **File Encryption** | AES-256-GCM, HKDF-SHA256 (Node Crypto) | — |
| **Email** | Nodemailer | 10.x |
| **Password Hashing** | bcryptjs | 3.x (12 Rounds) |
| **API Key Hashing** | SHA-256 (Node Crypto) | — |
| **Rate Limiting** | express-rate-limit | 8.x |
| **XBackBone Import** | sql.js | 1.x |
| **Frontend Framework** | React 19 | 19.x |
| **Routing (Frontend)** | React Router v7 | 7.x |
| **Build Tool** | Vite | 8.x |
| **Styling** | Tailwind CSS + Radix UI | 4.x |
| **UI Components** | shadcn/ui (Radix primitives) | — |
| **Icons** | FontAwesome | 7.x |
| **i18n** | i18next + react-i18next | — |
| **Syntax Highlighting** | highlight.js | 11.x |
| **Container** | Docker + Docker Compose | — |
| **Tests** | Playwright (E2E) | 1.64.x |

---

## 4. Directory Structure

```
sharely/
├── app.js                          # Express entry point, startup sequence
├── package.json
├── .env.example                    # Template for all environment variables
├── Dockerfile
├── docker-compose.yml
│
├── src/
│   ├── config/
│   │   └── db.js                   # MongoDB connection (Mongoose)
│   ├── middleware/
│   │   ├── auth.js                 # requireLogin / requireAdmin / requireApiKey / establishSession
│   │   ├── lookupLimiter.js        # Shared rate limit for failed ID lookups
│   │   └── upload.js               # Multer configuration, blocklist
│   ├── models/
│   │   ├── AuditLog.js             # Audit events (TTL 90 days)
│   │   ├── Collection.js           # File collections
│   │   ├── File.js                 # File metadata
│   │   ├── Paste.js                # Text pastes
│   │   ├── ShareLink.js            # Per-file share links
│   │   ├── SiteSettings.js         # Singleton: operator settings
│   │   └── User.js                 # User accounts + API keys
│   ├── routes/
│   │   ├── api.js                  # Main API (upload, gallery, admin, ...)
│   │   ├── auth.js                 # Login / Register / Password reset
│   │   ├── docs.js                 # Public documentation page (/docs)
│   │   ├── files.js                # File serving, OG embeds, range requests
│   │   ├── import.js               # XBackBone migration
│   │   ├── install.js              # Initial installation endpoint (setup token)
│   │   ├── pastes.js               # Paste API
│   │   └── shares.js               # Share link file serving
│   ├── jobs/
│   │   └── retentionCleanup.js     # Daily deletion of expired files and upload leftovers
│   ├── migrations/
│   │   ├── migrateApiKeyHashes.js  # One-time: plaintexts → SHA-256 hashes
│   │   └── migrateUserFolders.js   # One-time: move files into user folders
│   ├── utils/
│   │   ├── asyncRouter.js          # Express router that passes async errors to the error handler
│   │   ├── audit.js                # logAudit() helper function
│   │   ├── deleteUserData.js       # Complete deletion of all data of an account
│   │   ├── fileCrypto.js           # Encryption of stored files (AES-256-GCM)
│   │   ├── generateThumbnail.js    # ffmpeg / ghostscript integration
│   │   ├── mailer.js               # Nodemailer wrapper + i18n email templates
│   │   ├── mime.js                 # MIME normalization, whitelist for inline serving
│   │   ├── sanitizeFilename.js     # Sanitize filename
│   │   ├── setupToken.js           # Setup token for the initial installation
│   │   ├── storeUpload.js          # Encrypt upload, thumbnail from plaintext copy
│   │   └── uploadPath.js           # Path resolution with path traversal protection
│   └── ws.js                       # WebSocket server + action dispatcher
│
├── client/                         # React frontend
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── postcss.config.js
│   └── src/
│       ├── main.jsx                # React entry point
│       ├── App.jsx                 # Router configuration
│       ├── index.css               # Global styles
│       ├── context/
│       │   └── AuthContext.jsx     # Global auth state
│       ├── hooks/
│       │   ├── use-toast.js        # Toast notification hook
│       │   └── useWebSocket.js     # WS connection + event handlers
│       ├── components/
│       │   ├── Layout.jsx          # App shell (navbar, sidebar)
│       │   ├── ProtectedRoute.jsx  # Auth guard
│       │   ├── ShareLinkDialog.jsx # Share link creation dialog
│       │   ├── AddToCollectionDialog.jsx
│       │   ├── CookieBanner.jsx
│       │   ├── LanguageSelector.jsx
│       │   ├── RequireEmailDialog.jsx
│       │   ├── UserAvatar.jsx
│       │   └── ui/                 # shadcn/ui base components
│       ├── pages/
│       │   ├── Upload.jsx          # Upload page
│       │   ├── Gallery.jsx         # File gallery
│       │   ├── FileView.jsx        # File detail view
│       │   ├── Collections.jsx     # Collections overview
│       │   ├── CollectionView.jsx  # Individual collection
│       │   ├── ShareView.jsx       # Public share link page
│       │   ├── Settings.jsx        # User settings
│       │   ├── Login.jsx
│       │   ├── Register.jsx
│       │   ├── ForgotPassword.jsx
│       │   ├── ResetPassword.jsx
│       │   ├── Install.jsx         # Initial installation
│       │   ├── PrivacyPolicy.jsx
│       │   ├── TermsOfService.jsx
│       │   └── admin/
│       │       ├── Dashboard.jsx   # Admin home page
│       │       ├── Users.jsx       # User management
│       │       ├── Files.jsx       # File management
│       │       ├── AuditLog.jsx    # Audit log view
│       │       ├── SiteSettings.jsx# Operator settings
│       │       └── Import.jsx      # XBackBone import
│       ├── i18n/
│       │   ├── index.js            # i18next configuration
│       │   └── locales/
│       │       ├── de.json
│       │       ├── en.json
│       │       ├── es.json
│       │       ├── fr.json
│       │       ├── it.json
│       │       ├── ja.json
│       │       ├── pt.json
│       │       └── zh.json
│       └── lib/
│           └── utils.js            # Tailwind helper (cn())
│
├── scripts/
│   ├── setup-db.js
│   ├── mongo-init.js               # MongoDB initialization script
│   ├── migrate-uploads-to-user-folders.js
│   ├── generate-missing-thumbnails.js
│   └── encrypt-existing-files.js   # Encrypt existing files retroactively
│
├── e2e/                            # Playwright tests
│   ├── admin.spec.js
│   ├── bulk-actions-fixes.spec.js
│   ├── gallery.spec.js
│   ├── sharelink.spec.js
│   ├── tags.spec.js
│   ├── upload.spec.js
│   ├── helpers.js
│   └── global-setup.js
│
├── uploads/                        # File uploads (runtime)
│   ├── .thumbnails/
│   ├── .avatars/
│   └── .chunks/                    # Temporary chunks
│
└── docs/assets/                    # Screenshots and logo
```

---

## 5. Configuration & Environment Variables

All variables are loaded from `.env` (via `dotenv`). The file `.env.example` contains the complete template.

### Required Fields

| Variable | Description |
|---|---|
| `SESSION_SECRET` | Secret for session encryption — long random string, e.g. `openssl rand -hex 32` |
| `MONGO_ROOT_PASSWORD` | MongoDB root password (required for Docker Compose only) |
| `MONGO_APP_PASSWORD` | MongoDB application user password |

### All Environment Variables

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3000` | TCP port of the HTTP server |
| `BIND_ADDRESS` | `127.0.0.1` | Host address Docker publishes the port on. Keep loopback behind a reverse proxy; `0.0.0.0` only behind an external firewall or without a proxy (see "Cloudflare Tunnel / proxy in a container") |
| `TRUST_PROXY` | `1` | Number of trusted proxy hops (e.g. `2` for Cloudflare → nginx); must match your setup or client IPs and rate limits are wrong |
| `ENCRYPTION_KEY` | — | 32-byte key (`openssl rand -base64 32`). If set, new uploads and thumbnails are stored encrypted (see "Encryption at rest"). **Losing it makes encrypted files unreadable** |
| `INSTALL_TOKEN` | _(random, printed to the log)_ | Token required to complete the first-run setup |
| `MONGODB_URI` | _(constructed from Docker Compose)_ | Full MongoDB connection URI |
| `MONGO_ROOT_PASSWORD` | — | MongoDB root password |
| `MONGO_APP_USER` | `appuser` | MongoDB application username |
| `MONGO_APP_PASSWORD` | — | MongoDB application user password |
| `MONGO_DB_NAME` | `sharely` | MongoDB database name |
| `SESSION_SECRET` | — | **Required** — session encryption secret |
| `BASE_URL` | `http://localhost:3000` | Public base URL for generated share links (no trailing `/`) |
| `SITE_NAME` | `sharely` | Site name in Open Graph embeds |
| `MAX_FILE_SIZE_MB` | `100` | Maximum file size for standard uploads in MB (chunked uploads up to 2 GB independently) |
| `ALLOW_REGISTRATION` | `true` | `false` disables public registration |
| `SMTP_HOST` | — | SMTP server hostname; leave empty to disable email features |
| `SMTP_PORT` | `587` | SMTP port |
| `SMTP_SECURE` | `false` | `true` for implicit TLS (port 465), `false` for STARTTLS |
| `SMTP_USER` | — | SMTP username |
| `SMTP_PASS` | — | SMTP password |
| `SMTP_FROM` | _(SMTP_USER)_ | Sender address in outgoing emails |
| `UPLOAD_DIR` | `./uploads` | Absolute path to upload directory |
| `NODE_ENV` | — | Optional. Secure cookies do not depend on it: they are set automatically as soon as the request arrives via HTTPS (`X-Forwarded-Proto` from the proxy) |
| `UPDATE_ENABLED` | `false` | Enables one-click self-update in the admin panel |
| `UPDATE_CHANNEL` | `release` | Update detection: `release` (latest GitHub release tag) or `branch` (new commits on `UPDATE_BRANCH`) |
| `UPDATE_BRANCH` | `main` | Branch the updater pulls — and compares against in `branch` mode |
| `UPDATE_REPO` | `Christianoooooo/sharely` | GitHub repo checked for new releases |
| `COMPOSE_PROJECT_NAME` | `sharely` | Compose project name; must be identical for host and updater |

### Automatic Updates

> ⚠️ **Coming from v1.4.0 or earlier?** MongoDB moved from 7 to 9, and MongoDB 9 cannot open data from version 7. Read [Upgrading to MongoDB 9](../README.md#upgrading-to-mongodb-9) before running `docker compose up -d`.

The admin panel (**Admin → Site Settings → Version & Updates**) always shows the installed version and whether an update is available.

**What "update available" is based on** is controlled by `UPDATE_CHANNEL`:

- `release` (default) — the installed version is compared against the latest **GitHub release tag**. Suitable if a release is created for each version.
- `branch` — the installed **commit** is compared against the tip of `UPDATE_BRANCH`. An update is available as soon as there are new commits on the branch — no release needed. The installed version/commit is reported by the updater container, so this mode requires the updater to be running.

Optionally, an update can be applied with one click. This is handled by a dedicated `updater` container — the **only** component with access to the Docker socket. The web app never touches the socket: it only places a request file in a shared volume, and the updater then runs `git pull` + `docker compose build app thumbnailer` + `docker compose up -d --no-deps app thumbnailer`.

> ⚠️ **Security note:** The updater mounts the Docker socket, which is equivalent to root on the host. Only enable it if you consciously accept this trade-off. A compromised web app can at most trigger a rebuild from the configured branch — no arbitrary host commands. To ensure this, the shared control directory is owned by `root` and has the sticky bit (`1777`): the app may only create `update.request` and write `update.state`, but cannot replace the updater's files or swap them for symlinks.

Requirements: deployment from a **git checkout**, `UPDATE_ENABLED=true` in `.env`, an unchanged `COMPOSE_PROJECT_NAME`, and starting the stack including the updater via `docker compose --profile updater up -d --build`. The updater sits behind the Compose profile `updater` — a plain `docker compose up` therefore never starts the privileged container. While an update is applied, the app container is rebuilt and briefly unavailable; the page shows the progress and reconnects automatically. With `UPDATE_ENABLED=false` (and without the profile) the panel stays notification-only.

The updater uses `--no-deps` to rebuild only the app and thumbnail containers — the database is never recreated along with them. It does **not update itself**, however: after changes under `updater/`, run `docker compose --profile updater up -d --build updater` once.

---

## 6. Data Models

### User (`src/models/User.js`)

```
{
  username:                    String (3–32, unique, alphanumeric + _-)
  password:                    String (bcrypt, 12 Rounds)
  role:                        'admin' | 'user'
  apiKey:                      String (Legacy, empty after migration)
  apiKeyHash:                  String (SHA-256, unique, sparse)
  apiKeyPrefix:                String (first 8 characters of plaintext)
  folderName:                  String (unique, sparse, max 64)
  avatarExt:                   String | null (.jpg/.png/.gif/.webp)
  embedMode:                   'embed' | 'raw'
  isActive:                    Boolean
  sessionVersion:              Number (incremented on password change/reset, invalidates other sessions)
  email:                       String (lowercase, unique, sparse)
  emailVerified:               Boolean
  emailVerificationToken:      String | null (SHA-256 hash of plaintext)
  emailVerificationExpires:    Date | null
  passwordResetToken:          String | null (SHA-256 hash)
  passwordResetExpires:        Date | null
  language:                    'en'|'de'|'fr'|'es'|'it'|'pt'|'ja'|'zh'
  predefinedTags:              [String] (max 100 tags × 50 characters)
  createdAt:                   Date
}
```

**Important Methods:**
- `user.comparePassword(candidate)` — bcrypt comparison
- `user.regenerateApiKey()` — generates new plaintext, stores hash, returns plaintext (visible once only)
- `User.findByApiKey(plaintext)` — looks up by SHA-256 hash, active users only

### File (`src/models/File.js`)

```
{
  shortId:       String (24 hex characters, random, unique)
  deleteToken:   String (32 hex characters, unique; select: false, never in API responses)
  originalName:  String (sanitized)
  storedName:    String (relative path: "folderName/8hex.ext")
  mimeType:      String (normalized to exactly one "type/subtype")
  encrypted:     Boolean (file is stored in the format of src/utils/fileCrypto.js)
  size:          Number (bytes, plaintext size)
  uploader:      ObjectId → User
  views:         Number
  expiresAt:     Date | null (self-destruct after date)
  maxDownloads:  Number | null (self-destruct after N downloads)
  downloadCount: Number
  tags:          [String] (max 20 × 50 characters)
  description:   String (max 1000)
  createdAt:     Date
}
```

**Virtuals:**
- `sizeHuman` — human-readable size (B / KB / MB / GB)
- `displayType` — classification: `image|video|audio|pdf|code|text|file`

**Short ID Algorithm:**
```
shortId = randomBytes(12).hex()   // 24 hex chars; older IDs keep their 8-char format
```

### Collection (`src/models/Collection.js`)

```
{
  shortId:     String (24 Hex, unique)
  name:        String (max 100)
  description: String (max 500)
  owner:       ObjectId → User
  files:       [ObjectId → File]
  password:    String | null (bcrypt)
  expiresAt:   Date | null
  createdAt:   Date
}
```

> Expired collections are automatically deleted by MongoDB TTL index 7 days after expiry.

### ShareLink (`src/models/ShareLink.js`)

```
{
  token:         String (32 Hex, unique)
  file:          ObjectId → File
  createdBy:     ObjectId → User
  label:         String (max 100)
  password:      String | null (bcrypt)
  expiresAt:     Date | null
  downloadLimit: Number (-1 = unlimited)
  downloadCount: Number
  createdAt:     Date
}
```

> Like collections: 7-day grace period after expiry via TTL index.

### SiteSettings (`src/models/SiteSettings.js`)

Singleton document (`_id: 'singleton'`):

```
{
  operatorName:        String
  operatorAddress:     String
  operatorEmail:       String
  hosterName:          String
  hosterLocation:      String
  cloudflareAnalytics: Boolean
  fileRetentionDays:   Number (0 = disabled)
  encryptionAtRest:    Boolean
  sessionDurationDays: Number (default: 7)
  allowRegistration:   Boolean
}
```

### AuditLog (`src/models/AuditLog.js`)

```
{
  timestamp: Date (TTL index: 90 days)
  userId:    ObjectId → User | null
  username:  String | null
  action:    String
  ip:        String | null
  meta:      Mixed (action-specific metadata)
}
```

---

## 7. REST API

### Base URL: `/api`

All JSON endpoints return `Content-Type: application/json`. Errors: `{ "error": "message" }`.

---

### Installation (`/api/install`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/status` | — | `{ installed: Boolean }` (whether users already exist) |
| `POST` | `/setup` | Setup token | Create admin account and operator settings; only while no user exists |

The setup token is printed to the log on startup (`[install] Not installed yet. Setup token: …`) or set via `INSTALL_TOKEN`. Without a matching `setupToken` in the body, `/setup` responds with `403`.

---

### Authentication (`/api/auth`)

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/me` | Session | Currently logged-in user |
| `POST` | `/login` | — | Log in (rate-limited: 10/15min; issues a new session ID) |
| `POST` | `/register` | — | Register (rate-limited; the first admin is created only via setup) |
| `POST` | `/logout` | — | Log out |
| `GET` | `/smtp-enabled` | — | Check whether SMTP is configured |
| `GET` | `/verify-email?token=` | — | Verify email address |
| `GET` | `/verify-reset-token?token=` | — | Validate reset token |
| `POST` | `/forgot-password` | — | Send password reset email (rate-limited: 5/hr) |
| `POST` | `/reset-password` | — | Set new password (ends all existing sessions) |

**Login Request:**
```json
POST /api/auth/login
{ "username": "max", "password": "meinPasswort123" }
```

**Login Response:**
```json
{
  "user": {
    "id": "...", "username": "max", "role": "user",
    "avatarUrl": null, "email": "max@example.com",
    "emailVerified": true, "language": "de"
  }
}
```

---

### File Upload

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/upload` | API Key | ShareX upload (legacy endpoint in `app.js`) |
| `POST` | `/api/upload` | API Key | ShareX/API upload (field: `file`) |
| `POST` | `/api/web-upload` | Session | Web upload (field: `files[]`, max 500) |
| `POST` | `/api/chunk/init` | Session | Initialize chunked upload |
| `POST` | `/api/chunk/:uploadId` | Session | Upload a single chunk (field: `chunk`) |
| `POST` | `/api/chunk/:uploadId/complete` | Session | Assemble chunks |
| `DELETE` | `/api/chunk/:uploadId` | Session | Cancel upload & clean up |

**API Upload Response:**
```json
{
  "url": "https://example.com/f/a1b2c3d4",
  "raw": "https://example.com/f/a1b2c3d4/raw",
  "delete_url": "https://example.com/api/delete/a1b2c3d4",
  "short_id": "a1b2c3d4",
  "filename": "screenshot.png",
  "size": 102400
}
```

#### Chunked Upload Flow

1. `POST /api/chunk/init` → `{ uploadId: "32hex" }`  
   Quota check against `totalSize` plus the announced sizes of all of the user's open chunked uploads
2. `POST /api/chunk/:uploadId` (Body: `chunkIndex=N`, File: `chunk`) → `{ received: N }`  
   Parallel with 3–5 concurrent chunks; `413` as soon as the received bytes exceed `totalSize`
3. `POST /api/chunk/:uploadId/complete` → `{ files: [fileObject] }`  
   `400` if the assembled file is not exactly `totalSize` bytes

---

### File Management

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/gallery` | Session | Own files (admin: all), paginated (24/page), filters: `q`, `type`, `tag`, `page` |
| `GET` | `/api/file/:shortId` | — | File metadata without `deleteToken` (increments view counter) |
| `PATCH` | `/api/file/:shortId` | Session | Update tags/name |
| `DELETE` | `/api/file/:shortId` | Session | Delete file |
| `DELETE` | `/api/delete/:shortId` | API Key | Delete file (API key auth) |
| `POST` | `/api/files/bulk` | Session | Bulk actions: `delete`, `tag`, `removeTag`, `addToCollection`, `moveToCollection` |
| `GET` | `/api/tags` | Session | All tag suggestions for the user |

**Gallery Query Parameters:**
- `q` — search in filename (regex-safe)
- `type` — `all|image|video|audio|pdf|code`
- `tag` — exact tag filter
- `page` — page number (default: 1)

---

### User Settings

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/my-key` | Session | Show API key prefix |
| `POST` | `/api/regen-key` | Session | Regenerate API key |
| `GET` | `/api/sharex-config` | Session | Download ShareX `.sxcu` (regenerates key) |
| `PATCH` | `/api/user/username` | Session | Change username (password required) |
| `PATCH` | `/api/user/password` | Session | Change password |
| `PATCH` | `/api/user/email` | Session | Change email (sends verification email) |
| `PATCH` | `/api/user/language` | Session | Set UI language |
| `PATCH` | `/api/user/embed-mode` | Session | Set embed mode (`embed`/`raw`) |
| `POST` | `/api/user/resend-verification` | Session | Resend verification email |
| `GET` | `/api/user/export` | Session | Data export (GDPR Art. 20) as JSON |
| `DELETE` | `/api/user/account` | Session | Delete account (GDPR Art. 17, password required) |
| `GET` | `/api/user/predefined-tags` | Session | Retrieve predefined tags |
| `PATCH` | `/api/user/predefined-tags` | Session | Update predefined tags |
| `POST` | `/api/user/avatar` | Session | Upload avatar (max 2 MB, JPEG/PNG/GIF/WebP) |
| `DELETE` | `/api/user/avatar` | Session | Delete avatar |
| `GET` | `/api/user/avatar/:userId` | — | Serve avatar |

Username, password, email, verification email and account deletion are limited to 10 attempts per user in 15 minutes (against password guessing with a stolen session and mail spam). A password change ends all other sessions of the user; the current one stays logged in.

---

### Share Links

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/file/:shortId/share-links` | Session (Owner/Admin) | All share links for a file |
| `POST` | `/api/file/:shortId/share-links` | Session (Owner/Admin) | Create share link |
| `DELETE` | `/api/share-links/:token` | Session (Owner/Creator/Admin) | Delete share link |
| `GET` | `/api/share-links/:token` | — | Share link metadata (public; without the file's `shortId`, so password, expiry and limit cannot be bypassed via `/f/`) |
| `POST` | `/api/share-links/:token/verify` | — | Verify share link password (max. 10 failed attempts per IP in 15 minutes) |

**Create Share Link:**
```json
POST /api/file/a1b2c3d4/share-links
{
  "label": "For colleagues",
  "password": "secret",
  "expiresAt": "2025-12-31T23:59:59Z",
  "downloadLimit": 10
}
```

---

### Collections

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/collections` | Session | Own collections (admin: all) |
| `POST` | `/api/collections` | Session | Create collection |
| `GET` | `/api/collections/:id` | — | View collection (public, password if set) |
| `PATCH` | `/api/collections/:id` | Session (Owner/Admin) | Update collection |
| `DELETE` | `/api/collections/:id` | Session (Owner/Admin) | Delete collection |
| `POST` | `/api/collections/:id/files` | Session (Owner/Admin) | Add file to collection |
| `DELETE` | `/api/collections/:id/files/:fileShortId` | Session (Owner/Admin) | Remove file from collection |
| `POST` | `/api/collections/:id/verify` | — | Verify collection password (max. 10 failed attempts per IP in 15 minutes) |

---

### Admin Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/admin/stats` | Admin | Dashboard statistics |
| `GET` | `/api/admin/users` | Admin | All users (including file counts) |
| `POST` | `/api/admin/users` | Admin | Create user |
| `PATCH` | `/api/admin/users/:id/toggle` | Admin | Activate/deactivate user |
| `PATCH` | `/api/admin/users/:id/role` | Admin | Change user role (takes effect immediately, including open sessions) |
| `DELETE` | `/api/admin/users/:id` | Admin | Delete user and all of their data |
| `POST` | `/api/admin/users/:id/regen-key` | Admin | Regenerate API key |
| `PATCH` | `/api/admin/users/:id/password` | Admin | Set password (ends all of the user's sessions) |
| `PATCH` | `/api/admin/users/:id/folder` | Admin | Change folder name (moves files) |
| `GET` | `/api/admin/files` | Admin | All files, paginated (30/page) |
| `GET` | `/api/admin/site-settings` | Admin | Read operator settings |
| `PATCH` | `/api/admin/site-settings` | Admin | Update operator settings |
| `GET` | `/api/admin/audit-log` | Admin | Paginated audit log (50/page) |
| `GET` | `/api/admin/audit-log/export` | Admin | Download audit log as CSV |
| `GET` | `/api/site-settings` | — | Public operator info (for privacy page) |

---

### Site Settings (Public)

```json
GET /api/site-settings
{
  "operatorName": "Musterfirma GmbH",
  "operatorAddress": "Musterstr. 1, 12345 Musterstadt",
  "operatorEmail": "datenschutz@example.com",
  "hosterName": "Hetzner Online GmbH",
  "hosterLocation": "Deutschland",
  "cloudflareAnalytics": false,
  "fileRetentionDays": 365,
  "encryptionAtRest": false,
  "sessionDurationDays": 7
}
```

---

## 8. WebSocket API

**Connection:** `wss://example.com/ws` (logged-in users only, session cookie required)

### Hardening

- **Origin check:** The handshake is rejected with `403` if the `Origin` header does not match `Host` (same rule as `requireSameOrigin` for the HTTP API). The proxy must pass on the original `Host`.
- **Ongoing permission checks:** Session, active status, role and `sessionVersion` are re-checked on every message and additionally every 30 seconds for all connections. After logout, deactivation, deletion, password change or demotion, the connection is closed or loses admin rights and admin broadcasts.
- **Heartbeat:** Ping every 30 seconds; connections without a pong are dropped.
- **Limits:** at most 64 KiB per message (larger ones close the connection with code `1009`), up to 30 messages in a burst and then 5 per second per connection (otherwise response with `status: 429`), at most 20 concurrent connections per client IP. Actions that check the password or send emails are limited to 10 per user in 15 minutes.

### Protocol

**Client → Server (Request):**
```json
{ "id": "req-abc123", "action": "file:list", "payload": { "type": "image", "page": 1 } }
```

**Server → Client (Response):**
```json
{ "id": "req-abc123", "data": { ... } }
```

**Server → Client (Error):**
```json
{ "id": "req-abc123", "error": "Forbidden", "status": 403 }
```

**Server → Client (Broadcast):**
```json
{ "event": "file:uploaded", "data": { "shortId": "a1b2c3d4", "uploaderId": "..." } }
```

### Available Actions

| Action | Auth | Description |
|---|---|---|
| `site-settings:get` | — | Public site settings |
| `auth:me` | User | Own user data |
| `file:get` | User | File details (increments views) |
| `file:list` | User | File list with filter/pagination |
| `file:delete` | User | Delete file |
| `user:get-key` | User | API key prefix |
| `user:regen-key` | User | Regenerate API key |
| `user:change-password` | User | Change password |
| `user:change-username` | User | Change username |
| `user:change-email` | User | Change email |
| `user:change-language` | User | Set language |
| `user:change-embed-mode` | User | Set embed mode |
| `user:resend-verification` | User | Resend verification email |
| `user:export` | User | Data export |
| `user:delete-account` | User | Delete account |
| `admin:stats` | Admin | Dashboard statistics |
| `admin:settings:get` | Admin | Read site settings |
| `admin:settings:update` | Admin | Update site settings |
| `admin:users:list` | Admin | All users |
| `admin:users:create` | Admin | Create user |
| `admin:users:toggle` | Admin | Activate/deactivate user |
| `admin:users:role` | Admin | Change user role |
| `admin:users:delete` | Admin | Delete user |
| `admin:users:regen-key` | Admin | Regenerate API key |
| `admin:users:password` | Admin | Set password |
| `admin:users:folder` | Admin | Change folder name |
| `admin:files:list` | Admin | All files |
| `admin:audit-log:list` | Admin | Paginated audit log |

### Broadcast Events

| Event | Recipients | Payload |
|---|---|---|
| `file:uploaded` | Uploader | `{ shortId, uploaderId }` |
| `file:deleted` | File owner | `{ shortId, uploaderId }` |
| `file:view` | File owner + admins | `{ shortId, views }` |
| `user:created` | Admins | `{ id, username, role, ... }` |
| `user:deleted` | Admins | `{ id }` |
| `user:updated` | Admins | `{ id, ...changed fields }` |
| `audit:log` | Admins | Complete AuditLog object |
| `settings:updated` | Admins | Updated SiteSettings object |
| `stats:invalidate` | Admins | `{}` (trigger stats refresh) |

---

## 9. File Serving Routes

### `/f/:shortId` — File Viewer

- **Browser request:** Passes through to React SPA (`index.html`) — SPA renders the viewer.
- **Social media bot** (Discord, Telegram, Twitter, etc.): Returns a minimal HTML page with Open Graph / Twitter Card meta tags.
  - `embedMode = 'embed'`: OG HTML with redirect
  - `embedMode = 'raw'` + image/video/audio: HTTP 302 → `/f/:shortId/raw`

### `/f/:shortId/raw` — Direct Access

Serves the file as an HTTP response with range request support (206 Partial Content, including suffix ranges like `bytes=-500`). Encrypted files are decrypted on the fly.

Which files are displayed directly in the browser is decided by a whitelist (`src/utils/mime.js`) based on the normalized MIME type:

| Case | `Content-Type` | `Content-Disposition` | Additionally |
|---|---|---|---|
| Images (PNG, JPEG, GIF, WebP, AVIF, BMP, ICO), common video/audio formats, PDF | actual type | `inline` | — |
| Text and code (by `displayType`) | `text/plain; charset=utf-8` | `inline` | `CSP: sandbox` |
| HTML, SVG, XML and everything else | `application/octet-stream` | `attachment` | `CSP: sandbox` |

This way an uploaded file can neither be rendered as a page in the app origin nor embedded as a script.

If the file has a download limit (`maxDownloads`), `/raw` only counts complete fetches (without `Range` or starting at byte 0), and only once per visitor session: a preview followed by a download by the same visitor together use up one download. Fetches by the owner and admins never count. Once the limit is reached, the route responds with `410`.

### `/f/:shortId/download` — Force Download

Like `/raw`, but always `Content-Disposition: attachment` and `application/octet-stream`. Every new visitor counts against `maxDownloads`.

### `/f/:shortId/thumb` — Thumbnail

Returns JPEG thumbnail (for videos and PDFs), decrypted if encryption is enabled. `Cache-Control: public, max-age=86400`. The ID must consist of `[A-Za-z0-9_-]` (protection against path traversal via `%2F`).

### `/f/:shortId/delete/:token` — ShareX Deletion

Deletes file without session via unique delete token. The token is only returned on upload and does not appear in any other API response.

### `/s/:token` — Share Link File Serving (`src/routes/shares.js`)

Checks password (via session flag), expiry date and download limit, then serves the file.

### Protection against ID enumeration

All public fetches by ID or token (`/f/*`, `/s/*`, `/api/file/:shortId`, `/api/share-links/:token`, `/api/collections/:id`, pastes) share one rate limit: at most 100 failed fetches (404/410/401 …) per IP in 15 minutes. Successful fetches do not count. Older 8-character file IDs remain valid, but are shorter and therefore easier to guess than new ones.

---

## 10. Authentication & Security

### Session Authentication

- Express session with MongoDB store (`connect-mongo`)
- Session cookie: `httpOnly: true`, `sameSite: 'strict'`, `secure: 'auto'` (set as soon as the request arrives via HTTPS; behind a proxy via `X-Forwarded-Proto` and `TRUST_PROXY`)
- Session duration: configurable via `SiteSettings.sessionDurationDays` (default: 7 days), live-cached for 60 seconds
- Login, registration and installation issue a new session ID (`establishSession`, protection against session fixation)
- On every request, the user's role, active status and `sessionVersion` are read from the database: deleted or deactivated accounts and sessions from before a password change lose their login immediately, role changes take effect immediately

### API Key Authentication

- API keys are stored as SHA-256 hashes, never in plaintext
- The first 8 characters are stored as `apiKeyPrefix` (for display purposes)
- Lookup: `User.findByApiKey(plaintext)` computes hash and searches in `apiKeyHash`
- When downloading the ShareX config, the key is regenerated — the plaintext is visible only at that moment

### Middleware Chain (`src/middleware/auth.js`)

```
requireLogin    → checks req.session.user → 401 if not logged in
requireAdmin    → like requireLogin, additionally role === 'admin' → 403
requireApiKey   → checks Authorization: Bearer, X-API-Key, ?api_key= or req.body.token
```

All routers are created via `asyncRouter()`: errors in `async` handlers reach the central error handler (`500`) instead of leaving the request hanging. An `uncaughtException` terminates the process, Docker restarts it (`restart: unless-stopped`).

### CSRF Protection

`requireSameOrigin()` in `app.js` compares the `Origin` header with the `Host` header for all API routes. Complements `sameSite: 'strict'` cookies.

### Content Security Policy

```
default-src 'self';
script-src 'self' https://static.cloudflareinsights.com;
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
media-src 'self' blob:;
connect-src 'self' https://cloudflareinsights.com;
frame-ancestors 'self';
base-uri 'none';
form-action 'self';
object-src 'none';
```

### Security Headers

- `Strict-Transport-Security: max-age=31536000; includeSubDomains` (only on HTTPS requests)
- `X-Frame-Options: SAMEORIGIN`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: same-origin` (file, paste and share URLs are not leaked to third-party sites via Referer)
- `Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()`

### Rate Limiting

| Endpoint | Limit | Window | Key |
|---|---|---|---|
| Upload (`/upload`, `/api/upload`, `/api/web-upload`) | 60 requests | 15 minutes | IP |
| Auth (`/api/auth/login`, `/register`, etc.) | 10 requests | 15 minutes | IP |
| Password reset | 5 requests | 1 hour | IP |
| Password checks for share links, collections, pastes | 10 failed attempts | 15 minutes | IP |
| Account actions (name, password, email, verification email, deletion) | 10 requests | 15 minutes | User |
| Failed ID/token fetches (see chapter 9) | 100 requests | 15 minutes | IP |
| WebSocket | see chapter 8 | — | Connection / IP / user |

The client IP depends on `TRUST_PROXY`; the app port must therefore only be reachable through the reverse proxy (`BIND_ADDRESS`), otherwise `X-Forwarded-For` can be spoofed.

### Logging

The access log (stdout → Docker log) contains truncated IP addresses (IPv4 to `/24`, IPv6 to `/48`). API keys (`api_key=`), tokens in query parameters (`token=`), delete tokens and share tokens are redacted. The audit log stores the full IP and is deleted automatically after 90 days.

### File Blocklist

The following MIME types and extensions are rejected on upload:

**Blocked MIME types:** `application/x-executable`, `application/x-sh`, `application/x-csh`, `application/x-bat`

**Blocked extensions:** `.bat`, `.cmd`, `.com`, `.ps1`, `.psm1`, `.psd1`, `.sh`, `.bash`, `.csh`, `.zsh`, `.fish`, `.vbs`, `.vbe`, `.jse`, `.scr`, `.pif`, `.application`, `.gadget`, `.hta`, `.php`, `.php3–5`, `.phtml`, `.asp`, `.aspx`, `.jsp`, `.jspx`, `.cfm`

### Path Traversal Protection

All file accesses via `resolveUploadPath()` verify that the resolved path lies within `UPLOAD_DIR`. Thumbnail IDs are additionally checked against `[A-Za-z0-9_-]`.

---

## 11. Upload System

### Standard Upload (Multer)

- **Storage:** `multer.diskStorage` → `uploads/{folderName}/{8hex}{.ext}`
- **Filename:** `crypto.randomBytes(4).hex() + original-extension`
- **Limit:** `MAX_FILE_SIZE_MB` (default: 100 MB)
- **Location:** User-specific folder (`user.folderName`)
- **MIME type:** reduced to exactly one `type/subtype` by `normalizeMime()` (parameters and comma-separated extra types are dropped, invalid values become `application/octet-stream`)
- **Encryption:** with `ENCRYPTION_KEY`, `sealUpload()` encrypts the file in place; a plaintext copy (`<file>.plain-<hex>`) only remains until the thumbnail has been generated
- **ShareX endpoint `/upload`:** Multer writes the file before the API key check; if the request is rejected, it is deleted again immediately

### Chunked Upload (>250 MB)

The frontend client automatically switches to chunked mode for large files.

**Server-side directory structure:**
```
uploads/.chunks/{uploadId}/
  meta.json          { filename, mimeType, totalSize, totalChunks, userId, createdAt }
  chunk-0
  chunk-1
  ...
  chunk-N
```

**Chunk size:** 10–20 MB (max 51 MB accepted for backward compatibility)  
**Parallelism:** 3–5 concurrent chunk uploads  
**Assembly:** Stream-based (no full loading into RAM)  
**Size check:** received bytes must not exceed `totalSize`; the finished file must be exactly `totalSize` bytes  
**Cleanup:** unfinished upload directories are deleted by the retention job after 24 hours

### Avatar Upload

- **Storage:** `multer.memoryStorage()` (no disk buffer)
- **Location:** `uploads/.avatars/{userId}{.ext}`
- **Limit:** 2 MB
- **Formats:** JPEG, PNG, GIF, WebP

---

## 12. Thumbnail Generation

Thumbnails are generated asynchronously after upload (`startThumbnail()` — errors are silently ignored). With Docker Compose, ffmpeg and Ghostscript do not run in the app container but in a separate `thumbnailer` container: no network, no secrets, user `nobody`, read-only filesystem and no access to `uploads/`. The app copies each source file into the shared `thumbjobs` volume (`in/`), the worker (`src/thumbnailWorker.js`) writes the result to `out/`, and the app only accepts it as a regular file of at most 2 MB (no symlinks). If the container is not running, thumbnails are skipped and the app logs a warning once. Without `THUMBNAIL_WORKER_DIR` (local development) the tools run directly in the app with an empty environment (only `PATH`).

If `ENCRYPTION_KEY` is set, the thumbnail is generated from the plaintext copy, then encrypted, and the copy is deleted. If generation fails, any partially written thumbnail is removed.

### Video Thumbnails (ffmpeg)

```bash
ffmpeg -y -i <file> -ss 00:00:01 -vframes 1 \
  -vf "scale=320:320:force_original_aspect_ratio=increase,crop=320:320" \
  -q:v 3 uploads/.thumbnails/<shortId>.jpg
```

### PDF Thumbnails (Ghostscript)

```bash
gs -dNOPAUSE -dBATCH -dSAFER \
  -sDEVICE=jpeg -dFirstPage=1 -dLastPage=1 \
  -r72 -dJPEGQ=85 \
  -sOutputFile=uploads/.thumbnails/<shortId>.jpg \
  <file>
```

**Timeout:** 30 seconds per thumbnail generation  
**Fallback:** If ffmpeg/ghostscript is not available, generation is silently skipped.

### Backfill Script

```bash
npm run migrate:thumbnails
# or in container:
docker exec -it <container> npm run migrate:thumbnails
```

For encrypted files, the script briefly decrypts the source into a temporary file and encrypts the generated thumbnail.

---

## 13. Email & SMTP

### Configuration

SMTP is activated when `SMTP_HOST` is set. `mailer.isConfigured()` checks this value.

### Email Templates

All emails are sent in the user's language (8 languages). Templates are embedded in `src/utils/mailer.js`.

**Email types sent:**

| Type | Trigger | Token Validity |
|---|---|---|
| Email verification | Registration, email change | 24 hours |
| Password reset | `POST /api/auth/forgot-password` | 1 hour |

### Token Security

- Tokens: `crypto.randomBytes(32).hex()` (64 hex characters)
- Stored: SHA-256 hash of the token
- Email contains plaintext token as URL parameter
- Verification: hash of incoming token compared against stored hash

---

## 14. Internationalization

**Library:** i18next + react-i18next + i18next-browser-languagedetector

**Supported Languages:**

| Code | Language |
|---|---|
| `en` | English |
| `de` | Deutsch |
| `fr` | Français |
| `es` | Español |
| `it` | Italiano |
| `pt` | Português |
| `ja` | 日本語 |
| `zh` | 中文 |

**Language Selection:**
1. Browser language detection (automatic)
2. User preference in the database (`user.language`)
3. Persistence via `PATCH /api/user/language`

Translation files: `client/src/i18n/locales/{code}.json`

---

## 15. Frontend (React SPA)

### Router Configuration (`client/src/App.jsx`)

| Route | Component | Auth |
|---|---|---|
| `/` | Redirect → `/gallery` | No |
| `/auth/login` | Login.jsx | No |
| `/auth/register` | Register.jsx | No |
| `/auth/forgot-password` | ForgotPassword.jsx | No |
| `/auth/reset-password` | ResetPassword.jsx | No |
| `/install` | Install.jsx | No |
| `/upload` | Upload.jsx | **Yes** |
| `/gallery` | Gallery.jsx | **Yes** |
| `/f/:shortId` | FileView.jsx | **Yes** |
| `/collections` | Collections.jsx | **Yes** |
| `/c/:id` | CollectionView.jsx | No (public) |
| `/s/:token` | ShareView.jsx | No (public) |
| `/settings` | Settings.jsx | **Yes** |
| `/admin` | Dashboard.jsx | **Admin** |
| `/admin/users` | Users.jsx | **Admin** |
| `/admin/files` | Files.jsx | **Admin** |
| `/admin/audit-log` | AuditLog.jsx | **Admin** |
| `/admin/site-settings` | SiteSettings.jsx | **Admin** |
| `/admin/import` | Import.jsx | **Admin** |
| `/privacy` | PrivacyPolicy.jsx | No |
| `/terms` | TermsOfService.jsx | No |

### Auth Context (`client/src/context/AuthContext.jsx`)

Global state for the logged-in user. Initialized at app start via `GET /api/auth/me`.

### WebSocket Hook (`client/src/hooks/useWebSocket.js`)

Manages the persistent WS connection. Provides `sendMessage()` and event handler registration. Reconnect logic on connection drop.

### UI Components

Based on **shadcn/ui** (Radix UI Primitives + Tailwind CSS):

- `Dialog`, `AlertDialog`, `DropdownMenu`, `ContextMenu`, `Popover`
- `Select`, `Checkbox`, `Input`, `Textarea`, `Label`
- `Card`, `Badge`, `Button`, `Separator`, `Tabs`, `Table`
- `Toast` / `Toaster` for notifications
- `Calendar` / `DateTimePicker` for expiry date selection
- `Pagination` for paginated lists
- `ScrollArea`, `Tooltip`

---

## 16. Admin Dashboard

The admin dashboard (`/admin/*`) is accessible only to users with `role: 'admin'`.

### Dashboard (`/admin`)

- Total number of users, files, storage usage
- 10 most recently uploaded files
- Live updates via WebSocket (`stats:invalidate`)

### User Management (`/admin/users`)

- All users with file count and storage usage
- Create users, activate/deactivate, change role (deactivation and demotion take effect immediately, including open sessions and WebSocket connections)
- Reset password (logs the user out everywhere), regenerate API key
- Change folder name (physical files are moved on the server)
- Delete user (all data as with self-deletion, see chapter 17)

### File Management (`/admin/files`)

- All files from all users, paginated
- Search by filename
- Delete file

### Audit Log (`/admin/audit-log`)

- Paginated log of all actions (50/page)
- Filter by username and action
- CSV export for regulatory purposes

### Site Settings (`/admin/site-settings`)

- Operator information (name, address, email, hosting provider)
- Enable Cloudflare Analytics
- File retention period
- Session duration
- Enable/disable registration

### XBackBone Import (`/admin/import`)

- Preview and import from XBackBone SQLite database
- Users are matched by username
- Idempotent (already imported files are skipped)

---

## 17. GDPR / Privacy

| Feature | GDPR Article |
|---|---|
| Privacy policy (configurable) | Art. 13/14 – Transparency |
| Terms of service page (configurable) | Art. 13/14 – Transparency |
| Data export (JSON with URLs) | Art. 20 – Data portability |
| Account deletion (files, pastes, collections, share links, avatar) | Art. 17 – Right to erasure |
| Audit log (90-day TTL via MongoDB) | Art. 5(2) – Accountability |
| Audit log CSV export | Art. 5(2) – Accountability |
| Configurable file retention | Art. 5(1)(e) – Storage limitation |
| API keys as SHA-256 hash | Art. 32 – Security |
| Passwords as bcrypt (12 rounds) | Art. 32 – Security |
| Cookie consent for Cloudflare Analytics | Art. 13 – Transparency |
| Anonymization on account deletion | Art. 17 – Right to erasure |
| Optional encryption of stored files (`ENCRYPTION_KEY`) | Art. 32 – Security |
| Truncated IP addresses and redacted tokens in the access log | Art. 5(1)(c) – Data minimization |

### GDPR Deletion Flow

On account deletion (`user:delete-account` / `DELETE /api/user/account`) and on deletion by an admin (`admin:users:delete` / `DELETE /api/admin/users/:id`), the same flow runs (`src/utils/deleteUserData.js`):
1. All user files are deleted from disk
2. Thumbnails are deleted
3. Share links created by the user and those pointing to the user's files are deleted
4. The user's pastes and collections are deleted; the user's files are also removed from other users' collections
5. Avatar is deleted
6. Audit log entries are anonymized (`username: '[deleted]'`, `ip: null`, `userId: null`)
7. User document is deleted
8. On self-deletion: the session is destroyed; open sessions and WebSocket connections lose their login on the next request

The audit entry of the deletion itself remains as proof and is deleted automatically after 90 days.

---

## 18. Background Jobs

### Retention Cleanup (`src/jobs/retentionCleanup.js`)

- **Execution:** On startup and then daily (`setInterval(runRetentionCleanup, 24h)`)
- **Action:** If `SiteSettings.fileRetentionDays > 0`, files older than this value are deleted; also self-destructing files after `expiresAt` or once `maxDownloads` is reached
- Deletes: file on disk, thumbnail, MongoDB document
- Cleans up: unfinished chunked uploads older than 24 hours and leftover plaintext copies of encrypted uploads (`*.plain-*`) older than 1 hour
- Broadcasts `stats:invalidate` to admins

### MongoDB TTL Indexes (automatic)

| Collection | TTL | Trigger |
|---|---|---|
| `AuditLog` | 90 days | `timestamp` |
| `Collection` | 7 days after `expiresAt` | `expiresAt` |
| `ShareLink` | 7 days after `expiresAt` | `expiresAt` |

---

## 19. Deployment

### Docker (recommended)

```bash
git clone https://github.com/Christianoooooo/sharely.git
cd sharely
cp .env.example .env
# Edit .env (SESSION_SECRET, MONGO passwords, BASE_URL)
docker compose up -d
```

**Services:**
- `app` — Node.js app (port 3000, published only on `127.0.0.1` by default, see `BIND_ADDRESS`)
- `mongo` — MongoDB 9 (port 127.0.0.1:27017, not externally accessible)
- `updater` — optional self-updater (only with profile `updater`)

**Volumes:**
- `uploads` — persistent file storage
- `mongo_data` — MongoDB data
- `control` — exchange between app and updater

**Health checks:** App checks HTTP 200 on `/`, MongoDB checks `db.adminCommand('ping')`.

### Nginx Reverse Proxy

```nginx
server {
    listen 443 ssl;
    server_name files.example.com;

    client_max_body_size 2100M;  # At least as large as the biggest chunk + buffer

    location / {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # WebSocket support
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

> `BASE_URL` in `.env` must match the public domain.

### Cloudflare Tunnel / proxy in a container

By default Docker publishes the app port only on `127.0.0.1` (`BIND_ADDRESS`). A proxy running directly on the host, like the nginx example above, reaches it. A proxy or `cloudflared` running in its own container does not, and answers with **502 Bad Gateway**.

- **Recommended:** attach the proxy container to the sharely Docker network (`<project>_default`, by default `sharely_default`) and point it to `http://app:3000`. No port needs to be published then:
  ```bash
  docker network connect sharely_default <cloudflared-or-proxy-container>
  ```
  To keep this across restarts, declare the network as `external` in the proxy's compose file.
- **With an external firewall** that blocks port 3000 from the internet (e.g. Hetzner Cloud Firewall): set `BIND_ADDRESS=0.0.0.0` in `.env`. Do not do this without such a firewall: Docker bypasses host firewalls like `ufw`, and anyone reaching the port directly bypasses TLS and can spoof `X-Forwarded-For`, which defeats the rate limits.

The proxy must pass on the original `Host` header (WebSocket connections are rejected if `Origin` and `Host` differ) and `X-Forwarded-Proto` (needed for secure cookies and HSTS). Cloudflare Tunnel and the nginx example do this by default; do not set `httpHostHeader` in the tunnel configuration. After setting up, check that the audit log shows real client IPs; otherwise adjust `TRUST_PROXY`.

> **Upgrade note:** Earlier versions published port 3000 on all interfaces. If your proxy runs in a container, set `BIND_ADDRESS` or attach the network as described above before updating.

### Encryption at rest

With `ENCRYPTION_KEY` set, sharely encrypts every new upload and its thumbnail with AES-256-GCM before storing it (one key per file, derived from the master key). Files are decrypted on the fly when served, including Range requests and ZIP downloads.

- Generate the key once with `openssl rand -base64 32`, put it in `.env` and **back it up separately**: without it, encrypted files cannot be recovered. Changing or removing the key later is not supported.
- Existing files stay unencrypted until you run the migration (back up the `uploads` volume first): `docker compose exec app npm run migrate:encrypt`
- Not covered: pastes, file names and other metadata in MongoDB, avatars, and the process memory of the running server. While an upload is processed (chunk assembly, metadata stripping, thumbnail generation) it briefly exists unencrypted on disk.
- The admin setting for disk/volume encryption only declares volume encryption in the privacy policy and is independent of this.

### First Start

On first start without users, sharely prints a setup token to the log (`docker compose logs app`), or uses `INSTALL_TOKEN` if set. The install page asks for this token and creates the admin account; regular registration never creates an admin.

---

## 20. Development Environment

### Prerequisites

- Node.js ≥ 22
- MongoDB (local or via Docker)
- Optional: ffmpeg, ghostscript (for thumbnails)

### Setup

```bash
# Backend
npm install
cp .env.example .env
# Edit .env

# Frontend
cd client
npm install
```

### Starting

```bash
# Backend (port 3000, with nodemon)
npm run dev

# Frontend (port 5173, separate terminal)
cd client
npm run dev
```

The Vite dev server automatically proxies API requests to `localhost:3000`.

### Build

```bash
npm run build   # Builds client/dist/, backend remains unchanged
npm start       # Starts the production Express server
```

---

## 21. Migrations & Scripts

### Automatic Migrations (on every start)

These migrations run at app startup in `app.js` and are idempotent:

| Migration | File | Function |
|---|---|---|
| User folder migration | `src/migrations/migrateUserFolders.js` | Moves files from `uploads/` into `uploads/{folderName}/` |
| API key hash migration | `src/migrations/migrateApiKeyHashes.js` | Converts plaintext API keys to SHA-256 hashes |

### Manual Scripts

```bash
# Generate thumbnails for already existing files
npm run migrate:thumbnails
# or:
node scripts/generate-missing-thumbnails.js

# Move uploads to user folders (manual)
npm run migrate:user-folders
# or:
node scripts/migrate-uploads-to-user-folders.js

# Encrypt existing files and thumbnails (requires ENCRYPTION_KEY, back up first)
npm run migrate:encrypt
# or in container:
docker compose exec app npm run migrate:encrypt
```

`migrate:encrypt` writes each file encrypted to `<storedName>.enc`, then switches the record over and only then deletes the plaintext. An interrupted run can be safely repeated.

### Database Initialization (Docker)

`scripts/mongo-init.js` is executed on the first start of the MongoDB container and creates the app user with the correct permissions.

---

## 22. End-to-End Tests

**Framework:** Playwright (`@playwright/test`)

### Test Files

| File | Test Suite |
|---|---|
| `e2e/upload.spec.js` | Upload flows |
| `e2e/gallery.spec.js` | Gallery and file management |
| `e2e/admin.spec.js` | Admin dashboard |
| `e2e/sharelink.spec.js` | Share link creation and usage |
| `e2e/tags.spec.js` | Tag management |
| `e2e/bulk-actions-fixes.spec.js` | Bulk actions |

### Running Tests

```bash
# All tests
npm run test:e2e

# With UI
npm run test:e2e:ui
```

**Playwright configuration:** `playwright.config.js` (starts the server with `INSTALL_TOKEN`, default `e2e-install-token`)  
**Global setup:** `e2e/global-setup.js` (runs the installation with this token, creates test users, admin, etc.)  
**Helpers:** `e2e/helpers.js` (shared helper functions)

### Unit Tests

```bash
npm test
```

Runs without a database: `src/utils/validateEmail.test.js`, `src/utils/stripMetadata.test.js` and `src/utils/fileCrypto.test.js` (encryption: roundtrip, byte ranges, tamper detection).

---

## Appendix: Audit Log Actions

| Action | Trigger |
|---|---|
| `login` | Successful login |
| `logout` | Logout |
| `register` | Registration |
| `upload` | File upload |
| `delete_file` | File deleted |
| `delete_account` | Account deleted |
| `change_password` | Password changed |
| `change_username` | Username changed |
| `change_email` | Email changed |
| `verify_email` | Email verified |
| `forgot_password` | Password reset requested |
| `reset_password` | Password reset |
| `regen_api_key` | API key regenerated |
| `sharex_config` | ShareX configuration downloaded |
| `export_data` | Data export |
| `admin_create_user` | Admin: user created |
| `admin_delete_user` | Admin: user deleted |
| `admin_toggle_user` | Admin: user activated/deactivated |
| `admin_change_role` | Admin: user role changed |
| `admin_change_password` | Admin: password set |
| `admin_regen_key` | Admin: API key regenerated |

---

*Documentation generated from the source code of sharely v1.0.0*
