# CoRE VCET Platform — Frontend API Integration Reference

> **Base URL (Local):** `http://localhost:3000/api`  
> **Stack:** Next.js 14 App Router + TypeScript + Prisma (PostgreSQL) + NextAuth v4 + Zod

---

## 1. Conventions & Authentication

### Standard JSON Envelopes
All new domain endpoints return a consistent envelope:

**Success (`200` / `201`):**
```json
{
  "ok": true,
  "data": { ... }
}
```

**Error (`4xx` / `5xx`):**
```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": {
      "fieldName": ["Error description"]
    },
    "formErrors": []
  }
}
```

> **Note on Legacy Auth/System Routes:** `POST /api/auth/signup`, `GET /api/admin/ping`, and `GET /api/admin/audit-logs` predate the `{ ok, data }` envelope and return `{ error, details? }` or `{ message, user }` / `{ logs, nextCursor }` directly.

### Pagination Envelope (`data`)
Paginated list endpoints return:
```json
{
  "ok": true,
  "data": {
    "items": [ ... ],
    "pagination": {
      "page": 1,
      "limit": 12,
      "total": 24,
      "totalPages": 2
    }
  }
}
```

### Session Cookie Authentication
- Authentication uses **NextAuth v4** with a `JWT` session strategy stored in an `HttpOnly`, `SameSite=Lax` cookie (`next-auth.session-token` in dev, `__Secure-next-auth.session-token` in production).
- In browser `fetch()` calls, always pass `credentials: "include"` for authenticated/admin endpoints:
  ```ts
  const res = await fetch("/api/events/core-hacksprint-2026/register", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ notes: "Systems track" }),
  });
  ```

### RBAC Role Hierarchy (`src/lib/permissions.ts`)
- **Implied Hierarchy:**
  - `SUPER_ADMIN` → implies `ADMIN` → implies `MEMBER`
- **Contextual Additive Roles:** `EVENT_ORGANIZER`, `CONTENT_CONTRIBUTOR`
- **Base Role:** `STUDENT`

| Endpoint Group | Required Role(s) |
| :--- | :--- |
| Public reads (`/health`, `/settings`, `/events`, `/projects`, `/announcements`, `/members`, `/achievements`, `/gallery`) | None (Public) |
| Student actions (`POST /events/[slug]/register`, `GET /me/registrations`, `POST/GET /join`) | Authenticated (`STUDENT`+) |
| Event Management (`POST /admin/events`, `PATCH /admin/events/[id]`) | `ADMIN`, `SUPER_ADMIN`, or `EVENT_ORGANIZER` |
| Content Management (`POST/PATCH /admin/projects*`, `POST/PATCH /admin/announcements*`) | `ADMIN`, `SUPER_ADMIN`, or `CONTENT_CONTRIBUTOR` |
| Media Upload (`POST /admin/media/upload`) | `ADMIN`, `SUPER_ADMIN`, `CONTENT_CONTRIBUTOR`, or `EVENT_ORGANIZER` |
| Platform Admin (`PATCH /admin/settings`, `GET /admin/members`, `PATCH /admin/members/[id]/roles`, `GET/PATCH /admin/applications*`, `GET /admin/ping`) | `ADMIN` or `SUPER_ADMIN` *(except granting/revoking `SUPER_ADMIN`, which requires `SUPER_ADMIN`)* |
| Audit Logs (`GET /admin/audit-logs`) | `SUPER_ADMIN` only |

### `multipart/form-data` Upload Rules (`POST /api/admin/media/upload`)
- Do **not** manually set `Content-Type: multipart/form-data` in browser `fetch()`—pass a `FormData` instance directly so the browser sets the boundary.
- Allowed MIME types (verified against magic bytes): `image/jpeg`, `image/png`, `image/webp`, `image/gif`.
- Maximum size: `5 MB` (`5 * 1024 * 1024` bytes).

---

