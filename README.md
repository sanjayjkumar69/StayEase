# StayEase

An apartment rental app I built with the MERN stack. Landlords post their flats and deal with incoming requests, tenants browse around and send requests to the ones they like.

I also wired in the Gemini API so a landlord can type a few keywords ("2bhk, near bus stand, furnished") and get a listing description instead of staring at an empty text box.

## Built with
- Frontend: React (Vite), React Router, Context API
- Backend: Node, Express, MongoDB with Mongoose
- Auth/security: JWT, bcrypt, Helmet, CORS, rate limiting, input sanitization
- AI: Google Gemini (`@google/generative-ai`). If the API call fails, it falls back to a simple template so the form still works.

## What you can do
- Sign up and log in as either a tenant or a landlord (passwords are hashed, sessions use JWT)
- Browse all listings without an account, and filter by location or price
- As a landlord: add and edit your own properties, and see the requests that came in for them
- As a tenant: send a rental request from the listing card or the detail page
- Generate a listing description from keywords (landlords only)

Landlord pages are protected, so tenants can't get to them even if they type the URL.

## Running it locally

Clone the repo:
```bash
git clone https://github.com/sanjayjkumar69/StayEase.git
cd StayEase 
```
Install dependencies for the backend and the frontend:

```bash
cd server
npm install

cd ../client
npm install
```
Create a .env file in the server/ folder with your MongoDB connection string, a JWT secret, and your Gemini API key:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
GEMINI_API_KEY=your_gemini_api_key
```
Then start both:

```bash
# in server/
npm run dev

# in client/
npm run dev
```
The frontend usually comes up on http://localhost:5173.

## Notes
You need your own Gemini API key. The free tier is enough for testing.

The fallback description templates are pretty basic—they're just there so nothing breaks if Gemini is down or you hit the limit.

## Part 3: AI Integration Notes
### 1. Recommendation Engine Idea
If I were to add property recommendations for tenants, I'd start with a simple hybrid approach:

- Log basic interactions like viewed listings, saved flats, past requests, and searched locations/budgets.

- Match properties to a user's preferences using content-based filtering (comparing location, price range, and amenities with cosine similarity).

- Add collaborative filtering over time (or a lightweight TensorFlow.js model) to suggest listings that similar tenants interacted with.

- For new users with no history, just show popular or recently added properties in their searched area and budget.

### 2. Conceptual Architecture
- Keep AI calls behind the Express backend (/api/ai/...) so API keys stay in .env and never touch the client.

- Add timeouts, loading states on the frontend, and caching (like Redis) for repeated prompts to handle API latency.

- Rate-limit the AI endpoints and keep fallback responses so costs and failures stay under control.

- For a real recommendation model, run training on a separate scheduled job/worker instead of blocking the Node.js server, and save the precomputed results in MongoDB or Redis for quick reads.
