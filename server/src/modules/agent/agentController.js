import {
  chatWithAgent,
  deleteAgentConversation,
  getAgentConversation,
  listAgentConversations
} from "./agentService.js";

export async function chat(req, res, next) {
  try {
    const data = await chatWithAgent(req.user, req.body);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function listConversations(req, res, next) {
  try {
    const data = await listAgentConversations(req.user);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function getConversation(req, res, next) {
  try {
    const data = await getAgentConversation(req.user, req.params.conversationId);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}

export async function deleteConversation(req, res, next) {
  try {
    const data = await deleteAgentConversation(req.user, req.params.conversationId);
    return res.json({ data });
  } catch (error) {
    return next(error);
  }
}
