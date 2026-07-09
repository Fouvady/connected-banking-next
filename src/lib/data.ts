// ============================================
// CONNECTED BANKING SUMMIT - Data Layer
// ============================================

import {
  Speaker, Event, Sponsor, Region, Testimonial, GalleryItem, FAQ, AgendaItem, Stat, NavLink
} from '@/types';

// ─── Navigation ───────────────────────────
export const navLinks: NavLink[] = [
  { label: 'Home', page: 'home', sectionId: 'hero' },
  { label: 'Events', page: 'events', sectionId: 'events' },
  { label: 'Regions', page: 'regions', sectionId: 'regions' },
  { label: 'Speakers', page: 'speakers', sectionId: 'speakers' },
  { label: 'Sponsors', page: 'sponsors', sectionId: 'sponsors' },
  { label: 'Gallery', page: 'gallery', sectionId: 'gallery' },
  { label: 'Contact', page: 'contact' },
];

// ─── Stats ────────────────────────────────
export const stats: Stat[] = [
  { value: 80, suffix: '+', label: 'Countries' },
  { value: 300, suffix: '+', label: 'Speakers' },
  { value: 5000, suffix: '+', label: 'Delegates' },
  { value: 200, suffix: '+', label: 'Sponsors' },
  { value: 150, suffix: '+', label: 'Partners' },
  { value: 50, suffix: '+', label: 'Events' },
];

