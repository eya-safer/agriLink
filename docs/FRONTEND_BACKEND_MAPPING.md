# Frontend to Backend Mapping

This mapping is based only on the routes and interfaces implemented in the React frontend. It replaces demo data and does not invent features outside the current application.

The frontend uses a shared `FeaturePage` for `/farmer/*` and `/expert/*`. Roles are currently stored as `agrilink_role` in Redux/local storage and must eventually be derived from the authenticated JWT, not from a role chosen by the client.

## Existing frontend surfaces

| Frontend page | Required data | MongoDB collection | API endpoint | Method | Role | Required operation |
|---|---|---|---|---|---|---|
| `/farmer` dashboard | Total crops, active problems, consultations, crop health and trend | Crop, Problem, Consultation | `/api/farmer/dashboard` | GET | Farmer | Read aggregated dashboard data for the authenticated farmer |
| `/farmer/crops` | Crop name, variety, status, health, image, planting date and area | Crop | `/api/farmer/crops` | GET | Farmer | List crops owned by the authenticated farmer |
| `/farmer/crops` | Name, variety, area, planting details and other crop fields | Crop | `/api/farmer/crops` | POST | Farmer | Create a crop owned by the authenticated farmer |
| `/farmer/crops/:id` | One crop and its observations/details | Crop, Problem | `/api/farmer/crops/:cropId` | GET | Farmer | Read one farmer-owned crop and related data |
| `/farmer/crops/:id` edit action | Editable crop name, variety, image, area and agricultural details | Crop | `/api/farmer/crops/:cropId` | PUT | Farmer | Replace the editable fields of an owned crop |
| `/farmer/crops/:id` delete action | Crop identifier | Crop | `/api/farmer/crops/:cropId` | DELETE | Farmer | Delete only an owned crop |
| `/farmer/problems` | Problem title, crop, reported date, priority and status | Problem | `/api/farmer/problems` | GET | Farmer | List problems reported by the authenticated farmer |
| `/farmer/problems` report form | Title, crop, symptoms/description | Problem | `/api/farmer/problems` | POST | Farmer | Create a problem for the authenticated farmer |
| `/farmer/problems/:id` | Problem details and crop context | Problem, Crop, Recommendation | `/api/farmer/problems/:problemId` | GET | Farmer | Read one farmer-owned problem |
| `/farmer/experts` | Expert name, specialty, location, rating and focus | User | `/api/farmer/experts` | GET | Farmer | Search/list active users with the expert role |
| `/farmer/consultations` | Expert, topic, date and consultation status | Consultation | `/api/farmer/consultations` | GET | Farmer | List consultations for the authenticated farmer |
| `/farmer/experts` consultation action | Expert ID and optional problem ID, subject and description | Consultation | `/api/farmer/consultations` | POST | Farmer | Create a consultation request |
| `/farmer/recommendations` | Personalized title, text/tag, steps and status | Recommendation | `/api/farmer/recommendations` | GET | Farmer | List recommendations relevant to the farmer |
| `/farmer/knowledge` | Searchable title, category, source and reading metadata | KnowledgeDocument | `/api/farmer/knowledge` | GET | Farmer | Search documents accessible to farmers |
| `/farmer/ai` and floating AI widget | Conversation messages and AI response context | Conversation, Message, Problem, Crop, Recommendation, KnowledgeDocument via RAG | `/api/farmer/agent/chat` | POST | Farmer | Send a message and persist conversation history |
| `/farmer/ai` conversation history | Conversation title, agent type, messages | Conversation, Message | `/api/farmer/agent/conversations` | GET | Farmer | List the user's farmer-agent conversations |
| `/expert` dashboard | Pending requests, active consultations and problems to analyze | Consultation, Problem, Recommendation | `/api/expert/dashboard` | GET | Expert | Read aggregated dashboard data for the authenticated expert |
| `/expert/requests` | Pending consultation requests and farmer details | Consultation, User | `/api/expert/requests` | GET | Expert | List pending consultations for the expert |
| `/expert/problems` | Problems to analyze, crop context and priority/status | Problem, Crop | `/api/expert/problems` | GET | Expert | List problems available or assigned to the expert |
| `/expert/problems/:id` | Full problem, symptoms, images and crop context | Problem, Crop | `/api/expert/problems/:problemId` | GET | Expert | Read an authorized problem |
| `/expert/problems/:id` | AI analysis or expert draft analysis | Problem, Recommendation | `/api/expert/problems/:problemId` | PATCH | Expert | Update authorized analysis/status data |
| `/expert/consultations` | Farmer, topic, date and status | Consultation, Message | `/api/expert/consultations` | GET | Expert | List consultations for the authenticated expert |
| `/expert/consultations/:id` | Consultation details and messages | Consultation, Message | `/api/expert/consultations/:consultationId` | GET | Expert | Read an authorized consultation |
| Consultation message interface | Written content and optional attachments | Message | `/api/common/messages` or nested consultation endpoint | POST | Farmer or Expert | Add a consultation message; exact final nesting to be confirmed in API contract implementation |
| `/expert/recommendations` | Recommendation title, content, steps, warnings and status | Recommendation | `/api/expert/recommendations` | GET | Expert | List drafts and recommendations created by the expert |
| `/expert/recommendations` | Recommendation content associated with farmer/problem/crop | Recommendation | `/api/expert/recommendations` | POST | Expert | Create an expert recommendation |
| `/expert/ai` and floating AI widget | Technical conversation, problem/crop context and responses | Conversation, Message, Problem, Crop, KnowledgeDocument via RAG | `/api/expert/agent/chat` | POST | Expert | Send a technical request and persist history |
| `/expert/ai` conversation history | Conversation title, agent type and messages | Conversation, Message | `/api/expert/agent/conversations` | GET | Expert | List the user's expert-agent conversations |
| `/expert/knowledge` | Searchable agricultural documents | KnowledgeDocument | `/api/common/knowledge` | GET | Farmer or Expert | Search documents allowed for the authenticated role |
| Navbar notifications | Notification title, content, type and read state | Notification | `/api/common/notifications` | GET | Farmer or Expert | List the user's notifications |
| Mark notifications read | Notification read state | Notification | `/api/common/notifications/:notificationId/read` | PATCH | Farmer or Expert | Mark one notification as read |
| `/farmer/profile`, `/expert/profile` | Profile identity, contact, location and role profile | User | `/api/common/profile` | GET | Farmer or Expert | Read the authenticated user's profile |
| `/farmer/profile`, `/expert/profile` | Editable display name, email and role-specific details | User | `/api/common/profile` | PATCH | Farmer or Expert | Update only the authenticated user's allowed fields |
| Settings page | Profile/account settings | User | `/api/common/profile` | PATCH | Farmer or Expert | Update profile/settings fields |

