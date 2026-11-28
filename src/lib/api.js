/**
 * Base URL of the C# API (backend/PortfolioApi).
 * Types for its requests/responses are generated from its OpenAPI spec: npm run api:types
 */
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5080").replace(/\/$/, "");