// ─── Regions ──────────────────────────────
export const regions: Region[] = [
  {
    id: 'r1', name: 'Egypt', slug: 'egypt', country: 'Egypt', city: 'Cairo',
    description: 'Egypt stands at the crossroads of Africa and the Middle East, making it a pivotal hub for banking innovation. The Central Bank of Egypt has been a driving force behind digital transformation, pushing the nation toward a cashless future. With over 60 million mobile users and a rapidly growing fintech ecosystem, Cairo hosts the flagship Connected Banking Summit, drawing leaders from across MENA.',
    tagline: 'The Gateway to African Banking Innovation',
    heroImage: 'https://images.unsplash.com/photo-1572252009286-268acec5ca0a?w=1920&q=80',
    coordinates: { lat: 30.0444, lng: 31.2357 },
    upcomingEvent: {
      id: 'e1', title: 'Connected Banking Summit Egypt 2026', country: 'Egypt', city: 'Cairo',
      date: '2026-09-15', endDate: '2026-09-17', venue: 'The Nile Ritz-Carlton, Cairo',
      theme: 'Digital Transformation in African Banking: From Vision to Reality',
      description: 'Join 800+ banking leaders for the premier financial technology summit in North Africa.',
      region: 'egypt', status: 'upcoming',
      image: 'https://images.unsplash.com/photo-1572252009286-268acec5ca0a?w=800&q=80',
      registrationOpen: true, capacity: 800, registered: 542,
    },
    pastEvents: 4, totalDelegates: 3200,
  },
  {
    id: 'r2', name: 'Kenya', slug: 'kenya', country: 'Kenya', city: 'Nairobi',
    description: 'Nairobi is recognized as the Silicon Savannah — Africa\'s leading technology and innovation hub. Home to M-Pesa and a thriving mobile money ecosystem, Kenya has pioneered financial inclusion across the continent. The Connected Banking Summit Nairobi brings together East Africa\'s most influential bankers, fintech founders, and policymakers to shape the future of digital finance.',
    tagline: 'Silicon Savannah — Where Mobile Money Began',
    heroImage: 'https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?w=1920&q=80',
    coordinates: { lat: -1.2921, lng: 36.8219 },
    upcomingEvent: {
      id: 'e2', title: 'Connected Banking Summit Kenya 2026', country: 'Kenya', city: 'Nairobi',
      date: '2026-11-10', endDate: '2026-11-12', venue: 'KICC, Nairobi',
      theme: 'Mobile-First Banking: Scaling Financial Inclusion Across East Africa',
      description: 'East Africa\'s definitive banking technology conference returns to Nairobi.',
      region: 'kenya', status: 'upcoming',
      image: 'https://images.unsplash.com/photo-1489749798305-4fea3ae63d43?w=800&q=80',
      registrationOpen: true, capacity: 600, registered: 387,
    },
    pastEvents: 3, totalDelegates: 2100,
  },
  {
    id: 'r3', name: 'Ethiopia', slug: 'ethiopia', country: 'Ethiopia', city: 'Addis Ababa',
    description: 'Ethiopia is undergoing an unprecedented economic transformation, with banking sector reforms opening new frontiers for investment and innovation. As Africa\'s second most populous nation embarks on its digital banking journey, Addis Ababa emerges as a critical market for financial technology adoption and cross-border banking partnerships.',
    tagline: 'Africa\'s Next Banking Frontier',
    heroImage: 'https://images.unsplash.com/photo-1523805009345-7448845a9e53?w=1920&q=80',
    coordinates: { lat: 9.0222, lng: 38.7469 },
    upcomingEvent: {
      id: 'e3', title: 'Connected Banking Summit Ethiopia 2026', country: 'Ethiopia', city: 'Addis Ababa',
      date: '2026-12-05', endDate: '2026-12-07', venue: 'Sheraton Addis, Skylight Hotel',
      theme: 'Banking Reforms and Digital Inclusion: The Ethiopian Opportunity',
      description: 'Explore Ethiopia\'s emerging banking landscape at this landmark summit.',
      region: 'ethiopia', status: 'upcoming',
      image: 'https://images.unsplash.com/photo-1523805009345-7448845a9e53?w=800&q=80',
      registrationOpen: true, capacity: 500, registered: 231,
    },
    pastEvents: 1, totalDelegates: 600,
  },
  {
    id: 'r4', name: 'Ghana', slug: 'ghana', country: 'Ghana', city: 'Accra',
    description: 'Ghana has established itself as West Africa\'s most stable and progressive banking market. With a robust regulatory framework led by the Bank of Ghana and a rapidly expanding digital payments ecosystem, Accra serves as a strategic gateway for banking innovation across West Africa. The summit brings together regional banking leaders to discuss interoperability, digital currencies, and financial inclusion.',
    tagline: 'West Africa\'s Banking Capital',
    heroImage: 'https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?w=1920&q=80',
    coordinates: { lat: 5.6037, lng: -0.1870 },
    upcomingEvent: {
      id: 'e4', title: 'Connected Banking Summit Ghana 2026', country: 'Ghana', city: 'Accra',
      date: '2026-03-18', endDate: '2026-03-20', venue: 'Kempinski Hotel, Accra',
      theme: 'Cross-Border Payments and Digital Banking in West Africa',
      description: 'The premier West African banking technology summit.',
      region: 'ghana', status: 'upcoming',
      image: 'https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?w=800&q=80',
      registrationOpen: true, capacity: 500, registered: 156,
    },
    pastEvents: 2, totalDelegates: 1400,
  },
  {
    id: 'r5', name: 'South Africa', slug: 'johannesburg', country: 'South Africa', city: 'Johannesburg',
    description: 'Johannesburg is the financial capital of Africa, home to the continent\'s largest banking institutions and most sophisticated financial markets. South Africa\'s banking sector leads the continent in digital transformation, open banking initiatives, and fintech investment. The Connected Banking Summit Johannesburg is the flagship event for Southern Africa\'s financial elite.',
    tagline: 'Africa\'s Financial Powerhouse',
    heroImage: 'https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=1920&q=80',
    coordinates: { lat: -26.2041, lng: 28.0473 },
    upcomingEvent: {
      id: 'e5', title: 'Connected Banking Summit South Africa 2026', country: 'South Africa', city: 'Johannesburg',
      date: '2026-10-20', endDate: '2026-10-22', venue: 'Sandton Convention Centre, Johannesburg',
      theme: 'Open Banking and the Future of African Financial Services',
      description: 'Southern Africa\'s most prestigious banking technology summit.',
      region: 'johannesburg', status: 'upcoming',
      image: 'https://images.unsplash.com/photo-1580060839134-75a5edca2e99?w=800&q=80',
      registrationOpen: true, capacity: 700, registered: 489,
    },
    pastEvents: 5, totalDelegates: 4500,
  },
  {
    id: 'r6', name: 'Oman', slug: 'muscat', country: 'Oman', city: 'Muscat',
    description: 'Muscat represents the emerging opportunities in GCC banking, with Oman\'s Central Bank driving forward-thinking regulations that promote digital banking and fintech innovation. The Sultanate\'s strategic location and ambitious Vision 2040 economic plan make it a compelling destination for banking technology investment and partnership.',
    tagline: 'The Rising Star of GCC Banking',
    heroImage: 'https://images.unsplash.com/photo-1580674684081-7617fbf3d745?w=1920&q=80',
    coordinates: { lat: 23.5880, lng: 58.3829 },
    upcomingEvent: {
      id: 'e6', title: 'Connected Banking Summit Oman 2026', country: 'Oman', city: 'Muscat',
      date: '2026-02-10', endDate: '2026-02-12', venue: 'Shangri-La Barr Al Jissah, Muscat',
      theme: 'Vision 2040: Digital Banking and Financial Innovation in the GCC',
      description: 'Explore Oman\'s rapidly evolving banking landscape.',
      region: 'muscat', status: 'upcoming',
      image: 'https://images.unsplash.com/photo-1580674684081-7617fbf3d745?w=800&q=80',
      registrationOpen: true, capacity: 400, registered: 134,
    },
    pastEvents: 1, totalDelegates: 500,
  },
  {
    id: 'r7', name: 'Saudi Arabia', slug: 'riyadh', country: 'Saudi Arabia', city: 'Riyadh',
    description: 'Riyadh is the epicenter of Saudi Arabia\'s ambitious Vision 2030 transformation, with the banking sector at the forefront of digital innovation. The Saudi Central Bank (SAMA) has championed open banking, digital currencies, and fintech sandbox initiatives that are reshaping the Kingdom\'s financial landscape. As the largest economy in the Middle East, Saudi Arabia is a must-attend market for global banking technology.',
    tagline: 'Vision 2030 — The Future of Middle East Banking',
    heroImage: 'https://images.unsplash.com/photo-1597659840241-37e2b9c2f55f?w=1920&q=80',
    coordinates: { lat: 24.7136, lng: 46.6753 },
    upcomingEvent: {
      id: 'e7', title: 'Connected Banking Summit Saudi Arabia 2026', country: 'Saudi Arabia', city: 'Riyadh',
      date: '2026-11-25', endDate: '2026-11-27', venue: 'Riyadh International Convention & Exhibition Center',
      theme: 'Open Banking, Digital Currencies, and Vision 2030',
      description: 'The Kingdom\'s premier banking technology and innovation summit.',
      region: 'riyadh', status: 'upcoming',
      image: 'https://images.unsplash.com/photo-1597659840241-37e2b9c2f55f?w=800&q=80',
      registrationOpen: true, capacity: 900, registered: 678,
    },
    pastEvents: 3, totalDelegates: 3800,
  },
  {
    id: 'r8', name: 'Turkey', slug: 'turkey', country: 'Turkey', city: 'Istanbul',
    description: 'Istanbul straddles two continents and serves as the bridge between European and Middle Eastern banking markets. Turkey\'s banking sector is one of the most technologically advanced in the region, with high mobile banking penetration and a vibrant fintech ecosystem. The Connected Banking Summit Istanbul offers a unique East-meets-West perspective on the future of financial services.',
    tagline: 'Where Europe Meets the Middle East in Banking',
    heroImage: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=1920&q=80',
    coordinates: { lat: 41.0082, lng: 28.9784 },
    upcomingEvent: {
      id: 'e8', title: 'Connected Banking Summit Turkey 2026', country: 'Turkey', city: 'Istanbul',
      date: '2026-04-15', endDate: '2026-04-17', venue: 'Istanbul Convention Center',
      theme: 'Cross-Continental Banking: Bridging Europe, Middle East & Beyond',
      description: 'The definitive cross-continental banking technology summit.',
      region: 'turkey', status: 'upcoming',
      image: 'https://images.unsplash.com/photo-1524231757912-21f4fe3a7200?w=800&q=80',
      registrationOpen: true, capacity: 650, registered: 312,
    },
    pastEvents: 2, totalDelegates: 1800,
  },
];