## 2. Public & Auth Endpoints

### `GET /api/health`
Database connectivity check.
- **Auth:** Public
- **Response (`200`):**
  ```json
  {
    "ok": true,
    "data": {
      "status": "healthy",
      "database": "up",
      "timestamp": "2026-11-29T11:30:00.000Z"
    }
  }
  ```
- **Error (`503`):** `{ "ok": false, "error": { "code": "DB_UNAVAILABLE", "message": "Database not reachable" } }`

### `GET | POST /api/auth/[...nextauth]`
NextAuth v4 handler (Credentials login, Google OAuth, `/api/auth/session`, `/api/auth/signin`, `/api/auth/signout`).

### `POST /api/auth/signup`
Registers a new `STUDENT` account (rate-limited: 10 requests / 60s per IP).
- **Auth:** Public
- **Request Body:**
  | Field | Type | Rules |
  | :--- | :--- | :--- |
  | `name` | `string` | Required, 2–80 chars |
  | `email` | `string` | Required, valid email |
  | `password` | `string` | Required, 10–128 chars |
- **Response (`201`):**
  ```json
  {
    "message": "User created successfully",
    "user": {
      "id": "clx...",
      "name": "Aditi Sharma",
      "email": "aditi@vcetputtur.ac.in",
      "roles": ["STUDENT"]
    }
  }
  ```
- **Errors:** `400` (validation/JSON), `409` (`Email is already registered`), `429` (rate limited).

### `GET /api/settings`
Returns public site configuration with fallback defaults for unset keys (`force-dynamic`).
- **Auth:** Public
- **Response (`200`):**
  ```json
  {
    "ok": true,
    "data": {
      "contactEmail": "core@vcetputtur.ac.in",
      "githubUrl": "https://github.com/core-vcet",
      "linkedinUrl": "",
      "instagramUrl": "",
      "joinOpen": true,
      "leadershipName": "CoRE Student Lead",
      "leadershipRole": "President, CoRE VCET",
      "leadershipMessage": "Centre of Research Excellence (CoRE) at VCET Puttur is an active student engineering community..."
    }
  }
  ```

---

## 3. Events & Student Registrations

### `GET /api/events`
Lists published events (`DRAFT` and `CANCELLED` are excluded).
- **Auth:** Public
- **Query Parameters:**
  | Param | Type | Default | Description |
  | :--- | :--- | :--- | :--- |
  | `timeframe` | `"upcoming" \| "past" \| "all"` | `"upcoming"` | Filters by `startAt >= now` or `startAt < now` |
  | `status` | `EventStatus` | — | `UPCOMING`, `REGISTRATION_OPEN`, `REGISTRATION_CLOSED`, `ONGOING`, `COMPLETED`, `ARCHIVED` |
  | `seriesSlug` | `string` | — | Filter by `EventSeries.slug` (max 80) |
  | `search` | `string` | — | Case-insensitive match on `title`, `tagLine`, `description`, `location` (max 80) |
  | `page` | `number` | `1` | Integer `>= 1` |
  | `limit` | `number` | `12` | Integer `1..50` |
- **Response (`200`):** `{ ok: true, data: { items: [...], pagination: {...} } }`
  Each item includes: `id`, `title`, `slug`, `tagLine`, `description`, `location`, `isOnline`, `startAt`, `endAt`, `registrationDeadline`, `capacity`, `registeredCount`, `spotsRemaining`, `bannerUrl`, `status`, `eligibility`, `series` (`{ id, name, slug } | null`).

### `GET /api/events/[slug]`
Fetches full details for a single published event including `schedule` and `rules`.
- **Auth:** Public
- **Response (`200`):** Same fields as list item plus `schedule` (`id`, `title`, `description`, `startTime`, `endTime`, `speaker`, `room`), `rules` (`id`, `rule`, `order`), `createdAt`, `updatedAt`.
- **Errors:** `404 NOT_FOUND` if missing or `DRAFT`/`CANCELLED`.

