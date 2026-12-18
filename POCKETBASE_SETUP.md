# Hostinger Managed PocketBase Integration Guide — PRIZE FOR DICE | BLOG

This guide documents the PocketBase collections, API rules, storage optimization, cold-start handling, and backup export procedures for running **BLOG | PRIZE FOR DICE** on Hostinger Premium Web Hosting with Hostinger's Managed PocketBase.

---

## 1. Architecture & Route Protection

- **PocketBase SDK base URL**:
  - In production (same domain): `window.location.origin` (the official `pocketbase` JS SDK automatically appends `/api/` and `/_/` — **do not** append `/api/` to the base URL).
  - In local development: configure `VITE_POCKETBASE_URL=http://127.0.0.1:8090` in `.env` (leave empty in production).
- **Reserved Paths Protection (`/api/` and `/_/`)**:
  - `public/.htaccess` explicitly excludes `/api/` and `/_/` from SPA fallback rewriting:
    ```apache
    RewriteCond %{REQUEST_URI} ^/(api|_)(/|$) [NC]
    RewriteRule ^ - [L]
    ```
  - `server.js` only exposes custom Node endpoints under `/backend/*` (e.g., `/backend/health`) and explicitly blocks `/api/*` and `/_/*` from returning `index.html`.
  - `src/App.tsx` excludes `api`, `_`, and `backend` segments from article slug matching.

---

## 2. PocketBase Collections & Schemas

Create the following collections in the Hostinger PocketBase Admin Dashboard (`https://yourdomain.com/_/`):

### A. `blog_admins` (**Auth Collection**)
Dedicated admin & editor authentication collection (never use `_superusers` in the frontend).

1. **Options**:
   - **Disable public registration**: Under collection API Rules, leave **Create** restricted to authenticated active admins (`@request.auth.id != "" && @request.auth.collectionName = "blog_admins" && @request.auth.isActive = true && @request.auth.role = "admin"`).
   - Enable **Email/Password** auth (and optionally Google OAuth2 if configured).
2. **Fields**:
   - `name` (`Text`, max 120)
   - `role` (`Select`, single value: `admin`, `editor`, required)
   - `isActive` (`Bool`, default `true`)
3. **API Rules**:
   - **List / View**: `@request.auth.id != "" && @request.auth.collectionName = "blog_admins" && @request.auth.isActive = true`
   - **Create**: `@request.auth.id != "" && @request.auth.collectionName = "blog_admins" && @request.auth.isActive = true && @request.auth.role = "admin"`
   - **Update**: `@request.auth.id != "" && @request.auth.collectionName = "blog_admins" && @request.auth.isActive = true && @request.auth.role = "admin"`
   - **Delete**: `@request.auth.id != "" && @request.auth.collectionName = "blog_admins" && @request.auth.isActive = true && @request.auth.role = "admin" && id != @request.auth.id`
4. **Initial Bootstrap Admin**:
   - Inside PocketBase Admin Dashboard (`/_/`), manually create your primary admin record in `blog_admins` (for example `prizefordice.official@gmail.com`, `role = "admin"`, `isActive = true`, `verified = true`).

---

### B. `site_settings` (**Base Collection**)
Stores homepage visibility toggles, navigation labels, social URLs, manifesto quote, expanding banner text, footer copyright, and categories.

1. **Fields**:
   - `key` (`Text`, required, unique index — primary record uses `"main"`)
   - `navStoryLabel` (`Text`)
   - `socialXUrl` (`URL` or `Text`)
   - `socialFacebookUrl` (`URL` or `Text`)
   - `socialInstagramUrl` (`URL` or `Text`)
   - `showLatestSection` (`Bool`)
   - `latestHeading` (`Text`)
   - `showLyricsSection` (`Bool`)
   - `lyricsHeading` (`Text`)
   - `showStorySection` (`Bool`)
   - `marqueeTopText` (`Text`)
   - `marqueeBottomRightPrefix` (`Text`)
   - `showCriticSection` (`Bool`)
   - `criticHeading` (`Text`)
   - `showAllThingsSection` (`Bool`)
   - `allThingsHeading` (`Text`)
   - `showManifestoQuote` (`Bool`)
   - `manifestoQuote` (`Text`)
   - `showExpandingBanner` (`Bool`)
   - `bannerKicker` (`Text`)
   - `bannerLineOne` (`Text`)
   - `bannerLineTwoPrefix` (`Text`)
   - `bannerLineTwoAccent` (`Text`)
   - `defaultPhotoCredit` (`Text`)
   - `footerCopyright` (`Text`)
   - `categories` (`JSON`)
   - `updatedBy` (`Text`)
2. **API Rules**:
   - **List / View**: `` (Empty = public read)
   - **Create / Update / Delete**: `@request.auth.id != "" && @request.auth.collectionName = "blog_admins" && @request.auth.isActive = true`

---

### C. `articles` (**Base Collection**)
Stores all published articles and editorial drafts.