// ─── Events ───────────────────────────────
export const events: Event[] = regions
  .map((r) => r.upcomingEvent)
  .filter((e): e is Event => e !== undefined)
  .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

// ─── Speakers ─────────────────────────────
export const speakers: Speaker[] = [
  {
    id: 's1', name: 'Dr. Amina Hassan', title: 'Governor', company: 'Central Bank of Egypt',
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80',
    country: 'Egypt', region: 'egypt', featured: true,
    bio: 'Leading Egypt\'s digital banking transformation with over 25 years in monetary policy and financial regulation.',
    social: { linkedin: '#', twitter: '#' },
  },
  {
    id: 's2', name: 'James Mwangi', title: 'CEO & Managing Director', company: 'Equity Group Holdings',
    photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80',
    country: 'Kenya', region: 'kenya', featured: true,
    bio: 'Visionary banking leader who transformed Equity Bank into one of Africa\'s largest banking groups.',
    social: { linkedin: '#', twitter: '#' },
  },
  {
    id: 's3', name: 'Fatima Al-Rashid', title: 'Deputy Governor', company: 'Saudi Central Bank (SAMA)',
    photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80',
    country: 'Saudi Arabia', region: 'riyadh', featured: true,
    bio: 'Architect of Saudi Arabia\'s open banking framework and Vision 2030 financial sector reforms.',
    social: { linkedin: '#' },
  },
  {
    id: 's4', name: 'Kofi Appiah', title: 'CEO', company: 'Fidelity Bank Ghana',
    photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&q=80',
    country: 'Ghana', region: 'ghana', featured: true,
    bio: 'Pioneering digital banking solutions for West Africa\'s unbanked populations.',
    social: { linkedin: '#', twitter: '#' },
  },
  {
    id: 's5', name: 'Elif Yılmaz', title: 'CEO', company: 'Türkiye İş Bankası',
    photo: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=400&q=80',
    country: 'Turkey', region: 'turkey', featured: true,
    bio: 'Turkey\'s most influential banking executive, driving innovation in cross-border payments.',
    social: { linkedin: '#' },
  },
  {
    id: 's6', name: 'Dr. Daniel Mokonyama', title: 'Chief Digital Officer', company: 'Standard Bank Group',
    photo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&q=80',
    country: 'South Africa', region: 'johannesburg', featured: true,
    bio: 'Leading Africa\'s largest banking group through its most ambitious digital transformation.',
    social: { linkedin: '#', twitter: '#' },
  },
  {
    id: 's7', name: 'Sara Al-Balushi', title: 'Head of Digital Banking', company: 'Bank Dhofar',
    photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80',
    country: 'Oman', region: 'muscat', featured: true,
    bio: 'Championing Oman\'s digital banking ecosystem and Vision 2040 financial inclusion goals.',
    social: { linkedin: '#' },
  },
  {
    id: 's8', name: 'Dr. Eyob Tesfaye', title: 'Vice Governor', company: 'National Bank of Ethiopia',
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&q=80',
    country: 'Ethiopia', region: 'ethiopia', featured: true,
    bio: 'Spearheading Ethiopia\'s banking sector modernization and financial inclusion reforms.',
    social: { linkedin: '#' },
  },
  {
    id: 's9', name: 'Amina Jallow', title: 'CTO', company: 'Ecobank Transnational',
    photo: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&q=80',
    country: 'Senegal', region: 'ghana', featured: false,
    bio: 'Building pan-African banking technology infrastructure across 33 countries.',
    social: { linkedin: '#', twitter: '#' },
  },
  {
    id: 's10', name: 'Mohamed Al-Fayed', title: 'CEO', company: 'Arab Banking Corporation',
    photo: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&q=80',
    country: 'Bahrain', region: 'riyadh', featured: false,
    bio: 'Three decades of experience in Middle Eastern and international banking.',
    social: { linkedin: '#' },
  },
  {
    id: 's11', name: 'Njeri Kariuki', title: 'Founder & CEO', company: 'Lelapa AI',
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&q=80',
    country: 'Kenya', region: 'kenya', featured: false,
    bio: 'AI pioneer transforming credit scoring and lending across emerging markets.',
    social: { linkedin: '#', twitter: '#' },
  },
  {
    id: 's12', name: 'Ahmed Khalil', title: 'Group Head of Innovation', company: 'QNB Group',
    photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&q=80',
    country: 'Qatar', region: 'riyadh', featured: false,
    bio: 'Leading innovation across one of the Middle East\'s largest banking groups.',
    social: { linkedin: '#' },
  },
];