### `POST /api/events/[slug]/register`
Registers the authenticated user for a `REGISTRATION_OPEN` event inside an atomic transaction.
- **Auth:** Authenticated (`STUDENT`+)
- **Request Body (optional JSON, `.strict()`):**
  ```json
  {
    "notes": "Interested in systems track",
    "customAnswers": {
      "dietary": "Veg",
      "laptop": true
    }
  }
  ```
- **Response (`201`):**
  ```json
  {
    "ok": true,
    "data": {
      "registrationId": "clx...",
      "passCode": "CORE-A1B2C3D4",
      "eventId": "clx...",
      "eventSlug": "core-hacksprint-2026",
      "eventTitle": "CoRE HackSprint 2026",
      "status": "REGISTERED",
      "registeredAt": "2026-11-29T11:40:00.000Z"
    }
  }
  ```
- **Conflict Response (`409 ALREADY_REGISTERED`):**
  ```json
  {
    "ok": false,
    "error": {
      "code": "ALREADY_REGISTERED",
      "message": "Already registered for this event",
      "details": {
        "registration": {
          "id": "clx...",
          "passCode": "CORE-A1B2C3D4",
          "status": "REGISTERED",
          "registeredAt": "2026-11-29T11:40:00.000Z",
          "event": {
            "id": "clx...",
            "slug": "core-hacksprint-2026",
            "title": "CoRE HackSprint 2026",
            "startAt": "2026-12-15T09:30:00.000Z",
            "venue": "VCET Main Auditorium"
          }
        }
      }
    }
  }
  ```
- **Errors:** `401 UNAUTHORIZED`, `404 NOT_FOUND`, `400 EVENT_CLOSED`, `400 REGISTRATION_CLOSED`, `409 ALREADY_REGISTERED`, `409 EVENT_FULL`.

### `GET /api/me/registrations`
Lists event registrations for the authenticated user ordered by `event.startAt` descending.
- **Auth:** Authenticated (`STUDENT`+)
- **Response (`200`):**
  ```json
  [
    {
      "id": "clx...",
      "passCode": "CORE-A1B2C3D4",
      "status": "REGISTERED",
      "registeredAt": "2026-11-29T11:40:00.000Z",
      "event": {
        "id": "clx...",
        "slug": "core-hacksprint-2026",
        "title": "CoRE HackSprint 2026",
        "category": "Hackathon",
        "status": "REGISTRATION_OPEN",
        "startAt": "2026-12-15T09:30:00.000Z",
        "endAt": "2026-12-16T09:30:00.000Z",
        "venue": "VCET Main Auditorium"
      },
      "team": null
    }
  ]
  ```

---

## 4. Club Recruitment (`/api/join`)

### `POST /api/join`
Submits a new `MembershipApplication` when `SiteSetting.joinOpen` is `true`.
- **Auth:** Authenticated (`STUDENT`+)
- **Request Body (`.strict()`):**
  | Field | Type | Rules |
  | :--- | :--- | :--- |
  | `statement` | `string` | Required, 15–2000 chars |
  | `whyJoin` | `string` | Required, 15–2000 chars |
  | `portfolioUrl` | `string` | Optional valid URL or `""` |
- **Response (`201`):**
  ```json
  {
    "ok": true,
    "data": {
      "id": "clx...",
      "userId": "clx...",
      "status": "PENDING",
      "statement": "...",
      "whyJoin": "...",
      "portfolioUrl": "https://github.com/student-dev",
      "createdAt": "2026-11-29T11:45:00.000Z",
      "updatedAt": "2026-11-29T11:45:00.000Z"
    }
  }
  ```
- **Errors:** `401 UNAUTHORIZED`, `403 RECRUITMENT_CLOSED`, `409 ALREADY_MEMBER`, `409 APPLICATION_PENDING`, `400 VALIDATION_ERROR`.

