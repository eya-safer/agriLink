# AgriLink AI Architecture

The system uses two independent agents but one shared Express application and one shared RAG retrieval interface.

## Farmer Agent

Owner: teammate

Responsibilities:

- Explain questions in accessible language
- Search the shared agricultural knowledge base
- Access only crops, problems, recommendations and consultations belonging to the authenticated farmer
- Create a problem report only when the farmer explicitly requests it
- Help a farmer find experts or request consultations
- Provide practical, cautious agricultural guidance

The agent must not:

- Access another user's crops or consultations
- Change an expert account or assign experts
- Perform unrestricted MongoDB operations
- Create or modify records without a validated tool and explicit intent

## Expert Agent

Owner: developer responsible for expert backend

Responsibilities:

- Analyze agricultural problems
- Read problem details and crop context when authorized
- Search technical agricultural knowledge
- Compare possible causes
- Suggest diagnostic steps
- Draft professional recommendations
- Use consultation context when the user is a participant

The agent must not:

- Access unassigned or unauthorized problems
- Modify database records outside explicitly implemented tools
- Present RAG material as fact without source metadata
- Generate unrestricted expert recommendations without the expert's review

## Shared RAG interface

Suggested interface:

```js
searchAgriculturalKnowledge({
  query,
  role,
  crop,
  category,
  limit
});
```

The interface should return an array of source objects:

```json
{
  "title": "Document title",
  "source": "Source name",
  "url": "Optional URL",
  "snippet": "Retrieved text",
  "documentId": "KnowledgeDocument ObjectId"
}
```

Rules:

- The caller supplies the user role, never an arbitrary role string for unauthorized access.
- Results are filtered against `KnowledgeDocument.roleAccess`.
- The expert and farmer agents depend on this interface, not on teammate-specific RAG internals.
- If RAG is not implemented, provide a clearly marked placeholder that returns no results and does not simulate retrieved documents.
- Embeddings and chunks are not stored in `KnowledgeDocument`.

## Agent tools

Tools must be a short, explicit allowlist.

Farmer tools proposed:

- `getMyCrops`
- `getMyProblems`
- `getProblemById`
- `createProblemReport`
- `searchExperts`
- `requestConsultation`
- `getMyRecommendations`
- `searchKnowledge`

Expert tools proposed:

- `getAssignedProblems`
- `getProblemContext`
- `getCropContext`
- `getConsultationContext`
- `searchTechnicalKnowledge`
- `draftRecommendation`

Every tool must receive the authenticated user context and re-check farmer/expert ownership or consultation participation. Tools must not accept a raw MongoDB filter or arbitrary database operation.

## Conversation persistence

- `Conversation.userId` identifies the owner.
- `Conversation.agentType` is `farmer` or `expert`.
- `Message.conversationId` stores the ordered messages.
- `Message.senderRole` is `farmer`, `expert` or `ai`.
- The agent endpoint creates or reuses a conversation.
- Conversation `GET` endpoints filter by the authenticated user and agent type.
- A farmer conversation and expert conversation remain separate even if the same person switches roles.

## RAG and the knowledge collection

`KnowledgeDocument` holds metadata only. The teammate responsible for RAG owns document processing, extraction, embeddings and vector retrieval. Farmer and expert modules call the shared retrieval interface instead of importing RAG implementation details.

Both agents can retrieve the same collection, but role access and the result prompt differ:

- The farmer prompt explains practical next steps.
- The expert prompt uses technical diagnostics and evidence comparison.
- Both prompts include source labels and encourage uncertainty/confidence disclosure.
