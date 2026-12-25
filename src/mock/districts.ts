import { District } from '../types';

/**
 * Configurable list of 35 operational Tamil Nadu districts plus the separate
 * General Tamil Nadu News category. Can be updated when the official TNV list arrives.
 */
export const GENERAL_DISTRICT_ID = 'general-tn';

export const DISTRICTS: District[] = [
  {
    id: GENERAL_DISTRICT_ID,
    name: "What's Happening in TN",
    slug: 'general-tamil-nadu',
    region: 'Statewide',
    isGeneral: true,
    description:
      'Every approved and published news report across all 35 Tamil Nadu districts, statewide updates, and every category.',
  },
  // 35 operational districts
  { id: 'ariyalur', name: 'Ariyalur', slug: 'ariyalur', region: 'Central', description: 'Civic volunteering, water conservation, and rural heritage reports from Ariyalur.' },
  { id: 'chengalpattu', name: 'Chengalpattu', slug: 'chengalpattu', region: 'North', description: 'Coastal resilience, suburban lake restoration, and education drives across Chengalpattu.' },
  { id: 'chennai', name: 'Chennai', slug: 'chennai', region: 'North', description: 'Metro civic journalism, Marina shoreline stewardship, and urban volunteer movements in Chennai.' },
  { id: 'coimbatore', name: 'Coimbatore', slug: 'coimbatore', region: 'West', description: 'Wetland rejuvenation, industrial community outreach, and Western Ghats updates from Coimbatore.' },
  { id: 'cuddalore', name: 'Cuddalore', slug: 'cuddalore', region: 'North', description: 'Monsoon readiness, coastal fishing community programs, and agricultural news in Cuddalore.' },
  { id: 'dharmapuri', name: 'Dharmapuri', slug: 'dharmapuri', region: 'West', description: 'Watershed development, rural literacy, and youth health initiatives in Dharmapuri.' },
  { id: 'dindigul', name: 'Dindigul', slug: 'dindigul', region: 'South', description: 'Hill-area access, agro-volunteer cooperatives, and civic updates from Dindigul.' },
  { id: 'erode', name: 'Erode', slug: 'erode', region: 'West', description: 'Riverfront restoration, weaver welfare programs, and community health in Erode.' },
  { id: 'kallakurichi', name: 'Kallakurichi', slug: 'kallakurichi', region: 'North', description: 'Forest-fringe education, public health outreach, and farm sustainability in Kallakurichi.' },
  { id: 'kancheepuram', name: 'Kancheepuram', slug: 'kancheepuram', region: 'North', description: 'Tank desilting, artisan support, and town civic reporting in Kancheepuram.' },
  { id: 'kanniyakumari', name: 'Kanniyakumari', slug: 'kanniyakumari', region: 'South', description: 'Coastal safety, biodiversity drives, and southern district journalism from Kanniyakumari.' },
  { id: 'karur', name: 'Karur', slug: 'karur', region: 'Central', description: 'River monitoring, community libraries, and textile worker welfare in Karur.' },
  { id: 'krishnagiri', name: 'Krishnagiri', slug: 'krishnagiri', region: 'West', description: 'Horticulture support, rural youth mentoring, and green corridor news from Krishnagiri.' },
  { id: 'madurai', name: 'Madurai', slug: 'madurai', region: 'South', description: 'Evening learning centres, Vaigai basin volunteering, and heritage reports across Madurai.' },
  { id: 'mayiladuthurai', name: 'Mayiladuthurai', slug: 'mayiladuthurai', region: 'Delta', description: 'Canal maintenance, delta farm resilience, and town initiatives in Mayiladuthurai.' },
  { id: 'nagapattinam', name: 'Nagapattinam', slug: 'nagapattinam', region: 'Delta', description: 'Mangrove restoration, cyclone preparedness, and fisherfolk support in Nagapattinam.' },
  { id: 'namakkal', name: 'Namakkal', slug: 'namakkal', region: 'West', description: 'Highway safety drives, rural health camps, and soil health news from Namakkal.' },
  { id: 'nilgiris', name: 'The Nilgiris', slug: 'nilgiris', region: 'West', description: 'Monsoon drainage care, hill ecology conservation, and estate community news from The Nilgiris.' },
  { id: 'perambalur', name: 'Perambalur', slug: 'perambalur', region: 'Central', description: 'Dryland farming collectives, school infrastructure, and civic programs in Perambalur.' },
  { id: 'pudukkottai', name: 'Pudukkottai', slug: 'pudukkottai', region: 'Central', description: 'Heritage tank care, rural sports, and volunteer clinics across Pudukkottai.' },
  { id: 'ramanathapuram', name: 'Ramanathapuram', slug: 'ramanathapuram', region: 'South', description: 'Desalination access, Gulf of Mannar stewardship, and coastal youth initiatives.' },
  { id: 'ranipet', name: 'Ranipet', slug: 'ranipet', region: 'North', description: 'Water-quality monitoring, industrial safety awareness, and civic drives in Ranipet.' },
  { id: 'salem', name: 'Salem', slug: 'salem', region: 'West', description: 'Afforestation, maternal health camps, and foothill community news from Salem.' },
  { id: 'sivagangai', name: 'Sivagangai', slug: 'sivagangai', region: 'South', description: 'Traditional rainwater harvesting, village libraries, and community stories in Sivagangai.' },
  { id: 'tenkasi', name: 'Tenkasi', slug: 'tenkasi', region: 'South', description: 'Western Ghats watershed protection, eco-tourism care, and local reports from Tenkasi.' },
  { id: 'thanjavur', name: 'Thanjavur', slug: 'thanjavur', region: 'Delta', description: 'Cauvery delta solar irrigation, paddy cooperatives, and cultural volunteerism in Thanjavur.' },
  { id: 'theni', name: 'Theni', slug: 'theni', region: 'South', description: 'High-range health access, farm-to-market cooperatives, and valley ecology in Theni.' },
  { id: 'thoothukudi', name: 'Thoothukudi', slug: 'thoothukudi', region: 'South', description: 'Port-city greening, salt-pan family welfare, and coastal monitoring in Thoothukudi.' },
  { id: 'tiruchirappalli', name: 'Tiruchirappalli', slug: 'tiruchirappalli', region: 'Central', description: 'Blood donation networks, civic sanitation, and student volunteerism in Tiruchirappalli.' },
  { id: 'tirunelveli', name: 'Tirunelveli', slug: 'tirunelveli', region: 'South', description: 'Thamirabarani river care, youth coaching hubs, and rural journalism from Tirunelveli.' },
  { id: 'tirupathur', name: 'Tirupathur', slug: 'tirupathur', region: 'North', description: 'Hill-village clinics, tree plantation drives, and skill workshops in Tirupathur.' },
  { id: 'tiruppur', name: 'Tiruppur', slug: 'tiruppur', region: 'West', description: 'Clean textile water stewardship, worker crèches, and urban greening in Tiruppur.' },
  { id: 'tiruvallur', name: 'Tiruvallur', slug: 'tiruvallur', region: 'North', description: 'Lake bund reinforcement, peri-urban schools, and transit safety in Tiruvallur.' },
  { id: 'tiruvarur', name: 'Tiruvarur', slug: 'tiruvarur', region: 'Delta', description: 'Delta drainage desilting, heritage preservation, and cooperative clinics in Tiruvarur.' },
  { id: 'vellore', name: 'Vellore', slug: 'vellore', region: 'North', description: 'Palar basin restoration, college blood banks, and public health updates from Vellore.' },
];

export const OPERATIONAL_DISTRICTS: District[] = DISTRICTS.filter((d) => !d.isGeneral);
export const GENERAL_DISTRICT: District = DISTRICTS.find((d) => d.isGeneral)!;

export function getDistrictById(id: string): District | undefined {
  return DISTRICTS.find((d) => d.id === id);
}

export function getDistrictBySlug(slug: string): District | undefined {
  return DISTRICTS.find((d) => d.slug === slug);
}

export function getDistrictName(id: string): string {
  return getDistrictById(id)?.name ?? id;
}
