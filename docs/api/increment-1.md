# API: Increment 1 (authentication and categories)

Base URL in development: `http://localhost:5000`. All bodies are JSON. Protected routes need the header `Authorization: Bearer <token>`.

Error format, used everywhere:
```json
{ "message": "Please correct the highlighted fields.", "errors": { "email": "Enter a valid email address." } }
```

## Authentication: `/api/auth` (visitors, at most 20 requests per 15 min)

| Method and path | Body / query | Success | Errors |
|---|---|---|---|
| `POST /api/auth/register` | `name, email, phone, password, area, role` (`user`, `provider` or `shop_owner`) | `201 { message, user }`, verification email sent | `400` field errors (including `role: admin`), `409` email/phone taken |
| `GET /api/auth/verify-email?token=…` | token from the email link | `200 { message, user }` | `400` invalid, expired or already used |
| `POST /api/auth/resend-verification` | `email` | `200` (same reply for any email) | `400` |
| `POST /api/auth/login` | `identifier` (email or phone), `password` | `200 { token, role, user }` | `401` wrong details, `403` account not active, `423` locked for 15 min after 5 failures |
| `POST /api/auth/forgot` | `email` | `200` (same reply for any email) | `400` |
| `POST /api/auth/reset` | `token, password` | `200`, every old session ends | `400` invalid or expired link |

## Users: `/api/users` (any logged-in member)

| Method and path | Success |
|---|---|
| `GET /api/users/me` | `200 { user }` (never includes the password hash or tokens) |

## Categories

| Method and path | Who | Body / query | Success |
|---|---|---|---|
| `GET /api/categories` | Anyone | optional `?type=service` or `?type=shop` | `200 { categories }`, active only |
| `GET /api/admin/categories` | Admin | optional `?type=` | `200 { categories }`, including inactive |
| `POST /api/admin/categories` | Admin | `name, type`, optional `nameUrdu, keywords[], relatedIds[]` | `201 { category }`, logged in `adminLogs` |
| `PATCH /api/admin/categories/:id` | Admin | any of `name, nameUrdu, type, keywords, relatedIds, isActive`, optional `reason` | `200 { category }`, logged in `adminLogs` |

Non-admins get `403`, and requests without a valid token get `401`. Categories are never deleted, only deactivated (`isActive: false`). Merging is described in [README.md](README.md) (Increment 6, D-68).
