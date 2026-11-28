# AgriLink

AgriLink is a MERN-ready agricultural support platform. The current interface uses local demo data; the Express API and Mongoose models provide a clear starting point for replacing it with live data.

## Run locally

Requirements: Node.js 20+ and npm. The API requires a reachable MongoDB Atlas cluster.

```powershell
npm install
npm run dev
```

The client runs at `http://localhost:5173` and the API at `http://localhost:5000`.

### Configure MongoDB Atlas

1. Create a cluster in MongoDB Atlas.
2. Under **Database Access**, create a database user and save its password.
3. Under **Network Access**, allow the IP address of the computer running the API.
4. In the cluster's **Connect** dialog, select **Drivers** and copy the connection string.
5. Put it in `server/.env` as `MONGODB_URI`, replacing the username, password, and cluster host:

   ```dotenv
   MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER_URL/agrilink?retryWrites=true&w=majority
   ```

   URL-encode special characters in the username or password. Keep the real URI in `server/.env` only; `.env` files are ignored by Git. Use `server/.env.example` as a template, not as a place for real credentials.
6. Set a private `JWT_SECRET` in `server/.env`, then start the backend from the repository root:

   ```powershell
   npm run dev:server
   ```

The backend logs `Connected to MongoDB Atlas` when the connection succeeds. It exits with an actionable error if it cannot connect, and does not print the connection URI or password. Once it starts, check `http://localhost:5000/api/health`.

To create the nine empty collections from the Mongoose models (and ensure their indexes) without inserting sample documents, run this once from the repository root:

```powershell
npm run db:create-collections -w server
```

The command skips collections that already exist. The collections will then appear in Atlas under **Browse Collections** for the `agrilink` database.

## Structure

```text
client/
  src/
    components/       shared layout, cards, and AI chat
    constants/        centralized image URLs
    data/             mock farmer, expert, and crop records
    layouts/          shared application shell
    pages/            farmer, expert, and shared views
    redux/            mock role state and store
    services/         Axios API client
server/
  src/
    config/           MongoDB connection
    controllers/      request handling
    middleware/       JWT authorization and API errors
    models/           Mongoose schemas
    routes/           Express API routes
```

The farmer and expert workspaces share their layout and reusable pages. The AI widget is mounted outside the route tree so its conversation remains open while navigating. Replace the mock records in `client/src/data/mockData.js` with service calls as API resources are added.

The API currently includes a health check and JWT-protected crop list/create routes. Authentication is intentionally mocked in the frontend until login and token-issuing endpoints are implemented.

## Run the AI integration

The React application calls Express, and Express forwards authenticated AI requests to the FastAPI RAG service.

1. Create `ai/.env` from `ai/.env.example` and set `GEMINI_API_KEY`.
2. Install the Python dependencies:

   ```powershell
   python -m venv ai\.venv
   ai\.venv\Scripts\Activate.ps1
   pip install -r ai\requirements.txt
   ```

3. Start the existing FastAPI service:

   ```powershell
   cd ai
   uvicorn api.main:app --host 127.0.0.1 --port 8000
   ```

4. Start MongoDB-backed Express and React:

   ```powershell
   npm install
   npm run dev
   ```

The AI endpoints are protected by JWT and derive the user role from MongoDB:

- `POST /api/farmer/agent/chat`
- `GET /api/farmer/agent/conversations`
- `GET /api/farmer/agent/conversations/:conversationId`
- `DELETE /api/farmer/agent/conversations/:conversationId`
- `POST /api/expert/agent/chat`
- `GET /api/expert/agent/conversations`
- `GET /api/expert/agent/conversations/:conversationId`
- `DELETE /api/expert/agent/conversations/:conversationId`