// ─── Sponsors ─────────────────────────────
export const sponsors: Sponsor[] = [
  { id: 'sp1', name: 'Standard Chartered', logo: '', tier: 'gold', website: '#', description: 'Global banking partner' },
  { id: 'sp2', name: 'Mastercard', logo: '', tier: 'gold', website: '#', description: 'Payment technology leader' },
  { id: 'sp3', name: 'SWIFT', logo: '', tier: 'gold', website: '#', description: 'Global financial messaging' },
  { id: 'sp4', name: 'Visa', logo: '', tier: 'gold', website: '#', description: 'Digital payments pioneer' },
  { id: 'sp5', name: 'Oracle Financial Services', logo: '', tier: 'silver', website: '#', description: 'Banking technology solutions' },
  { id: 'sp6', name: 'SAP', logo: '', tier: 'silver', website: '#', description: 'Enterprise software' },
  { id: 'sp7', name: 'Microsoft', logo: '', tier: 'silver', website: '#', description: 'Cloud and AI solutions' },
  { id: 'sp8', name: 'IBM', logo: '', tier: 'silver', website: '#', description: 'Technology and consulting' },
  { id: 'sp9', name: 'FIS', logo: '', tier: 'silver', website: '#', description: 'Financial technology' },
  { id: 'sp10', name: 'Temenos', logo: '', tier: 'silver', website: '#', description: 'Banking software' },
  { id: 'sp11', name: 'AWS', logo: '', tier: 'bronze', website: '#', description: 'Cloud infrastructure' },
  { id: 'sp12', name: 'Google Cloud', logo: '', tier: 'bronze', website: '#', description: 'Cloud and data' },
  { id: 'sp13', name: 'Deloitte', logo: '', tier: 'bronze', website: '#', description: 'Consulting and advisory' },
  { id: 'sp14', name: 'PwC', logo: '', tier: 'bronze', website: '#', description: 'Professional services' },
  { id: 'sp15', name: 'EY', logo: '', tier: 'bronze', website: '#', description: 'Advisory services' },
  { id: 'sp16', name: 'Accenture', logo: '', tier: 'bronze', website: '#', description: 'Technology services' },
  { id: 'sp17', name: 'Flutterwave', logo: '', tier: 'partner', website: '#', description: 'African payments' },
  { id: 'sp18', name: 'M-Pesa', logo: '', tier: 'partner', website: '#', description: 'Mobile money' },
  { id: 'sp19', name: 'Paystack', logo: '', tier: 'partner', website: '#', description: 'Payments infrastructure' },
  { id: 'sp20', name: 'Cellulant', logo: '', tier: 'partner', website: '#', description: 'Digital payments' },
];