### `GET /api/join`
Returns the authenticated student's application history ordered by `createdAt` descending.
- **Auth:** Authenticated (`STUDENT`+)
- **Response (`200`):** `{ ok: true, data: [ { id, status, statement, whyJoin, portfolioUrl, adminNotes, reviewedAt, createdAt, updatedAt } ] }`

---

## 5. Projects & Announcements

### `GET /api/projects`
Lists `PUBLISHED` projects (`approvalStatus === "PUBLISHED"`), ordered by `featured` desc, `createdAt` desc.
- **Auth:** Public
- **Query Parameters:**
  | Param | Type | Default | Description |
  | :--- | :--- | :--- | :--- |
  | `status` | `ProjectStatus` | — | `IDEA`, `IN_PROGRESS`, `COMPLETED`, `DEPLOYED`, `ARCHIVED` |
  | `category` | `string` | — | Case-insensitive exact match (max 60) |
  | `featured` | `"true" \| "false"` | — | Filter featured projects |
  | `search` | `string` | — | Search `title`, `shortDescription`, `fullDescription`, `category` (max 80) |
  | `page` | `number` | `1` | Integer `>= 1` |
  | `limit` | `number` | `12` | Integer `1..50` |
- **Response (`200`):** `{ ok: true, data: { items: [...], pagination: {...} } }`
  Each item includes `technologies` (`[{ id, name, slug, icon }]`) and `contributors` (`[{ role, isLead, id, username, displayName, avatarUrl, department, batchYear }]`).

### `GET /api/projects/[slug]`
Fetches a single `PUBLISHED` project by `slug`.
- **Auth:** Public
- **Response (`200`):** `{ ok: true, data: { ... } }`
- **Errors:** `404 NOT_FOUND` if missing or not `PUBLISHED`.

### `GET /api/announcements`
Lists `published: true` announcements ordered by `priority` desc (`URGENT`, `IMPORTANT`, `NORMAL`), `publishedAt` desc, `createdAt` desc.
- **Auth:** Public
- **Query Parameters:**
  | Param | Type | Default | Description |
  | :--- | :--- | :--- | :--- |
  | `pinned` | `"true" \| "false"` | — | `true` filters `IMPORTANT` & `URGENT`; `false` filters `NORMAL` |
  | `priority` | `AnnouncementPriority` | — | `NORMAL`, `IMPORTANT`, `URGENT` |
  | `search` | `string` | — | Search `title`, `content` (max 80) |
  | `page` | `number` | `1` | Integer `>= 1` |
  | `limit` | `number` | `10` | Integer `1..50` |
- **Response (`200`):** `{ ok: true, data: { items: [...], pagination: {...} } }`

### `GET /api/members`
Lists `ACTIVE` CoRE members with strictly public fields (never exposes `email`, `phone`, `usn`, or `passwordHash`).
- **Auth:** Public
- **Query Parameters:**
  | Param | Type | Default | Description |
  | :--- | :--- | :--- | :--- |
  | `search` | `string` | — | Case-insensitive match on `displayName`, `username`, `department`, `bio` (max 80) |
  | `skill` | `string` | — | Exact case-insensitive `Skill.name` filter (max 50) |
  | `page` | `number` | `1` | Integer `>= 1` |
  | `limit` | `number` | `24` | Integer `1..50` |
- **Response (`200`):** `{ ok: true, data: { items: [...], pagination: {...} } }`
  Each item includes: `id`, `username`, `displayName`, `bio`, `avatarUrl`, `department`, `batchYear`, `joinedAt`, `skills` (`[{ id, name, category, proficiency }]`), `links` (`[{ id, title, url, icon }]`), `studentProfile` (`{ department, year } | null`), `projectsCount`.

