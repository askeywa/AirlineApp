import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { router as webhookRouter } from './routes/webhook.js';
import { AmadeusClient } from './services/amadeus.js';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// Debug endpoint to test specific city resolution
app.get('/debug/city/:cityName', async (req, res) => {
  try {
    const { AmadeusClient } = await import('./services/amadeus.js');
    const amadeus = new AmadeusClient();
    const cityName = req.params.cityName;
    
    console.log(`🧪 Testing city resolution for: "${cityName}"`);
    const iataCode = await amadeus.resolveLocationToIata(cityName);
    
    res.json({
      success: !!iataCode,
      city: cityName,
      resolvedTo: iataCode,
      message: iataCode ? `Successfully resolved "${cityName}" to ${iataCode}` : `Could not resolve "${cityName}"`
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      details: error.response?.data || 'No additional details'
    });
  }
});

// Debug endpoint to test WhatsApp sending
app.get('/debug/whatsapp/:phone', async (req, res) => {
  try {
    const { sendWhatsappText } = await import('./services/whatsapp.js');
    const phone = req.params.phone;
    const success = await sendWhatsappText(phone, '🧪 Test message from debug endpoint!');
    
    res.json({
      success,
      message: success ? 'WhatsApp message sent successfully!' : 'Failed to send WhatsApp message',
      phone
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      details: error.response?.data || 'No additional details'
    });
  }
});

// Debug endpoint to check environment variables
app.get('/debug/env', (req, res) => {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  
  res.json({
    hasToken: !!token,
    tokenLength: token ? token.length : 0,
    tokenPreview: token ? `${token.substring(0, 10)}...${token.substring(token.length - 10)}` : 'No token',
    hasPhoneId: !!phoneId,
    phoneId: phoneId || 'No phone ID',
    allEnvVars: Object.keys(process.env).filter(key => key.startsWith('WHATSAPP'))
  });
});

// Debug endpoint to test Amadeus API
app.get('/debug/amadeus', async (req, res) => {
  try {
    console.log('🧪 Starting Amadeus API test...');
    const amadeus = new AmadeusClient();
    
    // Test 1: Check if we can get a token
    console.log('Testing Amadeus authentication...');
    
    // Test 2: Try to resolve locations with better examples
    const nycIata = await amadeus.resolveLocationToIata('NYC');
    const londonIata = await amadeus.resolveLocationToIata('London');
    
    console.log('Location resolution test:', { nycIata, londonIata });
    
    // Test 3: Try a simple flight search if locations resolved
    if (nycIata && londonIata) {
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 30); // 30 days from now
      const dateStr = tomorrow.toISOString().slice(0, 10);
      
      console.log(`Searching flights: ${nycIata} → ${londonIata} on ${dateStr}`);
      
      const offers = await amadeus.searchFlightOffers({
        originLocationCode: nycIata,
        destinationLocationCode: londonIata,
        departureDate: dateStr,
        adults: 1,
      });
      
      return res.json({
        success: true,
        message: 'Amadeus API is working perfectly!',
        data: {
          locations: { nycIata, londonIata },
          searchDate: dateStr,
          flightCount: offers.length,
          sampleOffer: offers[0] || 'No offers found',
          priceRange: offers.length > 0 ? {
            min: Math.min(...offers.map(o => Number(o.price?.total || 0))),
            max: Math.max(...offers.map(o => Number(o.price?.total || 0)))
          } : null
        }
      });
    } else {
      return res.json({
        success: false,
        message: 'Location resolution failed',
        data: { nycIata, londonIata }
      });
    }
    
  } catch (error: any) {
    console.error('❌ Debug test failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Amadeus test failed',
      error: error.message,
      details: error.response?.data || 'No additional details'
    });
  }
});

// Debug endpoint to test query parsing
app.get('/debug/parser', (req, res) => {
  const testQueries = [
    'NYC to LON on 2025-09-20 for 1',
    'Delhi to Dubai on 2025-12-15 ±2 days for 2',
    'from Paris to Tokyo on 2025-10-01 for 3',
    'I want to fly from Mumbai to New York on 2025-11-05 for 1 passenger',
  ];

  // Import parser (you'll need to adjust the import path)
  import('./utils/parser.js').then(({ parseUserQuery }) => {
    const results = testQueries.map(query => ({
      query,
      parsed: parseUserQuery(query)
    }));

    res.json({
      message: 'Parser test results',
      results
    });
  }).catch(err => {
    res.status(500).json({ error: 'Could not test parser', details: err.message });
  });
});

app.use('/webhook', webhookRouter);

const port = process.env.PORT ? Number(process.env.PORT) : 8080;
app.listen(port, () => {
  console.log(`🚀 Backend listening on http://localhost:${port}`);
  console.log(`🧪 Test Amadeus API: http://localhost:${port}/debug/amadeus`);
  console.log(`🔍 Test Parser: http://localhost:${port}/debug/parser`);
});