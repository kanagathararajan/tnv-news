# Backend Validation Requirements — Strict One-to-Many District Admin Assignment

This document accompanies the frontend implementation of TNV News's strict one-to-many District Admin assignment rules. No backend files or database structures were modified in the frontend phase; the backend team should enforce the following rules server-side before production deployment.

## 1. Relational Schema & Uniqueness Constraint

Replace any unrestricted many-to-many join table with a join table that enforces **at most one District Admin per district**:

```sql
CREATE TABLE district_admin_assignments (
  district_id   TEXT PRIMARY KEY,               -- Strict 1-owner-per-district guarantee
  admin_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  assigned_by   TEXT NOT NULL REFERENCES users(id),
  assigned_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_district_admin_assignments_admin
  ON district_admin_assignments (admin_user_id);
```

Key invariants:
- `PRIMARY KEY (district_id)` (or `UNIQUE (district_id)`) prevents two District Admins from ever managing the same district concurrently, even under race conditions.
- One `admin_user_id` may appear on multiple rows (one District Admin managing multiple districts).
- A district with no row is **unassigned** until assigned by a Super Admin.
- Do **not** add `primary_admin` / `secondary_admin` or priority tier columns.

## 2. Atomic District Assignment & Reassignment API

All assignment endpoints must require an authenticated user with `role = 'super_admin'`.

- **`PUT /api/admin/users/:userId/districts`** — Bulk-set districts for an administrator.
  - Reject with `403 Forbidden` if requester is not `super_admin`.
  - Reject with `400 Bad Request` if `userId` is missing, is a `super_admin` (prevent accidental demotion), or contains invalid district IDs.
  - Run inside a DB transaction: check whether any requested `district_id` already has a row owned by a different `admin_user_id`. If so, return **`409 Conflict`** listing `{ districtId, currentAdminId, currentAdminName }` conflicts.
  - Never delete existing articles, reader reports, contributors, or moderation logs.

- **`POST /api/admin/districts/:districtId/reassign`** — Atomically assign or transfer a district.
  - Request body: `{ "newAdminUserId": "<id>", "reason": "<optional string>" }`.
  - Execute inside a single database transaction:
    1. Lock the `district_admin_assignments` row (`SELECT ... FOR UPDATE`) for `districtId`.
    2. Validate `newAdminUserId` exists and is not `super_admin` (or reject self-transfer with `400`).
    3. `INSERT ... ON CONFLICT (district_id) DO UPDATE SET admin_user_id = EXCLUDED.admin_user_id, assigned_by = EXCLUDED.assigned_by, assigned_at = NOW()`.
    4. Promote `newAdminUserId` to `role = 'district_admin'` and revoke `has_author_permission = false` if needed.
    5. Insert an immutable row into `district_assignment_audit_log (district_id, previous_admin_id, new_admin_id, changed_by, reason, changed_at)`.
  - Return `200 OK` with updated ownership; all articles, reports, contributors, and moderation history remain untouched and automatically appear under the new administrator's scoped queries.

- **`DELETE /api/admin/districts/:districtId/assignment`** — Unassign a district (leaving it unassigned).
  - Requires `super_admin`. Record the change in `district_assignment_audit_log`.
  - Do not delete district data or the former admin's user account.

## 3. Moderation & Report Access Control (RBAC)

- **Article moderation** (`POST /api/articles/:id/approve`, `POST /api/articles/:id/reject`):
  - Query `district_admin_assignments` for `article.district_id`.
  - Allow only if:
    - `user.role === 'super_admin'` (platform-wide oversight), OR
    - `user.role === 'district_admin'` AND `assignment.admin_user_id === user.id`.
  - Always reject self-approval (`article.author_id === user.id`) and reject moderation of private author drafts (`status === 'draft'`).
- **Reader report actions** (`PATCH /api/reports/:id`):
  - Apply the same single-owner check against the reported article's `district_id`, plus Super Admin oversight.
  - Unrelated District Admins must receive `403 Forbidden`.
- **Dashboard & queue scoping**:
  - Scope District Admin list endpoints (`GET /api/admin/articles`, `GET /api/admin/reports`, `GET /api/admin/contributors`) using an inner join on `district_admin_assignments WHERE admin_user_id = :currentUserId` so unassigned districts and other admins' districts are never leaked.

## 4. Event & Notification Routing

When an Author submits an article (or publishes a draft) or a Reader submits a report:
1. Look up the single assigned administrator for `district_id`.
2. **If assigned:** send the notification strictly to that single `admin_user_id` (never broadcast to other District Admins).
3. **If unassigned:** do **not** route to an unrelated District Admin; instead create a `pending_assignment` alert notification for all `super_admin` users so they can review or assign an administrator immediately.
4. Keep escalation (`status = 'escalated'`) routing to `super_admin` users.

## 5. Legacy Data Migration

Before applying `PRIMARY KEY (district_id)`:
1. Detect any districts currently assigned to multiple District Admins.
2. Reconcile deterministically (keep earliest `assigned_at` or manually reviewed owner) and log all removed duplicate links to `district_assignment_audit_log`.
3. Never delete user accounts, articles, or reader reports during migration.
