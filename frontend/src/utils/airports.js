export const AIRPORTS = [
  { code: 'DEL', city: 'New Delhi', name: 'Indira Gandhi International Airport', country: 'India' },
  { code: 'BOM', city: 'Mumbai', name: 'Chhatrapati Shivaji Maharaj International Airport', country: 'India' },
  { code: 'BLR', city: 'Bengaluru', name: 'Kempegowda International Airport', country: 'India' },
  { code: 'HYD', city: 'Hyderabad', name: 'Rajiv Gandhi International Airport', country: 'India' },
  { code: 'MAA', city: 'Chennai', name: 'Chennai International Airport', country: 'India' },
  { code: 'CCU', city: 'Kolkata', name: 'Netaji Subhas Chandra Bose International Airport', country: 'India' },
  { code: 'PAT', city: 'Patna', name: 'Jay Prakash Narayan International Airport', country: 'India' },
  { code: 'PNQ', city: 'Pune', name: 'Pune Airport', country: 'India' },
  { code: 'AMD', city: 'Ahmedabad', name: 'Sardar Vallabhbhai Patel International Airport', country: 'India' },
  { code: 'COK', city: 'Kochi', name: 'Cochin International Airport', country: 'India' },
  { code: 'GOI', city: 'Goa (Dabolim)', name: 'Goa International Airport', country: 'India' },
  { code: 'GOX', city: 'Goa (Mopa)', name: 'Manohar International Airport', country: 'India' },
  { code: 'JAI', city: 'Jaipur', name: 'Jaipur International Airport', country: 'India' },
  { code: 'LKO', city: 'Lucknow', name: 'Chaudhary Charan Singh International Airport', country: 'India' },
  { code: 'GAU', city: 'Guwahati', name: 'Lokpriya Gopinath Bordoloi International Airport', country: 'India' },
  { code: 'BBI', city: 'Bhubaneswar', name: 'Biju Patnaik International Airport', country: 'India' },
  { code: 'IXC', city: 'Chandigarh', name: 'Shaheed Bhagat Singh International Airport', country: 'India' },
  { code: 'IDR', city: 'Indore', name: 'Devi Ahilya Bai Holkar Airport', country: 'India' },
  { code: 'NAG', city: 'Nagpur', name: 'Dr. Babasaheb Ambedkar International Airport', country: 'India' },
  { code: 'VNS', city: 'Varanasi', name: 'Lal Bahadur Shastri International Airport', country: 'India' },
  { code: 'ATQ', city: 'Amritsar', name: 'Sri Guru Ram Dass Jee International Airport', country: 'India' },
  { code: 'SXR', city: 'Srinagar', name: 'Sheikh ul-Alam International Airport', country: 'India' },
  { code: 'TRV', city: 'Thiruvananthapuram', name: 'Trivandrum International Airport', country: 'India' },
  { code: 'CCJ', city: 'Kozhikode', name: 'Calicut International Airport', country: 'India' },
  { code: 'CJB', city: 'Coimbatore', name: 'Coimbatore International Airport', country: 'India' },
  { code: 'VTZ', city: 'Visakhapatnam', name: 'Visakhapatnam International Airport', country: 'India' },
  { code: 'IXR', city: 'Ranchi', name: 'Birsa Munda Airport', country: 'India' },
  { code: 'RPR', city: 'Raipur', name: 'Swami Vivekananda Airport', country: 'India' },
  { code: 'IXB', city: 'Bagdogra', name: 'Bagdogra International Airport', country: 'India' },
  { code: 'UDR', city: 'Udaipur', name: 'Maharana Pratap Airport', country: 'India' },
  { code: 'STV', city: 'Surat', name: 'Surat International Airport', country: 'India' },
  { code: 'BDQ', city: 'Vadodara', name: 'Vadodara Airport', country: 'India' },
  { code: 'IXM', city: 'Madurai', name: 'Madurai Airport', country: 'India' },
  { code: 'TRZ', city: 'Tiruchirappalli', name: 'Tiruchirappalli International Airport', country: 'India' },
  { code: 'VGA', city: 'Vijayawada', name: 'Vijayawada International Airport', country: 'India' },
  { code: 'TIR', city: 'Tirupati', name: 'Tirupati Airport', country: 'India' },
  { code: 'IXE', city: 'Mangaluru', name: 'Mangalore International Airport', country: 'India' },
  { code: 'DED', city: 'Dehradun', name: 'Jolly Grant Airport', country: 'India' },
  { code: 'DXB', city: 'Dubai', name: 'Dubai International Airport', country: 'UAE' },
  { code: 'SIN', city: 'Singapore', name: 'Singapore Changi Airport', country: 'Singapore' },
  { code: 'BKK', city: 'Bangkok', name: 'Suvarnabhumi Airport', country: 'Thailand' },
  { code: 'DOH', city: 'Doha', name: 'Hamad International Airport', country: 'Qatar' },
];

export function filterAirports(query, excludeCode = null) {
  const q = (query || '').trim().toLowerCase();
  return AIRPORTS.filter((airport) => {
    if (excludeCode && airport.code === excludeCode) return false;
    if (!q) return true;
    return (
      airport.code.toLowerCase().includes(q) ||
      airport.city.toLowerCase().includes(q) ||
      airport.name.toLowerCase().includes(q)
    );
  }).slice(0, 8);
}

export function findAirportByCode(code) {
  if (!code) return null;
  const upper = code.trim().toUpperCase();
  return AIRPORTS.find((a) => a.code === upper) || null;
}
