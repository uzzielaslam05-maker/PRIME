import OpenAI from "openai";

export const openai = new OpenAI({
  // Not configured? Boot anyway; AI calls then fail at request time and the
  // routes fall back to their canned responses.
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY || "not-configured",
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
});
