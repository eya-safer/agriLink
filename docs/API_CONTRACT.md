# AgriLink API Contract

This document defines the planned REST API. It is a contract, not an instruction to implement every endpoint in Phase 2.

## Conventions

- Base URL: `/api`
- JSON request and response bodies
- JWT: `Authorization: Bearer <token>`
- Successful list response: `{ "data": [...], "pagination": {...} }` only if pagination is needed
- Single-resource response: `{ "data": <resource> }`
- Create response status: `201`
- Common errors: `400`, `401`, `403`, `404`, `409`, `422`, `500`
- Error body: `{ "error": { "code": "ERROR_CODE", "message": "..." } }`
- Object IDs supplied by the client are validated and must refer to authorized records.
- Dashboard and module endpoints derive farmer/expert identity from the authenticated user, never from a frontend role field.

## Authentication

### Register

- `POST /api/auth/register`
- Role: public
- Body: `{ firstName, lastName, email, password, role, phone?, location?, farmerProfile?, expertProfile? }`
- Success: `201` `{ data: { user, token } }`
- Errors: `400` invalid input, `409` email already exists

### Login

- `POST /api/auth/login`
- Role: public
- Body: `{ email, password }`
- Success: `200` `{ data: { user, token } }`
- Errors: `400`, `401`

### Current user

- `GET /api/auth/me`
- Role: authenticated
- Permissions: valid JWT
- Success: `200` `{ data: { user } }`
- Errors: `401`

## Farmer module

The crop, problem-report, expert-directory and consultation-request endpoints below are implemented. The other Farmer endpoints remain planned.

| Method | Endpoint | Parameters/body | Success | Errors/permissions |
|---|---|---|---|---|
| GET | `/api/farmer/dashboard` | none | Live counts from the farmer's records | `401`, `403` farmer |
| GET | `/api/farmer/crops` | optional `search`, `healthStatus` | Crop list | `400`, `401`, `403` farmer |
| POST | `/api/farmer/crops` | `{ name, variety?, image?, area?, areaUnit?, plantingDate?, harvestDate?, soilType?, irrigationType?, healthStatus?, notes? }` | `201` crop | `400`, `401`, `403` |
| GET | `/api/farmer/crops/:cropId` | `cropId` | One owned crop | `401`, `403`, `404` |
| PUT | `/api/farmer/crops/:cropId` | Editable crop fields | Updated owned crop | `400`, `401`, `403`, `404` |
| DELETE | `/api/farmer/crops/:cropId` | `cropId` | Deleted crop confirmation | `401`, `403`, `404`, `409 CROP_IN_USE` |
| GET | `/api/farmer/problems` | optional `status`, `cropId`, `search` | Problem list | `401`, `403` |
| POST | `/api/farmer/problems` | `{ title, cropId?, description, category?, symptoms?, images?, severity? }` | `201` problem | `400`, `401`, `403`, `404` |
| GET | `/api/farmer/problems/:problemId` | `problemId` | Owned problem | `401`, `403`, `404` |
| GET | `/api/farmer/experts` | optional `search`, `specialty` | Active expert accounts from `User` | `401`, `403` |
| GET | `/api/farmer/consultations` | optional `status` | Farmer consultation list | `400`, `401`, `403` |
| POST | `/api/farmer/consultations` | `{ expertId, problemId?, subject, description? }` | `201` consultation | `400`, `401`, `403`, `404` |
| GET | `/api/farmer/recommendations` | none | Published expert recommendations addressed to the authenticated farmer | `401`, `403` farmer |
| GET | `/api/farmer/knowledge` | `q?`, `category?`, `crop?`, `limit?` | Accessible documents | `401`, `403` |

### Immediate implementation sequence

The next planned Farmer endpoints are consultations, experts, recommendations, knowledge and dashboard data. AI chat remains out of scope.

A crop linked to a problem or recommendation cannot be deleted; the API responds with `409 CROP_IN_USE` to preserve those records.

