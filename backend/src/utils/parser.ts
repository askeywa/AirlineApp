import { parse, isValid, isBefore, startOfDay } from 'date-fns';

export interface ParsedQuery {
  origin: string;
  destination: string;
  departureDate: string; // YYYY-MM-DD
  passengers: number;
}

const dateFormats = [
  'yyyy-MM-dd',
  'dd/MM/yyyy',
  'dd-MM-yyyy',
  'd MMM yyyy',
  'd MMMM yyyy',
  'd MMM',
  'd MMMM',
];

export function parseUserQuery(text: string): ParsedQuery | null {
  const normalized = text.replace(/\s+/g, ' ').trim();
  console.log('🔍 Parsing user query:', normalized);

  // passengers
  const paxMatch = normalized.match(/(?:for|pax|passengers?)\s*(\d{1,2})/i);
  const passengers = paxMatch ? Number(paxMatch[1]) : 1;
  console.log('👥 Passengers:', passengers);

  // attempt to extract date tokens after 'on' or any standalone date fragment
  let dateStr: string | null = null;
  const onIdx = normalized.toLowerCase().indexOf(' on ');
  if (onIdx !== -1) {
    const afterOn = normalized.slice(onIdx + 4);
    dateStr = extractDate(afterOn);
  }
  if (!dateStr) dateStr = extractDate(normalized);
  
  console.log('📆 Extracted date:', dateStr);
  
  if (!dateStr) {
    console.log('❌ No valid date found in query');
    return null;
  }

  // Check if date is in the past
  const parsedDate = new Date(dateStr);
  const today = startOfDay(new Date());
  if (isBefore(parsedDate, today)) {
    console.log('❌ Date is in the past:', dateStr);
    return null;
  }

  // origin / destination: try "from X to Y" then fallback "X to Y"
  let origin = '';
  let destination = '';

  const fromTo = normalized.match(/from\s+([a-zA-Z .'-]{3,})\s+to\s+([a-zA-Z .'-]{3,})/i);
  if (fromTo) {
    origin = fromTo[1].trim();
    destination = fromTo[2].trim();
  } else {
    const toSplit = normalized.split(/\s+to\s+/i);
    if (toSplit.length === 2) {
      origin = toSplit[0].replace(/on\s+.*/i, '').trim();
      destination = toSplit[1].replace(/on\s+.*/i, '').trim();
      // remove leading words like 'I want', 'book', etc.
      origin = origin.replace(/^(i\s+want\s+|book\s+|need\s+)?/i, '').trim();
    }
  }

  console.log('🛫 Origin:', origin);
  console.log('🛬 Destination:', destination);

  if (!origin || !destination) {
    console.log('❌ Could not extract origin/destination');
    return null;
  }

  const result = {
    origin,
    destination,
    departureDate: dateStr,
    passengers,
  };

  console.log('✅ Parsed query result:', result);
  return result;
}

function extractDate(s: string): string | null {
  // First try exact formats
  for (const fmt of dateFormats) {
    const words = s.split(/\s+/);
    
    // Try different combinations of words for date parsing
    for (let i = 0; i < words.length; i++) {
      for (let j = i + 1; j <= Math.min(i + 4, words.length); j++) {
        const candidate = words.slice(i, j).join(' ');
        
        try {
          const parsed = parse(candidate, fmt, new Date());
          if (isValid(parsed)) {
            // if no year was provided, assume current year and roll over to next year if past
            const hasYear = /y+/.test(fmt);
            let d = parsed;
            if (!hasYear) {
              const now = new Date();
              d.setFullYear(now.getFullYear());
              if (d < now) {
                d = new Date(d.setFullYear(now.getFullYear() + 1));
              }
            }
            return d.toISOString().slice(0, 10);
          }
        } catch {
          // Continue trying other formats
        }
      }
    }
  }
  
  // try ISO within text
  const iso = s.match(/(20\d{2}-\d{2}-\d{2})/);
  if (iso) return iso[1];
  
  return null;
}