# StayEase

StayEase is an apartment rental app built with the MERN stack. Landlords can list their properties and manage incoming requests, while tenants can browse listings and send rental requests for places they like.

It also includes AI-powered description generation—landlords can type in a few keywords (like `"2bhk, near bus stand, furnished"`) and get a ready-to-use listing description instead of writing one from scratch.

## Live Demo
- **Frontend:** [https://stay-ease-neon.vercel.app](https://stay-ease-neon.vercel.app)
- **Backend API:** [https://stayease-api-iqg8.onrender.com](https://stayease-api-iqg8.onrender.com)

*Note: The backend is hosted on Render's free tier, so the first request after inactivity may take around 50 seconds to wake up.*

## Tech Stack
- **Frontend:** React (Vite), React Router, Context API (Vercel)
- **Backend:** Node.js, Express, MongoDB Atlas with Mongoose (Render)
- **Auth & Security:** JWT, bcrypt, Helmet, CORS, rate limiting, and input sanitization
- **AI:** AI description generation with a simple template fallback so the form keeps working even if the API call fails

## Features
- Sign up and log in as a tenant or a landlord (hashed passwords, JWT sessions)
- Browse all listings publicly and filter by location or price
- Landlords can add or edit their own properties and view incoming requests for them
- Tenants can send rental requests from listing cards or detail pages
- Generate listing descriptions from keywords (landlords only)
- Protected routes so tenants cannot access landlord pages directly

## Running Locally

Clone the repo and install dependencies:

    git clone [https://github.com/sanjayjkumar69/StayEase.git](https://github.com/sanjayjkumar69/StayEase.git)
    cd StayEase
    cd server && npm install
    cd ../client && npm install

Create a `.env` file in `server/` with:

    PORT=5000
    MONGO_URI=your_mongodb_connection_string
    JWT_SECRET=your_jwt_secret
    GEMINI_API_KEY=your_api_key
    CLIENT_URL=http://localhost:5173

Start both servers:

    # in server/
    npm run dev

    # in client/
    npm run dev

The frontend runs on `http://localhost:5173`. For production, set `VITE_API_URL` in the frontend environment to your deployed backend URL.

## AI Notes

### Recommendation Engine Idea
To recommend properties to tenants, I'd start with a simple hybrid approach:
- Track basic interactions like viewed listings, past requests, and searched locations or budgets.
- Use content-based filtering (comparing location, price, and amenities) to match similar properties.
- Add collaborative filtering later (or a lightweight TensorFlow.js model) to suggest listings liked by similar tenants.
- For new users without history, fall back to popular or recently added listings in their chosen area and budget.

### Conceptual Architecture
- Route all AI requests through the Express backend (`/api/ai/...`) so API keys stay safely on the server.
- Use timeouts, frontend loading states, and caching (like Redis) for repeated prompts to handle latency.
- Rate-limit AI endpoints and keep fallback templates so costs and failures stay predictable.
- Run recommendation model training in a separate scheduled job instead of blocking the main server, storing results in MongoDB or Redis for fast reads.