## Expert module

| Method | Endpoint | Parameters/body | Success | Errors/permissions |
|---|---|---|---|---|
| GET | `/api/expert/dashboard` | none | Live counts from the expert's records | `401`, `403` expert |
| GET | `/api/expert/requests` | optional `status` | Pending/active requests | `401`, `403` |
| GET | `/api/expert/requests/:consultationId` | `consultationId` | One authorized request | `401`, `403`, `404` |
| PATCH | `/api/expert/requests/:consultationId` | `{ status: "accepted" \| "rejected" }` | Updated consultation | `400`, `401`, `403`, `404` |
| GET | `/api/expert/problems` | optional `status`, `severity`, `search` | Assigned/available problems | `401`, `403` |
| GET | `/api/expert/problems/:problemId` | `problemId` | Authorized problem + crop context | `401`, `403`, `404` |
| PATCH | `/api/expert/problems/:problemId` | Allowed `{ status?, aiAnalysis?, assignedExpertId? }` | Updated problem | `400`, `401`, `403`, `404` |
| GET | `/api/expert/consultations` | optional `status` | Consultations assigned to the authenticated expert, including farmer and related problem details | `400`, `401`, `403` expert |
| GET | `/api/expert/consultations/:consultationId` | `consultationId` | Authorized consultation | `401`, `403`, `404` |
| POST | `/api/expert/consultations/:consultationId/messages` | `{ content, attachments? }` | `201` consultation message | `400`, `401`, `403`, `404` |
| PATCH | `/api/expert/consultations/:consultationId/complete` | none | Completed consultation | `400`, `401`, `403`, `404` |
| GET | `/api/expert/recommendations` | optional `status` | Recommendations authored by the authenticated expert | `400`, `401`, `403` expert |
| POST | `/api/expert/recommendations` | `{ farmerId, cropId?, problemId?, title, content, steps?, warnings?, status? }` | `201` recommendation; default status is `published` | `400`, `401`, `403`, `404` |
| PUT | `/api/expert/recommendations/:recommendationId` | Editable content, steps, warnings, status, crop, or problem fields | Updated recommendation authored by this expert | `400`, `401`, `403`, `404` |
| GET | `/api/expert/profile` | none | Expert profile | `401`, `403` |
| PUT | `/api/expert/profile` | Allowed expert-profile fields | Updated profile | `400`, `401`, `403` |

## Common endpoints

| Method | Endpoint | Parameters/body | Success | Errors/permissions |
|---|---|---|---|---|
| GET | `/api/common/profile` | none | Current user profile | `401` |
| PUT | `/api/common/profile` | Allowed common fields and relevant role profile | Updated profile | `400`, `401`, `409` |
| GET | `/api/common/notifications` | optional `unreadOnly`, `limit` | User notifications | `401` |
| PATCH | `/api/common/notifications/:notificationId/read` | none | Notification marked read | `401`, `403`, `404` |
| DELETE | `/api/common/notifications/:notificationId` | none | Notification deleted | `401`, `403`, `404` |
| GET | `/api/common/knowledge` | `q?`, `category?`, `crop?`, `limit?` | Role-allowed documents | `401` |

## Consultation messages

The contract for messages can use a nested resource when implemented:

- `GET /api/common/consultations/:consultationId/messages`
- `POST /api/common/consultations/:consultationId/messages`

Alternative shared nested route:

- `GET /api/farmer/consultations/:consultationId/messages`
- `GET /api/expert/consultations/:consultationId/messages`

The final implementation should choose one route style and document it. Authorization must verify the authenticated user belongs to the consultation.

## Standard error codes

- `VALIDATION_ERROR`
- `UNAUTHORIZED`
- `FORBIDDEN`
- `NOT_FOUND`
- `EMAIL_ALREADY_EXISTS`
- `INVALID_CREDENTIALS`
- `INVALID_AI_CONTEXT`
- `INTERNAL_ERROR`