1. **Fields**:
   - `slug` (`Text`, required, unique index — preserves clean `blog.prizefordice.com/<slug>` URLs)
   - `title` (`Text`, required)
   - `category` (`Text`, required)
   - `status` (`Select`, single value: `published`, `draft`, required)
   - `author` (`Text`)
   - `date` (`Text`)
   - `readTime` (`Text`)
   - `image` (`Text`)
   - `inlineImage` (`Text`)
   - `inlineCaption` (`Text`)
   - `heroBgText` (`Text`)
   - `leadHeading` (`Text`)
   - `excerpt` (`Text`)
   - `body` (`JSON` — array of paragraph strings)
   - `callouts` (`JSON`)
   - `bulletHighlights` (`JSON`)
   - `originalLyrics` (`JSON`)
   - `thaiLyrics` (`JSON`)
   - `tags` (`JSON`)
   - `translations` (`JSON`)
   - `sortOrder` (`Number`)
   - `ownerId` (`Text`)
2. **API Rules**:
   - **List / View**: `status = "published" || (@request.auth.id != "" && @request.auth.collectionName = "blog_admins" && @request.auth.isActive = true)`
   - **Create / Update / Delete**: `@request.auth.id != "" && @request.auth.collectionName = "blog_admins" && @request.auth.isActive = true`

---

### D. `media_assets` (**Base Collection with PocketBase File Storage**)
Stores optimized images uploaded from Admin Studio, keyed by SHA-256 hash to eliminate duplicates and conserve Hostinger disk & inodes.

1. **Fields**:
   - `file` (`File`, single file, max size `5242880` bytes / 5 MB, allowed MIME types: `image/webp,image/jpeg,image/png,image/gif,image/avif`)
   - `sha256` (`Text`, unique index)
   - `originalName` (`Text`)
   - `mimeType` (`Text`)
   - `sizeBytes` (`Number`)
   - `width` (`Number`)
   - `height` (`Number`)
   - `uploadedBy` (`Text`)
2. **API Rules**:
   - **List / View**: `` (Public read so article images render cleanly; upload/delete strictly admin-only)
   - **Create / Update / Delete**: `@request.auth.id != "" && @request.auth.collectionName = "blog_admins" && @request.auth.isActive = true`

---

### E. `activity_logs` (**Base Collection**)
Stores immutable editorial audit snapshots so admins can restore articles, categories, or site settings.

1. **Fields**:
   - `targetType` (`Text`)
   - `targetId` (`Text`)
   - `targetTitle` (`Text`)
   - `action` (`Text`)
   - `summary` (`Text`)
   - `beforeSnapshot` (`JSON` or `Text`)
   - `afterSnapshot` (`JSON` or `Text`)
   - `actorId` (`Text`)
   - `actorEmail` (`Text`)
   - `actorName` (`Text`)
   - `createdAtMs` (`Number`)
2. **API Rules**:
   - **List / View / Create**: `@request.auth.id != "" && @request.auth.collectionName = "blog_admins" && @request.auth.isActive = true`
   - **Update / Delete**: `null` (Locked — prevents tampering with audit history)

---

## 3. Storage & Cold-Start Optimizations Implemented

- **WebP Compression**: Images selected in Admin Studio are resized client-side (max 1600 px) and compressed iteratively to WebP targeting **100–250 KB** (GIFs bypass canvas re-encoding up to 4 MB to preserve animation). Videos are rejected.
- **Deduplication & Asset Reuse**: Before uploading, the client computes the SHA-256 hash of the compressed image and queries `media_assets`. Matching hashes reuse the existing PocketBase file URL immediately without consuming extra disk space or inodes. Admins can also pick any previously uploaded file from the PocketBase Media Library drawer.
- **Safe Deletion Guard**: Deleting an image from `media_assets` scans `articles` (`image` and `inlineImage`) and blocks deletion if any article still references that URL.
- **Lazy Loading & Caching**: Article artworks use `loading="lazy" decoding="async"`, and `public/.htaccess` sets long-lived `Cache-Control` headers for static assets/images while keeping `index.html` `no-cache`.
- **Cold-Start Resilience**: Safe read queries use `withColdStartRetry` (exponential backoff, max 3 attempts) and display a subtle status pill (`กำลังเชื่อมต่อฐานข้อมูล PocketBase...`) when Hostinger wakes a sleeping PocketBase instance. Zero background polling or artificial keep-alives are used.

---

## 4. Exporting Backups (Data Protection)

Never delete or recreate your Hostinger Managed PocketBase instance during updates. To back up both your SQLite database (`data.db`) and uploaded `media_assets` files:

1. Sign in to the PocketBase Admin UI at `https://yourdomain.com/_/`.
2. Open **Settings → Backups**.
3. Click **Create backup** (creates a timestamped `.zip` archive containing the SQLite database and `storage/` files).
4. Click **Download** to save the `.zip` archive locally (or configure S3-compatible off-site backups under Settings → Backups).
5. You can also export JSON/CSV snapshots of `articles` and `site_settings` directly from the Collections view (`Export` menu), or restore individual article/setting edits anytime inside `/admin → ประวัติ LOG & กู้คืน`.

---

## 5. Hostinger Deployment Checklist

1. Build locally or via Hostinger Git deployment:
   ```bash
   npm install
   npm run build
   ```
2. Ensure `.env` on Hostinger leaves `VITE_POCKETBASE_URL` unset/empty so `window.location.origin` is used for same-origin `/api/` calls.
3. For Node/Express hosting on Hostinger, start with `npm start` (`node server.js`). For static `dist/` hosting on Hostinger Apache/LiteSpeed, ensure `dist/.htaccess` (copied from `public/.htaccess`) is deployed so `/api/` and `/_/` pass directly to Managed PocketBase.