### `GET /api/achievements`
Lists verified public club achievements (`verified: true`) ordered by `date` desc, `createdAt` desc.
- **Auth:** Public
- **Query Parameters:**
  | Param | Type | Default | Description |
  | :--- | :--- | :--- | :--- |
  | `search` | `string` | — | Search `title`, `description`, `issuer` (max 80) |
  | `page` | `number` | `1` | Integer `>= 1` |
  | `limit` | `number` | `20` | Integer `1..50` |
- **Response (`200`):** `{ ok: true, data: { items: [...], pagination: {...} } }`
  Each item includes: `id`, `title`, `slug`, `description`, `proofUrl`, `issuer`, `date`, `createdAt`, `members` (`[{ role, id, username, displayName, avatarUrl, department, batchYear }]`).

### `GET /api/gallery`
Lists public `Album` records ordered by `createdAt` desc, including linked event and nested `Media` items.
- **Auth:** Public
- **Query Parameters:**
  | Param | Type | Default | Description |
  | :--- | :--- | :--- | :--- |
  | `eventId` | `string` | — | Filter albums linked to a specific `Event.id` |
  | `page` | `number` | `1` | Integer `>= 1` |
  | `limit` | `number` | `12` | Integer `1..50` |
- **Response (`200`):** `{ ok: true, data: { items: [...], pagination: {...} } }`
  Each item includes: `id`, `title`, `slug`, `description`, `coverUrl`, `createdAt`, `event` (`{ id, title, slug } | null`), `media` (`[{ id, title, url, type, createdAt }]`).

---

## 6. Admin & Content Management

### `PATCH /api/admin/settings`
Partially updates public `SiteSetting` keys atomically and logs `SITE_SETTINGS_UPDATED`.
- **Auth:** `ADMIN` | `SUPER_ADMIN`
- **Request Body (`.strict()`, all fields optional):**
  - `contactEmail` (email), `githubUrl` (URL or `""`), `linkedinUrl` (URL or `""`), `instagramUrl` (URL or `""`), `joinOpen` (boolean), `leadershipName` (2–100), `leadershipRole` (2–100), `leadershipMessage` (10–2000).
- **Response (`200`):** `{ ok: true, data: SiteSettingsData }`

### `GET /api/admin/members`
Paginated admin directory of users, roles, `Member`, and `StudentProfile` (excludes password hashes and tokens).
- **Auth:** `ADMIN` | `SUPER_ADMIN`
- **Query Parameters:** `search` (matches `name`, `email`, `member.displayName`, `member.username`, `studentProfile.usn`), `role` (`RoleName`), `status` (`MembershipStatus`), `page` (default `1`), `limit` (`1..50`, default `20`).
- **Response (`200`):** `{ ok: true, data: { items: [...], pagination: {...} } }`

### `PATCH /api/admin/members/[id]/roles`
Replaces/syncs `UserRole` assignments for user `id` and logs `USER_ROLES_UPDATED`.
- **Auth:** `ADMIN` | `SUPER_ADMIN` *(only `SUPER_ADMIN` may grant or revoke `SUPER_ADMIN`)*
- **Request Body (`.strict()`):** `{ "roles": ["MEMBER", "EVENT_ORGANIZER"] }` (min 1 valid `RoleName`)
- **Response (`200`):** `{ ok: true, data: { id, name, email, roles, member } }`
- **Errors:** `404 NOT_FOUND`, `400 INVALID_ROLE`, `403 FORBIDDEN` (privilege escalation), `400 LAST_SUPER_ADMIN`.

### `POST /api/admin/media/upload`
Validates and persists an image under `public/uploads/` + creates a `Media` row + logs `MEDIA_UPLOADED`.
- **Auth:** `ADMIN` | `SUPER_ADMIN` | `CONTENT_CONTRIBUTOR` | `EVENT_ORGANIZER`
- **Request (`multipart/form-data`):**
  - `file`: `File` (required, `<= 5 MB`, magic-byte verified `jpeg`/`png`/`webp`/`gif`)
  - `altText`: `string` (optional, max 200)
  - `folder`: `string` (optional, lowercase slug max 50)
  - `albumId`: `string` (optional, max 64)