// ─── Testimonials ─────────────────────────
export const testimonials: Testimonial[] = [
  {
    id: 't1',
    quote: 'The Connected Banking Summit has become the most important gathering for banking leaders in Africa and the Middle East. The quality of discourse and networking is unmatched.',
    author: 'H.E. Tarek Amer', title: 'Former Governor', company: 'Central Bank of Egypt',
    photo: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=200&q=80',
    companyLogo: '', region: 'egypt',
  },
  {
    id: 't2',
    quote: 'This summit consistently delivers the most insightful conversations about the future of banking in emerging markets. It\'s a must-attend event.',
    author: 'Dr. Patrick Njoroge', title: 'Former Governor', company: 'Central Bank of Kenya',
    photo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&q=80',
    companyLogo: '', region: 'kenya',
  },
  {
    id: 't3',
    quote: 'The networking opportunities at the Connected Banking Summit led to three major partnerships for our organization. The ROI is extraordinary.',
    author: 'Sarah Al-Harbi', title: 'CEO', company: 'Riyadh Bank Digital',
    photo: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=200&q=80',
    companyLogo: '', region: 'riyadh',
  },
  {
    id: 't4',
    quote: 'No other event brings together the caliber of banking executives, regulators, and fintech innovators that the Connected Banking Summit does.',
    author: 'Michael Andrews', title: 'Group CEO', company: 'ABSA Group',
    photo: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&q=80',
    companyLogo: '', region: 'johannesburg',
  },
];

