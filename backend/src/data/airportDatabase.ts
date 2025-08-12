// Complete database of cities, airports, and their IATA codes
// This allows for offline resolution without API calls for common cities

export interface Airport {
    code: string;
    name: string;
    city: string;
    country: string;
    isMainAirport: boolean;
  }
  
  export interface CityMapping {
    city: string;
    country: string;
    airports: Airport[];
    aliases: string[];
  }
  
  // Complete database of major cities and their airports
  export const CITY_AIRPORT_DATABASE: CityMapping[] = [
    // ==================== UNITED STATES ====================
    {
      city: "New York",
      country: "United States",
      airports: [
        { code: "JFK", name: "John F. Kennedy International", city: "New York", country: "US", isMainAirport: true },
        { code: "LGA", name: "LaGuardia Airport", city: "New York", country: "US", isMainAirport: true },
        { code: "EWR", name: "Newark Liberty International", city: "Newark", country: "US", isMainAirport: true }
      ],
      aliases: ["nyc", "ny", "new york city", "manhattan", "brooklyn"]
    },
    {
      city: "Los Angeles",
      country: "United States", 
      airports: [
        { code: "LAX", name: "Los Angeles International", city: "Los Angeles", country: "US", isMainAirport: true },
        { code: "BUR", name: "Hollywood Burbank Airport", city: "Burbank", country: "US", isMainAirport: false },
        { code: "LGB", name: "Long Beach Airport", city: "Long Beach", country: "US", isMainAirport: false }
      ],
      aliases: ["la", "los angeles", "hollywood", "beverly hills"]
    },
    {
      city: "Chicago",
      country: "United States",
      airports: [
        { code: "ORD", name: "O'Hare International", city: "Chicago", country: "US", isMainAirport: true },
        { code: "MDW", name: "Midway International", city: "Chicago", country: "US", isMainAirport: false }
      ],
      aliases: ["chi", "chicago", "windy city"]
    },
    {
      city: "Miami",
      country: "United States",
      airports: [
        { code: "MIA", name: "Miami International", city: "Miami", country: "US", isMainAirport: true },
        { code: "FLL", name: "Fort Lauderdale International", city: "Fort Lauderdale", country: "US", isMainAirport: false }
      ],
      aliases: ["miami", "south beach", "florida"]
    },
  
    // ==================== EUROPE ====================
    {
      city: "London",
      country: "United Kingdom",
      airports: [
        { code: "LHR", name: "Heathrow Airport", city: "London", country: "UK", isMainAirport: true },
        { code: "LGW", name: "Gatwick Airport", city: "London", country: "UK", isMainAirport: true },
        { code: "STN", name: "Stansted Airport", city: "London", country: "UK", isMainAirport: false },
        { code: "LTN", name: "Luton Airport", city: "London", country: "UK", isMainAirport: false }
      ],
      aliases: ["lon", "london", "england", "uk", "britain"]
    },
    {
      city: "Paris",
      country: "France",
      airports: [
        { code: "CDG", name: "Charles de Gaulle Airport", city: "Paris", country: "FR", isMainAirport: true },
        { code: "ORY", name: "Orly Airport", city: "Paris", country: "FR", isMainAirport: false },
        { code: "BVA", name: "Beauvais Airport", city: "Paris", country: "FR", isMainAirport: false }
      ],
      aliases: ["paris", "france"]
    },
    {
      city: "Amsterdam",
      country: "Netherlands",
      airports: [
        { code: "AMS", name: "Amsterdam Schiphol", city: "Amsterdam", country: "NL", isMainAirport: true }
      ],
      aliases: ["amsterdam", "schiphol", "netherlands", "holland"]
    },
    {
      city: "Frankfurt",
      country: "Germany", 
      airports: [
        { code: "FRA", name: "Frankfurt Airport", city: "Frankfurt", country: "DE", isMainAirport: true }
      ],
      aliases: ["frankfurt", "germany"]
    },
  
    // ==================== MIDDLE EAST ====================
    {
      city: "Dubai",
      country: "United Arab Emirates",
      airports: [
        { code: "DXB", name: "Dubai International", city: "Dubai", country: "AE", isMainAirport: true },
        { code: "DWC", name: "Al Maktoum International", city: "Dubai", country: "AE", isMainAirport: false }
      ],
      aliases: ["dubai", "uae", "emirates"]
    },
    {
      city: "Abu Dhabi", 
      country: "United Arab Emirates",
      airports: [
        { code: "AUH", name: "Abu Dhabi International", city: "Abu Dhabi", country: "AE", isMainAirport: true }
      ],
      aliases: ["abu dhabi", "abudhabi", "uae"]
    },
    {
      city: "Doha",
      country: "Qatar",
      airports: [
        { code: "DOH", name: "Hamad International", city: "Doha", country: "QA", isMainAirport: true }
      ],
      aliases: ["doha", "qatar"]
    },
  
    // ==================== ASIA ====================
    {
      city: "Tokyo",
      country: "Japan",
      airports: [
        { code: "NRT", name: "Narita International", city: "Tokyo", country: "JP", isMainAirport: true },
        { code: "HND", name: "Haneda Airport", city: "Tokyo", country: "JP", isMainAirport: true }
      ],
      aliases: ["tokyo", "japan", "narita", "haneda"]
    },
    {
      city: "Singapore",
      country: "Singapore", 
      airports: [
        { code: "SIN", name: "Singapore Changi", city: "Singapore", country: "SG", isMainAirport: true }
      ],
      aliases: ["singapore", "changi", "sg"]
    },
    {
      city: "Bangkok",
      country: "Thailand",
      airports: [
        { code: "BKK", name: "Suvarnabhumi Airport", city: "Bangkok", country: "TH", isMainAirport: true },
        { code: "DMK", name: "Don Mueang Airport", city: "Bangkok", country: "TH", isMainAirport: false }
      ],
      aliases: ["bangkok", "thailand", "suvarnabhumi"]
    },
    {
      city: "Seoul",
      country: "South Korea",
      airports: [
        { code: "ICN", name: "Incheon International", city: "Seoul", country: "KR", isMainAirport: true },
        { code: "GMP", name: "Gimpo Airport", city: "Seoul", country: "KR", isMainAirport: false }
      ],
      aliases: ["seoul", "korea", "incheon"]
    },
  
    // ==================== INDIA ====================
    {
      city: "Delhi",
      country: "India",
      airports: [
        { code: "DEL", name: "Indira Gandhi International", city: "New Delhi", country: "IN", isMainAirport: true }
      ],
      aliases: ["delhi", "new delhi", "india", "ncr"]
    },
    {
      city: "Mumbai",
      country: "India", 
      airports: [
        { code: "BOM", name: "Chhatrapati Shivaji International", city: "Mumbai", country: "IN", isMainAirport: true }
      ],
      aliases: ["mumbai", "bombay", "india"]
    },
    {
      city: "Bangalore",
      country: "India",
      airports: [
        { code: "BLR", name: "Kempegowda International", city: "Bangalore", country: "IN", isMainAirport: true }
      ],
      aliases: ["bangalore", "bengaluru", "india", "blr"]
    },
  
    // ==================== AUSTRALIA ====================
    {
      city: "Sydney",
      country: "Australia",
      airports: [
        { code: "SYD", name: "Sydney Kingsford Smith", city: "Sydney", country: "AU", isMainAirport: true }
      ],
      aliases: ["sydney", "australia", "nsw", "kingsford smith"]
    },
    {
      city: "Melbourne",
      country: "Australia",
      airports: [
        { code: "MEL", name: "Melbourne Airport", city: "Melbourne", country: "AU", isMainAirport: true }
      ],
      aliases: ["melbourne", "australia", "vic", "tullamarine"]
    },
    {
      city: "Brisbane", 
      country: "Australia",
      airports: [
        { code: "BNE", name: "Brisbane Airport", city: "Brisbane", country: "AU", isMainAirport: true }
      ],
      aliases: ["brisbane", "australia", "qld"]
    },
    {
      city: "Perth",
      country: "Australia",
      airports: [
        { code: "PER", name: "Perth Airport", city: "Perth", country: "AU", isMainAirport: true }
      ],
      aliases: ["perth", "australia", "wa"]
    }
  ];
  
  // Helper functions for airport database
  export class AirportDatabase {
    
    /**
     * Resolve a city name to its primary airport IATA code
     */
    static resolveToIATA(cityName: string): string | null {
      const normalizedInput = cityName.toLowerCase().trim();
      
      // First, try exact city name match
      for (const mapping of CITY_AIRPORT_DATABASE) {
        if (mapping.city.toLowerCase() === normalizedInput) {
          const mainAirport = mapping.airports.find(a => a.isMainAirport) || mapping.airports[0];
          return mainAirport.code;
        }
      }
      
      // Then try alias matching
      for (const mapping of CITY_AIRPORT_DATABASE) {
        if (mapping.aliases.some(alias => alias.toLowerCase() === normalizedInput)) {
          const mainAirport = mapping.airports.find(a => a.isMainAirport) || mapping.airports[0];
          return mainAirport.code;
        }
      }
      
      // Finally, try partial matching
      for (const mapping of CITY_AIRPORT_DATABASE) {
        if (mapping.aliases.some(alias => alias.toLowerCase().includes(normalizedInput)) ||
            mapping.city.toLowerCase().includes(normalizedInput)) {
          const mainAirport = mapping.airports.find(a => a.isMainAirport) || mapping.airports[0];
          return mainAirport.code;
        }
      }
      
      return null;
    }
    
    /**
     * Get all airports for a city
     */
    static getAirportsForCity(cityName: string): Airport[] {
      const normalizedInput = cityName.toLowerCase().trim();
      
      for (const mapping of CITY_AIRPORT_DATABASE) {
        if (mapping.city.toLowerCase() === normalizedInput || 
            mapping.aliases.some(alias => alias.toLowerCase() === normalizedInput)) {
          return mapping.airports;
        }
      }
      
      return [];
    }
    
    /**
     * Check if a city is in our database
     */
    static hasCity(cityName: string): boolean {
      return this.resolveToIATA(cityName) !== null;
    }
    
    /**
     * Get city info by IATA code
     */
    static getCityByIATA(iataCode: string): CityMapping | null {
      const upperCode = iataCode.toUpperCase();
      
      for (const mapping of CITY_AIRPORT_DATABASE) {
        if (mapping.airports.some(airport => airport.code === upperCode)) {
          return mapping;
        }
      }
      
      return null;
    }
    
    /**
     * Get all supported cities (for help messages)
     */
    static getAllSupportedCities(): string[] {
      return CITY_AIRPORT_DATABASE.map(mapping => mapping.city).sort();
    }
  }