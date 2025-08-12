# AirlineApp: WhatsApp -> Amadeus Flight Search Automation

End-to-end workflow where customers message a WhatsApp Business number with flight details, and the system auto-replies with the 5 best flight options (sorted by price). Customers can then choose a flight by replying "flight 1" / "I choose flight no.1".

## Architecture
- Backend (`backend/`): Node.js + TypeScript (Express)
  - WhatsApp Business Cloud API webhook (receive/verify)
  - Message parsing (origin, destination, date ± flex days, passengers)
  - Amadeus API integration (locations lookup + flight offers search)
  - Send replies over WhatsApp Graph API
  - In-memory user context to track the last 5 options for selection
- Expo App (`app/`): React Native + TypeScript
  - Minimal helper UI with setup checklist and environment display

## Prerequisites
- Node.js 18+
- Yarn or npm
- WhatsApp Business Cloud API setup:
  - Phone Number ID
  - Permanent Access Token
  - Verify Token (your custom string)
- Amadeus Self-Service API (test or prod):
  - AMADEUS_CLIENT_ID
  - AMADEUS_CLIENT_SECRET
- A public URL for webhooks (e.g., `ngrok` or Cloudflare Tunnel)

## Configuration
Create `backend/.env` (see `backend/.env.example`):

```
PORT=8080
WHATSAPP_VERIFY_TOKEN=your-verify-token
WHATSAPP_TOKEN=your-cloud-api-token
WHATSAPP_PHONE_NUMBER_ID=1234567890

AMADEUS_CLIENT_ID=your-amadeus-client-id
AMADEUS_CLIENT_SECRET=your-amadeus-client-secret
AMADEUS_ENV=test
```

Notes:
- `AMADEUS_ENV`: `test` or `production`

## Run Backend
```
cd backend
npm install
npm run dev
```
Expose the server with a tunnel (example using ngrok):
```
ngrok http 8080
```
Copy the HTTPS URL from ngrok, e.g., `https://abc123.ngrok.io`.

### Configure WhatsApp Webhook
In Meta Developer portal for your app:
- Set Callback URL: `https://<your-tunnel>/webhook`
- Verify Token: the same `WHATSAPP_VERIFY_TOKEN`
- Subscribe to `messages` field under `whatsapp_business_account`

### Test
Send a WhatsApp message to your Business number, e.g.:
- "Delhi to Dubai on 20 Sep for 2 passengers"
- "NYC to LON on 2025-01-10 ±2 days for 1"

The bot will reply with the best 5 flight options.
Then reply: "flight 1" or "I choose flight no.1" to pick one. You'll receive a confirmation summary.

## Run Expo App (optional helper UI)
```
cd app
npm install
npm run start
```
Use Expo Go or an emulator to open the app. It shows setup status and references to your backend.

## Notes & Limits
- This demo uses an in-memory store for user session context; restart clears state. Swap with Redis or a database for persistence.
- The bot resolves IATA codes via Amadeus Locations API; ambiguous city names are resolved to the top result.
- Flexible date search (±N days) runs multiple day queries and merges offers, then sorts by price.
- Booking flow is not implemented; selection sends a confirmation summary only.

## Scripts
- Backend: `npm run dev` (watch), `npm run build`, `npm start`
- App: `npm run start` (Expo)

## License
MIT
