// Entry point for running the API as a Vercel serverless function.
// The Express app is itself a (req, res) handler, so it is exported as-is.
// (index.ts is the long-running server entry and is not used on Vercel.)
import app from "./app";

export default app;