// ─── Gallery ──────────────────────────────
export const galleryItems: GalleryItem[] = [
  { id: 'g1', src: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&q=80', alt: 'Conference Keynote Stage', category: 'conference', event: 'Egypt 2026', width: 4, height: 3 },
  { id: 'g2', src: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800&q=80', alt: 'Networking Session', category: 'networking', event: 'Kenya 2026', width: 3, height: 4 },
  { id: 'g3', src: 'https://images.unsplash.com/photo-1505236858219-8359eb29e329?w=800&q=80', alt: 'Luxury Venue', category: 'venue', event: 'Saudi Arabia 2026', width: 4, height: 3 },
  { id: 'g4', src: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800&q=80', alt: 'Panel Discussion', category: 'speakers', event: 'South Africa 2026', width: 4, height: 3 },
  { id: 'g5', src: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=800&q=80', alt: 'Awards Ceremony', category: 'awards', event: 'Egypt 2026', width: 3, height: 4 },
  { id: 'g6', src: 'https://images.unsplash.com/photo-1560439514-4e9645039924?w=800&q=80', alt: 'Workshop Session', category: 'conference', event: 'Turkey 2026', width: 4, height: 3 },
  { id: 'g7', src: 'https://images.unsplash.com/photo-1591115765373-5207764f72e7?w=800&q=80', alt: 'Exhibition Hall', category: 'venue', event: 'Kenya 2026', width: 4, height: 3 },
  { id: 'g8', src: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=800&q=80', alt: 'Executive Roundtable', category: 'networking', event: 'Saudi Arabia 2026', width: 4, height: 3 },
  { id: 'g9', src: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800&q=80', alt: 'Keynote Speaker', category: 'speakers', event: 'Egypt 2026', width: 3, height: 4 },
  { id: 'g10', src: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800&q=80', alt: 'Team Collaboration', category: 'networking', event: 'South Africa 2026', width: 4, height: 3 },
  { id: 'g11', src: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&q=80', alt: 'Event Entrance', category: 'venue', event: 'Ghana 2026', width: 4, height: 3 },
  { id: 'g12', src: 'https://images.unsplash.com/photo-1587825140708-dfaf18c4b138?w=800&q=80', alt: 'Award Presentation', category: 'awards', event: 'Turkey 2026', width: 3, height: 4 },
];

// ─── Agenda (Template for regions) ────────
export const defaultAgenda: AgendaItem[] = [
  { time: '08:00', title: 'Registration & Networking Breakfast', description: 'Welcome coffee and badge collection', type: 'networking' },
  { time: '09:00', title: 'Opening Ceremony & Keynote Address', description: 'Vision for the future of connected banking', speaker: 'Summit Chair', type: 'keynote' },
  { time: '09:45', title: 'Panel: Central Bank Digital Currencies in Africa & MENA', description: 'Exploring CBDC implementations and cross-border implications', type: 'panel' },
  { time: '10:45', title: 'Coffee Break & Exhibition Visit', description: 'Network with sponsors and explore solutions', type: 'break' },
  { time: '11:15', title: 'Keynote: Open Banking — Lessons from Global Pioneers', description: 'How open banking is reshaping financial services', type: 'keynote' },
  { time: '12:00', title: 'Panel: Digital Lending & Financial Inclusion', description: 'Innovative approaches to reaching the unbanked', type: 'panel' },
  { time: '13:00', title: 'Lunch & Networking', description: 'Sit-down lunch with themed roundtables', type: 'break' },
  { time: '14:30', title: 'Workshop: Building Resilient Payment Infrastructure', description: 'Hands-on session on payment system architecture', type: 'workshop' },
  { time: '15:30', title: 'Panel: AI & Machine Learning in Banking', description: 'Practical applications and ethical considerations', type: 'panel' },
  { time: '16:30', title: 'Fireside Chat: The Future of Cross-Border Payments', description: 'Reducing friction in international transactions', type: 'keynote' },
  { time: '17:15', title: 'Closing Remarks & Awards Ceremony', description: 'Recognition of excellence in banking innovation', type: 'ceremony' },
  { time: '18:30', title: 'Gala Dinner & Networking Evening', description: 'Premium networking dinner with entertainment', type: 'networking' },
];

// ─── FAQ ──────────────────────────────────
export const defaultFAQ: FAQ[] = [
  { question: 'Who attends the Connected Banking Summit?', answer: 'The summit brings together C-suite executives, central bank governors, fintech founders, regulators, and banking technology leaders from across Africa and the Middle East.' },
  { question: 'How can I register for an event?', answer: 'You can register through our website by selecting your preferred event and completing the registration form. Early bird discounts are available for registrations made 60+ days before the event.' },
  { question: 'Are there sponsorship opportunities available?', answer: 'Yes, we offer Gold, Silver, Bronze, and Partner sponsorship packages. Each package includes exhibition space, speaking opportunities, branding, and networking access. Contact our partnerships team for details.' },
  { question: 'What is the dress code?', answer: 'Business formal for all conference sessions. The gala dinner is black tie optional.' },
  { question: 'Is accommodation included in the registration fee?', answer: 'Accommodation is not included, but we have negotiated preferential rates with partner hotels near each venue. Details are provided upon registration.' },
  { question: 'Can I get a refund if I cannot attend?', answer: 'Full refunds are available up to 30 days before the event. A 50% refund is available up to 14 days before. Transfers to colleagues are permitted at any time at no extra charge.' },
  { question: 'Do you offer group discounts?', answer: 'Yes, organizations registering 5 or more delegates receive a 15% discount. For groups of 10+, please contact us for custom pricing.' },
  { question: 'Is there a virtual attendance option?', answer: 'Select sessions are live-streamed for virtual attendees. Virtual tickets provide access to the digital platform including on-demand session recordings for 90 days post-event.' },
];