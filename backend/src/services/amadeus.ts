import axios, { AxiosInstance } from 'axios';
import { AirportDatabase } from '../data/airportDatabase.js';

function baseUrl(): string {
  return process.env.AMADEUS_ENV === 'production' ? 'https://api.amadeus.com' : 'https://test.api.amadeus.com';
}

export class AmadeusClient {
  private http: AxiosInstance;
  private token: string | null = null;
  private tokenExpiryEpochMs: number = 0;

  constructor() {
    this.http = axios.create({ baseURL: baseUrl() });
  }

  private async ensureToken(): Promise<void> {
    const now = Date.now();
    if (this.token && now < this.tokenExpiryEpochMs - 60_000) return;

    const clientId = process.env.AMADEUS_CLIENT_ID || '';
    const clientSecret = process.env.AMADEUS_CLIENT_SECRET || '';

    // Check if credentials are provided
    if (!clientId || !clientSecret) {
      throw new Error('Amadeus credentials missing. Check AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET environment variables.');
    }

    try {
      console.log('🔑 Getting Amadeus access token...');
      const resp = await axios.post(
        `${baseUrl()}/v1/security/oauth2/token`,
        new URLSearchParams({
          grant_type: 'client_credentials',
          client_id: clientId,
          client_secret: clientSecret,
        }),
        { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
      );

      this.token = resp.data.access_token;
      const expiresIn = resp.data.expires_in ?? 1800;
      this.tokenExpiryEpochMs = now + expiresIn * 1000;
      console.log('✅ Amadeus token obtained successfully');
    } catch (error: any) {
      console.error('❌ Failed to get Amadeus token:', error.response?.status, error.response?.data || error.message);
      throw new Error(`Amadeus authentication failed: ${error.response?.data?.error_description || error.message}`);
    }
  }

  private authHeaders() {
    return { Authorization: `Bearer ${this.token}` };
  }

  async resolveLocationToIata(keyword: string): Promise<string | null> {
    try {
      console.log(`🔍 Resolving location: "${keyword}"`);
      
      // STEP 1: Try our offline airport database first (much faster!)
      const offlineResult = AirportDatabase.resolveToIATA(keyword);
      if (offlineResult) {
        console.log(`✅ Resolved "${keyword}" to ${offlineResult} using offline database`);
        return offlineResult;
      }
      
      console.log(`📡 "${keyword}" not found in offline database, trying Amadeus API...`);
      
      // STEP 2: If not found offline, try Amadeus API
      await this.ensureToken();
      
      // First try with the exact keyword
      let resp = await this.http.get('/v1/reference-data/locations', {
        headers: this.authHeaders(),
        params: {
          keyword,
          subType: 'CITY,AIRPORT',
          view: 'FULL',
          'page[limit]': 10,
        },
      });
      
      let data = resp.data?.data || [];
      console.log(`📍 Found ${data.length} locations for "${keyword}" via API`);
      
      if (!Array.isArray(data) || data.length === 0) {
        console.log(`❌ No locations found for "${keyword}" in both offline database and Amadeus API`);
        return null;
      }
      
      // Log all found locations for debugging
      data.forEach((location: any, index: number) => {
        console.log(`  ${index + 1}. ${location.name} (${location.iataCode}) - ${location.subType} - ${location.address?.cityName}, ${location.address?.countryName}`);
      });
      
      // Prefer major airports, then any airport, then city codes
      let result = data.find((d: any) => d.subType === 'AIRPORT' && this.isMajorAirport(d.iataCode));
      if (!result) result = data.find((d: any) => d.subType === 'AIRPORT');
      if (!result) result = data.find((d: any) => d.subType === 'CITY');
      if (!result) result = data[0];
      
      const iataCode = result?.iataCode;
      console.log(`✈️ Resolved "${keyword}" to: ${iataCode} (${result?.name}) via Amadeus API`);
      return iataCode || null;
    } catch (error: any) {
      console.error(`❌ Location resolution failed for "${keyword}":`, error.response?.status, error.response?.data || error.message);
      return null;
    }
  }

  private getBroaderSearchTerms(keyword: string): string[] {
    const broader: { [key: string]: string[] } = {
      // Make it case-insensitive and add variations
      sydney: ['Sydney Australia', 'SYD', 'Sydney NSW'],
      melbourne: ['Melbourne Australia', 'MEL', 'Melbourne VIC'],
      brisbane: ['Brisbane Australia', 'BNE', 'Brisbane QLD'],
      perth: ['Perth Australia', 'PER', 'Perth WA'],
      adelaide: ['Adelaide Australia', 'ADL', 'Adelaide SA'],
      
      dubai: ['Dubai UAE', 'DXB', 'Dubai United Arab Emirates'],
      'abu dhabi': ['Abu Dhabi UAE', 'AUH', 'Abu Dhabi Emirates'],
      
      delhi: ['New Delhi', 'DEL', 'Delhi India'],
      mumbai: ['Mumbai India', 'BOM', 'Bombay'],
      bangalore: ['Bengaluru', 'BLR', 'Bangalore India'],
      
      tokyo: ['Tokyo Japan', 'NRT', 'HND'],
      osaka: ['Osaka Japan', 'KIX', 'ITM'],
      
      bangkok: ['Bangkok Thailand', 'BKK', 'DMK'],
      singapore: ['Singapore', 'SIN'],
      
      'kuala lumpur': ['Kuala Lumpur Malaysia', 'KUL'],
      jakarta: ['Jakarta Indonesia', 'CGK'],
      
      'hong kong': ['Hong Kong', 'HKG'],
      taipei: ['Taipei Taiwan', 'TPE'],
      
      seoul: ['Seoul Korea', 'ICN', 'GMP'],
      busan: ['Busan Korea', 'PUS'],
    };
    
    const key = keyword.toLowerCase().trim();
    return broader[key] || [keyword];
  }

  private getCityAliases(city: string): string[] {
    const aliases: { [key: string]: string[] } = {
      // Major US Cities
      'nyc': ['New York', 'JFK', 'LGA', 'EWR', 'NYC'],
      'ny': ['New York', 'JFK', 'LGA', 'EWR'],
      'new york': ['JFK', 'LGA', 'EWR', 'NYC'],
      'la': ['Los Angeles', 'LAX', 'BUR', 'LGB'],
      'los angeles': ['LAX', 'BUR', 'LGB'],
      'sf': ['San Francisco', 'SFO', 'OAK', 'SJC'],
      'san francisco': ['SFO', 'OAK', 'SJC'],
      'chi': ['Chicago', 'ORD', 'MDW'],
      'chicago': ['ORD', 'MDW'],
      'miami': ['MIA', 'FLL', 'PBI'],
      'vegas': ['LAS'],
      'las vegas': ['LAS'],
      'seattle': ['SEA', 'BFI'],
      'boston': ['BOS'],
      'washington': ['DCA', 'IAD', 'BWI'],
      'dc': ['DCA', 'IAD', 'BWI'],
      
      // European Cities
      'lon': ['London', 'LHR', 'LGW', 'STN', 'LTN'],
      'london': ['LHR', 'LGW', 'STN', 'LTN', 'London UK'],
      'paris': ['CDG', 'ORY', 'BVA', 'Paris France'],
      'amsterdam': ['AMS', 'Amsterdam Netherlands'],
      'frankfurt': ['FRA', 'Frankfurt Germany'],
      'madrid': ['MAD', 'Madrid Spain'],
      'barcelona': ['BCN', 'Barcelona Spain'],
      'rome': ['FCO', 'CIA', 'Rome Italy'],
      'milan': ['MXP', 'LIN', 'BGY', 'Milan Italy'],
      'zurich': ['ZUR', 'Zurich Switzerland'],
      'vienna': ['VIE', 'Vienna Austria'],
      'munich': ['MUC', 'Munich Germany'],
      'berlin': ['BER', 'Berlin Germany'],
      'istanbul': ['IST', 'SAW', 'Istanbul Turkey'],
      'athens': ['ATH', 'Athens Greece'],
      
      // Middle East & Africa
      'dubai': ['DXB', 'DWC', 'Dubai UAE', 'Dubai United Arab Emirates'],
      'abu dhabi': ['AUH', 'Abu Dhabi UAE'],
      'doha': ['DOH', 'Doha Qatar'],
      'riyadh': ['RUH', 'Riyadh Saudi Arabia'],
      'jeddah': ['JED', 'Jeddah Saudi Arabia'],
      'kuwait': ['KWI', 'Kuwait City'],
      'cairo': ['CAI', 'Cairo Egypt'],
      'casablanca': ['CMN', 'Casablanca Morocco'],
      
      // Asian Cities
      'tokyo': ['NRT', 'HND', 'Tokyo Japan'],
      'seoul': ['ICN', 'GMP', 'Seoul Korea'],
      'beijing': ['PEK', 'PKX', 'Beijing China'],
      'shanghai': ['PVG', 'SHA', 'Shanghai China'],
      'hong kong': ['HKG'],
      'singapore': ['SIN', 'Singapore'],
      'bangkok': ['BKK', 'DMK', 'Bangkok Thailand'],
      'kuala lumpur': ['KUL', 'Kuala Lumpur Malaysia'],
      'jakarta': ['CGK', 'Jakarta Indonesia'],
      'manila': ['MNL', 'Manila Philippines'],
      
      // Indian Cities
      'delhi': ['DEL', 'Delhi India', 'New Delhi'],
      'mumbai': ['BOM', 'Mumbai India'],
      'bangalore': ['BLR', 'Bangalore India'],
      'chennai': ['MAA', 'Chennai India'],
      'kolkata': ['CCU', 'Kolkata India'],
      'hyderabad': ['HYD', 'Hyderabad India'],
      'pune': ['PNQ', 'Pune India'],
      'ahmedabad': ['AMD', 'Ahmedabad India'],
      'kochi': ['COK', 'Kochi India'],
      'goa': ['GOI', 'Goa India'],
      
      // Australian Cities
      'sydney': ['SYD', 'Sydney Australia'],
      'melbourne': ['MEL', 'Melbourne Australia'],
      'brisbane': ['BNE', 'Brisbane Australia'],
      'perth': ['PER', 'Perth Australia'],
      
      // Canadian Cities
      'toronto': ['YYZ', 'YTZ', 'Toronto Canada'],
      'vancouver': ['YVR', 'Vancouver Canada'],
      'montreal': ['YUL', 'Montreal Canada'],
      'calgary': ['YYC', 'Calgary Canada'],
    };
    
    return aliases[city] || [];
  }

  private isMajorAirport(iataCode: string): boolean {
    const majorAirports = [
      // North America
      'JFK', 'LGA', 'EWR', // NYC
      'LAX', 'BUR', 'LGB', // LA
      'ORD', 'MDW', // Chicago
      'DFW', 'ATL', 'DEN', 'SFO', 'SEA', 'LAS', 'PHX', 'IAH', 'MIA', 'BOS', 'DCA', 'IAD', 'BWI',
      'YYZ', 'YVR', 'YUL', // Canada
      
      // Europe
      'LHR', 'LGW', 'STN', 'LTN', // London
      'CDG', 'ORY', 'BVA', // Paris
      'AMS', 'FRA', 'MAD', 'FCO', 'MUC', 'ZUR', 'VIE', 'CPH', 'ARN', 'OSL', 'HEL',
      'BCN', 'MXP', 'LIN', 'BER', 'DUS', 'HAM', 'IST', 'SAW', 'ATH',
      
      // Middle East & Africa
      'DXB', 'DWC', // Dubai
      'AUH', 'DOH', 'KWI', 'RUH', 'JED', 'CAI', 'CMN', 'JNB', 'CPT',
      
      // Asia Pacific
      'NRT', 'HND', // Tokyo
      'ICN', 'GMP', // Seoul
      'PVG', 'SHA', 'PEK', 'PKX', 'CAN', 'CTU', 'XMN', // China
      'HKG', 'TPE', 'SIN', 'BKK', 'DMK', 'KUL', 'CGK', 'MNL',
      
      // India
      'DEL', 'BOM', 'BLR', 'MAA', 'CCU', 'HYD', 'PNQ', 'AMD', 'COK', 'GOI',
      
      // Australia
      'SYD', 'MEL', 'PER', 'BNE', 'ADL',
    ];
    return majorAirports.includes(iataCode);
  }

  async searchFlightOffers(params: {
    originLocationCode: string;
    destinationLocationCode: string;
    departureDate: string; // YYYY-MM-DD
    adults: number;
    currencyCode?: string;
    max?: number;
  }): Promise<any[]> {
    try {
      await this.ensureToken();
      
      console.log('🛫 Searching flights:', {
        from: params.originLocationCode,
        to: params.destinationLocationCode,
        date: params.departureDate,
        passengers: params.adults
      });

      const resp = await this.http.get('/v2/shopping/flight-offers', {
        headers: this.authHeaders(),
        params: {
          originLocationCode: params.originLocationCode,
          destinationLocationCode: params.destinationLocationCode,
          departureDate: params.departureDate,
          adults: params.adults,
          currencyCode: params.currencyCode || 'USD',
          max: params.max || 8,
          nonStop: false,
        },
      });
      
      const offers = resp.data?.data || [];
      console.log(`✅ Found ${offers.length} flight offers`);
      return offers;
    } catch (error: any) {
      console.error('❌ Flight search failed:', error.response?.status, error.response?.data || error.message);
      
      // Log specific Amadeus error details
      if (error.response?.data?.errors) {
        console.error('Amadeus API errors:', JSON.stringify(error.response.data.errors, null, 2));
      }
      
      throw error; // Re-throw to be handled by webhook
    }
  }
}