## Frontend facts that affect backend design

- The UI is not yet connected to authentication; `/api/auth/register`, `/api/auth/login` and `/api/auth/me` are required before role switching can be secure.
- The existing frontend mock role switch is only demo behavior. The backend must not allow a farmer to become an expert or access expert routes by changing Redux/local-storage state.
- The dashboard, crop, problem, consultation and recommendation screens are client renderings of demo collections from `mockData.js`; API endpoints will replace them gradually.
- The AI chat widget appears on every route and must remain associated with an authenticated user's conversation history.
- `/farmer/knowledge` and `/expert/knowledge` use the same knowledge-document concept. Role access is controlled by `roleAccess`.
- Consultation messaging is currently a UI-only placeholder. The proposed shared `Message` collection covers both consultations and AI conversations.
- Search currently filters only the knowledge and problem/crop-style mock interfaces. Backend search can be simple text filtering for the one-week project.

## Existing backend baseline

The project already contains a small Express/Mongoose starting point:

- Health endpoint and crop routes
- A JWT middleware
- A basic crop model using `owner`
- A basic user model using `name`, `passwordHash`, `role`, `avatar` and `specialties`
- MongoDB connection and common error handling

For the proposed architecture, the baseline must evolve rather than be extended ad hoc. In particular:

- Replace `User.name` with `firstName` and `lastName`.
- Replace `Crop.owner` with `farmerId`.
- Replace the temporary `specialties` field with the requested nested `expertProfile`.
- Keep the existing Express application and one MongoDB database.
