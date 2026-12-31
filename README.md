# QuickGPT

QuickGPT is a full-stack AI chat application with text and image generation, account-based credits, saved conversations, light/dark themes, and a community image gallery.

## What the Application Does

- Registers and logs in users with email and password.
- Gives each new account 100 credits.
- Sends chat prompts to Google's Gemini API through the server.
- Generates images with ImageKit AI and uploads the completed image to ImageKit.
- Creates, searches, renames, and deletes conversations.
- Deducts 1 credit for text generation and 2 credits for image generation.
- Restores credits when generation fails after a credit has been deducted.
- Displays published generated images in the Community page.
- Stores JWT authentication tokens in browser local storage.
- Supports responsive desktop/mobile layouts and light/dark themes.

## Technology Stack

### Frontend

- React 19
- Vite 7
- React Router
- Tailwind CSS 4
- Axios
- PrismJS
- React Markdown
- React Hot Toast

### Backend

- Node.js
- Express 5
- MongoDB and Mongoose
- JSON Web Tokens
- bcryptjs
- Google Gemini API
- ImageKit

## Project Structure

```text
QuickGPT/
├── client/                 # React/Vite frontend
│   ├── src/
│   │   ├── components/     # Chat, sidebar, and message UI
│   │   ├── context/        # Authentication and application state
│   │   ├── pages/          # Login, loading, and community pages
│   │   └── assets/         # Images and icons
│   ├── .env.example
│   └── package.json
├── server/                 # Express/MongoDB API
│   ├── configs/            # Database, Gemini, and ImageKit configuration
│   ├── controllers/        # Users, chats, text, and image operations
│   ├── middlewares/        # JWT authentication
│   ├── models/             # MongoDB schemas
│   ├── routes/             # API routes
│   ├── .env.example
│   └── package.json
└── README.md
```

## Requirements

Install the following before running the project:

- Node.js 20.19 or newer
- npm, included with Node.js
- MongoDB running locally, or a MongoDB Atlas connection string
- A Google Gemini API key
- An ImageKit account for image generation
- Internet access for Gemini and ImageKit

The Gemini key is required for text chat. ImageKit credentials are only required for image generation.

## Environment Configuration

Copy the example files before starting:

```powershell
Copy-Item server\.env.example server\.env
Copy-Item client\.env.example client\.env
```

### Server: `server/.env`

| Variable | Required | Description |
|---|---:|---|
| `PORT` | No | API port. Defaults to `3000`. |
| `MONGODB_URI` | Yes | MongoDB connection string. |
| `JWT_SECRET` | Yes | Long random secret used to sign and verify login tokens. |
| `GEMINI_API_KEY` | Yes | Google Gemini API key. |
| `GEMINI_MODEL` | No | Gemini model name. Defaults to `gemini-helium`. |
| `IMAGEKIT_PUBLIC_KEY` | For images | ImageKit public key. |
| `IMAGEKIT_PRIVATE_KEY` | For images | ImageKit private key. |
| `IMAGEKIT_URL_ENDPOINT` | For images | ImageKit URL endpoint. |
| `CLIENT_URL` | No | Frontend origin allowed by CORS. Defaults to `http://localhost:5173`. |

Example local configuration:

```env
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/quickgpt
JWT_SECRET=replace-with-a-long-random-secret
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-helium
IMAGEKIT_PUBLIC_KEY=your-imagekit-public-key
IMAGEKIT_PRIVATE_KEY=your-imagekit-private-key
IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/your-imagekit-id
CLIENT_URL=http://localhost:5173
```

For MongoDB Atlas, replace `MONGODB_URI` with the connection string supplied by Atlas. For a hosted frontend, change `CLIENT_URL` to the deployed frontend origin.

### Frontend: `client/.env`

| Variable | Required | Description |
|---|---:|---|
| `VITE_SERVER_URL` | No | Backend API base URL. Defaults to `http://localhost:3000`. |

```env
VITE_SERVER_URL=http://localhost:3000
```

Do not commit real API keys or secrets. Both `.env` files are excluded by the root `.gitignore`.

## Installation

Open PowerShell in the project root and install both applications:

```powershell
cd D:\capsitech\ww\QuickGPT

cd server
npm install

cd ..\client
npm install

cd ..
```

If MongoDB is installed locally, start it with the method used by your MongoDB installation. A local instance should be reachable at `mongodb://127.0.0.1:27017`.

## Running Locally

The backend and frontend run in separate terminals.

### Terminal 1: Backend

```powershell
cd D:\capsitech\ww\QuickGPT\server
npm run server
```

The server should be available at `http://localhost:3000`. Test it by opening `http://localhost:3000` in a browser; it should display `Server is Live!`.

To run the server without nodemon:

```powershell
npm start
```

### Terminal 2: Frontend

```powershell
cd D:\capsitech\ww\QuickGPT\client
npm run dev
```

Open the URL printed by Vite, normally `http://localhost:5173`.

1. Register a new account.
2. Create or select a chat.
3. Enter a prompt for text response.
4. Use the image button to switch to image generation.
5. Optionally publish generated images to the Community page.

## Available Commands

### Frontend

Run these from `client/`:

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Create a production build in `client/dist`. |
| `npm run preview` | Preview the production build locally. |
| `npm run lint` | Run ESLint. |

### Backend

Run these from `server/`:

| Command | Purpose |
|---|---|
| `npm run server` | Start the API with nodemon for development. |
| `npm start` | Start the API with Node.js. |

## API Overview

All protected routes expect the JWT token in the `Authorization` header.

| Method | Route | Purpose |
|---|---|---|
| `POST` | `/api/user/register` | Register a user. |
| `POST` | `/api/user/login` | Log in and receive a JWT. |
| `GET` | `/api/user/data` | Get the current user and credit balance. |
| `GET` | `/api/user/published-images` | Get published community images. |
| `POST` | `/api/chat/create` | Create a chat. |
| `GET` | `/api/chat/get` | Get the user's chats. |
| `POST` | `/api/chat/rename` | Rename a chat. |
| `POST` | `/api/chat/delete` | Delete a chat. |
| `POST` | `/api/message/text` | Send a text prompt. |
| `POST` | `/api/message/image` | Generate and upload an image. |

## Troubleshooting

### `MONGODB_URI is required`

- Confirm `server/.env` exists.
- Set `MONGODB_URI` to a valid local or Atlas connection string.
- Restart the backend after changing the file.

### Database connection failure

- Verify MongoDB is running.
- Check that the database host and credentials are correct.
- Allow MongoDB Atlas network access from your IP address if applicable.

### `GEMINI_API_KEY is not configured`

- Add a valid key to `server/.env`.
- Restart the backend.
- Confirm your key has access to the Gemini API.

### `gemini-helium` or configured model is unavailable

- Set `GEMINI_MODEL` to a Gemini model available to the API key.
- Restart the backend after changing the model.

### Image generation is unavailable

- Set all three ImageKit variables in `server/.env`.
- Verify the ImageKit endpoint format.
- Confirm the account has available image-generation/API usage.

### Frontend cannot reach the backend

- Confirm the server is running on port `3000`.
- Confirm `VITE_SERVER_URL=http://localhost:3000` in `client/.env`.
- Restart `npm run dev` after changing `client/.env`.
- Confirm `CLIENT_URL` in `server/.env` matches the frontend origin.
