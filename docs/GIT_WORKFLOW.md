# AgriLink Git Workflow

## Branches

- `main`: stable, demoable code only
- `develop`: integrated, reviewed features
- `feature/database-auth`: shared database, authentication and middleware
- `feature/expert-backend`: expert APIs and Expert Agent
- `feature/farmer-backend-ai`: farmer APIs, Farmer Agent and RAG

Additional short-lived branches are acceptable, for example:

- `feature/crop-api`
- `feature/problem-api`
- `feature/expert-profile`
- `fix/crop-validation`

Do not create separate backend repositories or permanent module branches.

## Workflow

1. Start from the latest `develop`.
2. Create a focused feature branch.
3. Commit readable, small changes.
4. Push the feature branch to GitHub.
5. Open a pull request into `develop`.
6. Review and test the feature.
7. Merge after approval.
8. Merge `develop` into `main` only when the integrated application is stable.

Before starting work:

```text
git switch develop
git pull origin develop
git switch -c feature/your-feature
```

Before pushing:

```text
git fetch origin
git switch develop
git pull origin develop
git switch feature/your-feature
git merge develop
git push origin feature/your-feature
```

Resolve merge conflicts locally and rerun the relevant test/build before merging.

## Shared-files agreement

Both developers must coordinate changes to these files:

- `server/src/models/*.js`
- `server/src/config/database.js`
- `server/src/middleware/*`
- `server/src/routes/index.js`
- `server/src/server.js`
- `server/src/utils/*`
- `docs/API_CONTRACT.md`
- root `package.json`
- environment templates

These files should be established on `develop` before independent module development.

Prefer changes by a dedicated owner:

- Developer 1: database/auth, expert modules, expert AI
- Developer 2: farmer modules, farmer AI, RAG

Model and shared utility changes require a pull request and immediate team notification.

## Independent areas

Developer 1 may normally work in:

- `server/src/modules/expert/*`
- `server/src/modules/auth/*`
- `server/src/ai/expert/*`

Developer 2 may normally work in:

- `server/src/modules/farmer/*`
- `server/src/ai/farmer/*`
- `server/src/ai/shared/ragInterface.js` only according to a stable interface

Avoid modifying one another's agent prompts, tools and controllers.

## Conflict avoidance

- Do not edit the same route file at the same time.
- Use separate route/controller/service files per module.
- Mount shared routes once in `server/src/routes/index.js`.
- Define API names and JSON response shapes before implementation.
- Do not invent fields outside the shared schema.
- Do not commit `.env`, API keys, uploads or generated files.
- Keep frontend changes out of backend feature branches.

## Integration order

1. Shared database models and database connection
2. Auth models, JWT and role middleware
3. API response/error conventions
4. Crop and problem APIs required by both modules
5. Expert module
6. Farmer module
7. RAG interface
8. Farmer and expert agents

After each integration step, both developers must run:

- `npm install`
- `npm run build -w client` or the root build command
- available server tests
- `npm run dev`

The frontend should remain functional while backend features are being integrated. Use mock data only until an endpoint is validated.