- **Response (`201`):** `{ ok: true, data: { id, url, mimeType, sizeBytes, altText, createdAt } }`

### `POST /api/admin/events` & `PATCH /api/admin/events/[id]`
Creates or partially updates an `Event` (`POST` returns `201`, `PATCH` returns `200`) and logs `EVENT_CREATED` / `EVENT_UPDATED`.
- **Auth:** `ADMIN` | `SUPER_ADMIN` | `EVENT_ORGANIZER`
- **Body Fields (`.strict()`):** `title` (3–160), `slug` (optional), `tagLine`, `description` (10–10000), `location`, `isOnline` (boolean), `startAt` (ISO date), `endAt` (ISO date `> startAt`), `registrationDeadline`, `capacity` (int `1..10000` or `null`), `coverMediaId` (validated against `Media`), `bannerUrl`, `status` (`EventStatus`), `eligibility`, `seriesId`.

### `GET /api/admin/applications` & `PATCH /api/admin/applications/[id]/review`
Lists applications (`status`, `search`, `page`, `limit`) and approves/rejects a `PENDING` application.
- **Auth:** `ADMIN` | `SUPER_ADMIN`
- **Review Body (`.strict()`):** `{ "decision": "APPROVED" | "REJECTED", "reviewNotes": "..." }`
- **Side Effects on `APPROVED`:** Upserts/activates `Member` (`ACTIVE`), assigns base `MEMBER` role in `UserRole`, and logs `JOIN_APPLICATION_REVIEWED`.

### `POST /api/admin/projects` & `PATCH /api/admin/projects/[id]`
Creates or updates a `Project` (`POST` returns `201`, `PATCH` returns `200`) and logs `PROJECT_CREATED` / `PROJECT_UPDATED`.
- **Auth:** `ADMIN` | `SUPER_ADMIN` | `CONTENT_CONTRIBUTOR`
- **Body Fields (`.strict()`):** `title` (3–160), `slug` (optional), `shortDescription` (10–300), `fullDescription`, `category`, `status` (`ProjectStatus`), `approvalStatus` (`ApprovalStatus`), `featured` (boolean), `githubUrl`, `deploymentUrl`, `coverMediaId`, `bannerUrl`, `technologies` (`string[]`), `contributorMemberIds` (`string[]`).

### `POST /api/admin/announcements` & `PATCH /api/admin/announcements/[id]`
Creates or updates an `Announcement` (`POST` returns `201`, `PATCH` returns `200`) and logs `ANNOUNCEMENT_CREATED` / `ANNOUNCEMENT_UPDATED`.
- **Auth:** `ADMIN` | `SUPER_ADMIN` | `CONTENT_CONTRIBUTOR`
- **Body Fields (`.strict()`):** `title` (3–160), `slug` (optional), `content` (10–10000), `priority` (`NORMAL` | `IMPORTANT` | `URGENT`), `published` (boolean), `publishedAt`, `eventId`.

### `GET /api/admin/audit-logs` & `GET /api/admin/ping`
- `GET /api/admin/audit-logs` (`SUPER_ADMIN` only): Cursor-paginated audit logs (`?cursor=&limit=25`), returns `{ logs, nextCursor }`.
- `GET /api/admin/ping` (`ADMIN` | `SUPER_ADMIN`): RBAC smoke-check returning `{ message: "pong", user }`.

---

## 7. Complete Error Code Catalog

