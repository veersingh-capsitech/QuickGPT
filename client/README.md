# QuickGPT

## Local setup

1. Copy `server/.env.example` to `server/.env` and set `MONGODB_URI`, a long random `JWT_SECRET`, and your `GEMINI_API_KEY`. `GEMINI_MODEL` defaults to `gemini-helium`. Image generation also needs the three ImageKit values.
2. Copy `client/.env.example` to `client/.env`.
3. Install dependencies in both `server` and `client` with `npm install`.
4. Start the server with `npm run server` from `server`, then start the client with `npm run dev` from `client`.

New accounts receive 100 credits. Text generation costs 1 credit and image generation costs 2. Add real API credentials only to local `.env` files; do not commit them.
