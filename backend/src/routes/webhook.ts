import { Router } from 'express';
import { sendWhatsappText } from '../services/whatsapp.js';
import { parseUserQuery } from '../utils/parser.js';
import { AmadeusClient } from '../services/amadeus.js';
import { sessionStore } from '../store/sessionStore.js';

export const router = Router();

router.get('/', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === process.env.WHATSAPP_VERIFY_TOKEN) {
    console.log('✅ WhatsApp webhook verification successful');
    return res.status(200).send(challenge);
  }
  console.log('❌ WhatsApp webhook verification failed');
  return res.sendStatus(403);
});

router.post('/', async (req, res) => {
  try {
    console.log('📨 Incoming webhook body:', JSON.stringify(req.body, null, 2));
    const body = req.body;
    const entries = body?.entry ?? [];

    for (const entry of entries) {
      const changes = entry?.changes ?? [];
      for (const change of changes) {
        const value = change?.value;
        const messages = value?.messages ?? [];
        for (const msg of messages) {
          await handleIncomingMessage(value, msg);
        }
      }
    }

    return res.sendStatus(200);
  } catch (err: any) {
    console.error('❌ Webhook error', err?.response?.status, err?.response?.data || err?.message || err);
    return res.sendStatus(200); // always 200 to avoid retries storms
  }
});

async function handleIncomingMessage(value: any, message: any) {
  const fromWaId: string = message.from; // phone in international format
  const text: string | undefined = message?.text?.body;

  console.log(`📱 Message from ${fromWaId}: "${text}"`);

  if (!text) {
    await sendWhatsappText(fromWaId, 'Please send text with origin, destination, date, and passenger count.');
    return;
  }

  // Selection flow: "flight 1" / "I choose flight no.1"
  const selectMatch = text.match(/(?:^|\b)(?:i\s*choose\s*flight\s*no\.?|flight)\s*(\d{1,2})/i);
  if (selectMatch) {
    console.log('✈️ User selecting flight:', selectMatch[1]);
    const index = Number(selectMatch[1]) - 1;
    const offers = sessionStore.getOffers(fromWaId);
    if (!offers || offers.length === 0) {
      await sendWhatsappText(fromWaId, 'No active search found. Please send a new search query like "NYC to LON on 2025-01-10 for 1".');
      return;
    }
    if (index < 0 || index >= offers.length) {
      await sendWhatsappText(fromWaId, `Please choose between 1 and ${offers.length}.`);
      return;
    }
    const chosen = offers[index];
    const summary = formatOfferSummary(chosen, index + 1);
    await sendWhatsappText(fromWaId, `Great choice!\n${summary}\n\nNext steps: This is a demo. Implement booking/payment flow here.`);
    return;
  }

  // Parse flight search intent
  console.log('🔍 Parsing flight search query...');
  const parsed = parseUserQuery(text);
  if (!parsed || !parsed.origin || !parsed.destination || !parsed.departureDate) {
    await sendWhatsappText(
      fromWaId,
      '❌ I need more details. Please provide:\n\n✈️ Origin city/airport\n🎯 Destination city/airport\n📅 Travel date\n👥 Number of passengers\n\nExample: "Delhi to Dubai on 2025-09-20 for 2"'
    );
    return;
  }

  console.log('✅ Query parsed successfully:', parsed);
  const amadeus = new AmadeusClient();

  try {
    // Resolve locations to IATA codes
    console.log('📍 Resolving airport codes...');
    const [originIata, destIata] = await Promise.all([
      amadeus.resolveLocationToIata(parsed.origin),
      amadeus.resolveLocationToIata(parsed.destination)
    ]);

    if (!originIata || !destIata) {
      await sendWhatsappText(
        fromWaId, 
        `❌ Could not find airport codes for:\n${!originIata ? `• Origin: "${parsed.origin}"` : ''}\n${!destIata ? `• Destination: "${parsed.destination}"` : ''}\n\nPlease try with major city names or airport codes (e.g., "NYC", "London", "DXB").`
      );
      return;
    }

    console.log(`✅ Resolved: ${parsed.origin} → ${originIata}, ${parsed.destination} → ${destIata}`);

    // Search flights for the specific date only
    console.log('📅 Searching for date:', parsed.departureDate);
    await sendWhatsappText(fromWaId, '🔍 Searching flights... Please wait a moment.');

    const offers = await amadeus.searchFlightOffers({
      originLocationCode: originIata,
      destinationLocationCode: destIata,
      departureDate: parsed.departureDate,
      adults: parsed.passengers ?? 1,
      currencyCode: 'USD',
      max: 10,
    });

    // Sort by price (no need for deduplication since we're only searching one date)
    const unique = offers;
    unique.sort((a, b) => Number(a.price?.total ?? 9e9) - Number(b.price?.total ?? 9e9));
    const top5 = unique.slice(0, 5);

    if (top5.length === 0) {
      await sendWhatsappText(
        fromWaId, 
        `❌ No flights found for:\n📍 ${parsed.origin} → ${parsed.destination}\n📅 ${parsed.departureDate}\n👥 ${parsed.passengers} passenger(s)\n\nTry a different date or destination.`
      );
      return;
    }

    // Save offers to session and send results
    sessionStore.setOffers(fromWaId, top5);
    console.log(`✅ Found ${top5.length} flight options, saved to session`);

    const lines: string[] = [];
    lines.push(`✈️ Found ${top5.length} best options (cheapest first):\n`);
    top5.forEach((offer, idx) => {
      lines.push(`${idx + 1}. ${formatOfferInline(offer)}\n`);
    });
    lines.push('💬 Reply with "flight 1" to select an option.');

    await sendWhatsappText(fromWaId, lines.join(''));
  } catch (err: any) {
    console.error('❌ Flight search error:', err?.response?.status, err?.response?.data || err?.message || err);
    
    // More specific error messages
    let errorMessage = 'There was an error searching flights. ';
    
    if (err.message?.includes('authentication')) {
      errorMessage += 'API authentication failed. Please contact support.';
    } else if (err.response?.status === 400) {
      errorMessage += 'Invalid search parameters. Please check your request and try again.';
    } else if (err.response?.status === 429) {
      errorMessage += 'Too many requests. Please wait a moment and try again.';
    } else {
      errorMessage += 'Please try again later.';
    }
    
    await sendWhatsappText(fromWaId, errorMessage);
  }
}

function formatOfferInline(offer: any): string {
  const itin = offer.itineraries?.[0];
  const first = itin?.segments?.[0];
  const last = itin?.segments?.[itin?.segments?.length - 1];
  const dep = first?.departure?.iataCode;
  const arr = last?.arrival?.iataCode;
  const depTime = first?.departure?.at?.slice(11, 16); // Just time HH:MM
  const arrTime = last?.arrival?.at?.slice(11, 16);
  const depDate = first?.departure?.at?.slice(0, 10); // Just date YYYY-MM-DD
  const carriers = Array.from(new Set((itin?.segments || []).map((s: any) => s.carrierCode))).join('/');
  const stops = Math.max(0, (itin?.segments?.length || 1) - 1);
  const price = offer.price?.total;
  return `${dep} ${depTime} → ${arr} ${arrTime} (${depDate}) | ${stops} stop(s) | ${carriers} | $${price}`;
}

function formatOfferSummary(offer: any, index: number): string {
  const inline = formatOfferInline(offer);
  return `Flight ${index}: ${inline}`;
}