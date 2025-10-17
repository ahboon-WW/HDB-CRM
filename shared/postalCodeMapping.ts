// Singapore Postal Code to District Mapping
// Based on the first 2 digits of postal codes

export const postalCodeToDistrictMap: Record<string, string> = {
  // Central Area (Districts 01-10)
  '01': 'Raffles Place / Marina',
  '02': 'Raffles Place / Marina',
  '03': 'Raffles Place / Marina',
  '04': 'Raffles Place / Marina',
  '05': 'Raffles Place / Marina',
  '06': 'Raffles Place / Marina',
  '07': 'Anson / Tanjong Pagar',
  '08': 'Anson / Tanjong Pagar',
  '09': 'Telok Blangah / Harbourfront',
  '10': 'Telok Blangah / Harbourfront',
  
  // Central-West (Districts 11-13)
  '11': 'Pasir Panjang / Clementi',
  '12': 'Pasir Panjang / Clementi',
  '13': 'Pasir Panjang / Clementi',
  '14': 'Queenstown / Tiong Bahru',
  '15': 'Queenstown / Tiong Bahru',
  '16': 'Queenstown / Tiong Bahru',
  
  // Central-East (Districts 17-21)
  '17': 'High Street / Beach Road',
  '18': 'Middle Road / Golden Mile',
  '19': 'Middle Road / Golden Mile',
  '20': 'Little India',
  '21': 'Little India',
  
  // Central-Prime (Districts 09-11)
  '22': 'Orchard / River Valley',
  '23': 'Orchard / River Valley',
  '24': 'Tanglin / Bukit Timah',
  '25': 'Tanglin / Bukit Timah',
  '26': 'Tanglin / Bukit Timah',
  '27': 'Tanglin / Bukit Timah',
  '28': 'Novena / Thomson',
  '29': 'Novena / Thomson',
  '30': 'Novena / Thomson',
  
  // Central-North (Districts 12-13)
  '31': 'Balestier / Toa Payoh',
  '32': 'Balestier / Toa Payoh',
  '33': 'Balestier / Toa Payoh',
  '34': 'Macpherson / Braddell',
  '35': 'Macpherson / Braddell',
  '36': 'Macpherson / Braddell',
  '37': 'Macpherson / Braddell',
  
  // East (Districts 14-16)
  '38': 'Geylang / Eunos',
  '39': 'Geylang / Eunos',
  '40': 'Geylang / Eunos',
  '41': 'Geylang / Eunos',
  '42': 'Katong / Joo Chiat',
  '43': 'Katong / Joo Chiat',
  '44': 'Katong / Joo Chiat',
  '45': 'Katong / Joo Chiat',
  '46': 'Bedok / Upper East Coast',
  '47': 'Bedok / Upper East Coast',
  '48': 'Bedok / Upper East Coast',
  '49': 'Bedok / Upper East Coast',
  '50': 'Bedok / Upper East Coast',
  '51': 'Bedok / Upper East Coast',
  '52': 'Bedok / Upper East Coast',
  
  // Far East (Districts 17-19)
  '53': 'Changi / Loyang',
  '54': 'Changi / Loyang',
  '55': 'Changi / Loyang',
  '56': 'Bishan / Ang Mo Kio',
  '57': 'Bishan / Ang Mo Kio',
  
  // West (Districts 21-23)
  '58': 'Upper Bukit Timah',
  '59': 'Upper Bukit Timah',
  '60': 'Jurong East',
  '61': 'Jurong East',
  '62': 'Jurong West',
  '63': 'Jurong West',
  '64': 'Jurong West',
  '65': 'Bukit Panjang',
  '66': 'Bukit Panjang',
  '67': 'Bukit Panjang',
  '68': 'Bukit Panjang',
  
  // Far West/Northwest (Districts 24-27)
  '69': 'Lim Chu Kang / Tengah',
  '70': 'Lim Chu Kang / Tengah',
  '71': 'Lim Chu Kang / Tengah',
  '72': 'Kranji / Woodlands',
  '73': 'Kranji / Woodlands',
  '75': 'Yishun / Sembawang',
  '76': 'Yishun / Sembawang',
  
  // North (District 28)
  '77': 'Upper Thomson / Springleaf',
  '78': 'Upper Thomson / Springleaf',
  '79': 'Seletar',
  '80': 'Seletar',
  
  // Far East Coast
  '81': 'Pasir Ris / Tampines',
  '82': 'Pasir Ris / Tampines',
};

/**
 * Extract postal code from an address string
 * Singapore postal codes are 6 digits
 */
export function extractPostalCode(address: string): string | null {
  const postalCodeMatch = address.match(/\b\d{6}\b/);
  return postalCodeMatch ? postalCodeMatch[0] : null;
}

/**
 * Map a postal code to its corresponding district
 */
export function mapPostalCodeToDistrict(postalCode: string): string | null {
  if (!postalCode || postalCode.length !== 6) {
    return null;
  }
  
  const sector = postalCode.substring(0, 2);
  return postalCodeToDistrictMap[sector] || null;
}

/**
 * Auto-populate district from postal code or address
 */
export function autoPopulateDistrict(postalCode?: string, address?: string): string | null {
  // Try direct postal code first
  if (postalCode) {
    const district = mapPostalCodeToDistrict(postalCode);
    if (district) return district;
  }
  
  // Try extracting from address
  if (address) {
    const extractedPostalCode = extractPostalCode(address);
    if (extractedPostalCode) {
      return mapPostalCodeToDistrict(extractedPostalCode);
    }
  }
  
  return null;
}