| HTTP Status | `error.code` | Triggering Endpoint(s) | Recommended Frontend UI Handling |
| :---: | :--- | :--- | :--- |
| `400` | `INVALID_JSON` | All `POST` / `PATCH` JSON endpoints | Show generic request error toast ("Malformed request payload"). |
| `400` | `INVALID_FORM_DATA` | `POST /api/admin/media/upload` | Ensure `FormData` is sent without a manual `Content-Type` header. |
| `400` | `VALIDATION_ERROR` | All validated `GET`, `POST`, `PATCH` endpoints | Map `error.details` keys onto matching form inputs; show `formErrors` as banner. |
| `400` | `INVALID_ROLE` | `PATCH /api/admin/members/[id]/roles` | Show inline error on role selector ("Unknown role selected"). |
| `400` | `LAST_SUPER_ADMIN` | `PATCH /api/admin/members/[id]/roles` | Show alert toast ("Cannot remove the last Super Admin"). |
| `400` | `MISSING_FILE` / `EMPTY_FILE` | `POST /api/admin/media/upload` | Prompt user to select a non-empty image file. |
| `400` | `INVALID_PATH` | `POST /api/admin/media/upload` | Sanitize folder slug before upload. |
| `400` | `INVALID_MEDIA_ID` | `POST/PATCH /api/admin/events*`, `/api/admin/projects*` | Clear stale cover image selection and prompt re-upload. |
| `400` | `INVALID_DATES` | `PATCH /api/admin/events/[id]` | Highlight `endAt` picker ("End time must be after start time"). |
| `400` | `INVALID_CONTRIBUTOR_ID` | `POST/PATCH /api/admin/projects*` | Refresh member picker list and remove invalid member selection. |
| `400` | `INVALID_EVENT_ID` | `POST/PATCH /api/admin/announcements*` | Clear/refresh linked event selector. |
| `400` | `EVENT_CLOSED` | `POST /api/events/[slug]/register` | Disable Register button and show "Registration is not open". |
| `400` | `REGISTRATION_CLOSED` | `POST /api/events/[slug]/register` | Show "Registration deadline has passed" and disable form. |
| `401` | `UNAUTHORIZED` | All authenticated & admin endpoints | Redirect to `/login?callbackUrl=...` or prompt sign-in modal. |
| `403` | `FORBIDDEN` | All role-guarded admin endpoints & `SUPER_ADMIN` role escalation | Show "Insufficient permissions" banner or redirect to home. |
| `403` | `RECRUITMENT_CLOSED` | `POST /api/join` | Show "Applications are currently closed" state on Join page. |
| `404` | `NOT_FOUND` | `GET /events/[slug]`, `GET /projects/[slug]`, `POST /events/[slug]/register`, `PATCH /admin/**` | Render 404 / "Item not found" empty state. |
| `409` | `SLUG_CONFLICT` | `POST/PATCH /api/admin/events*`, `/projects*`, `/announcements*` | Highlight `slug` field ("This URL slug is already taken"). |
| `409` | `ALREADY_REGISTERED` | `POST /api/events/[slug]/register` | Switch button state to "Registered / View Pass". |
| `409` | `EVENT_FULL` | `POST /api/events/[slug]/register` | Show "Event capacity reached" badge and disable Register CTA. |
| `409` | `ALREADY_MEMBER` | `POST /api/join` | Show "You are already an active CoRE member" notice. |
| `409` | `APPLICATION_PENDING` | `POST /api/join` | Show "Application already under review" status card. |
| `409` | `ALREADY_REVIEWED` | `PATCH /api/admin/applications/[id]/review` | Refresh application list ("This application was already reviewed"). |
| `413` | `FILE_TOO_LARGE` | `POST /api/admin/media/upload` | Show "Image exceeds 5 MB limit" error before/after upload. |
| `415` | `UNSUPPORTED_MEDIA_TYPE` | `POST /api/admin/media/upload` | Show "Only valid JPEG, PNG, WEBP, or GIF images are allowed". |
| `500` | `INTERNAL_ERROR` | Any endpoint on unexpected failure | Show retryable error toast ("Something went wrong. Please try again."). |
| `503` | `DB_UNAVAILABLE` | `GET /api/health` | Display maintenance / degraded service banner. |
