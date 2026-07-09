// ============================================
// CONNECTED BANKING SUMMIT - Type Definitions
// ============================================

export interface Speaker {
  id: string;
  name: string;
  title: string;
  company: string;
  photo: string;
  country: string;
  bio: string;
  social: {
    linkedin?: string;
    twitter?: string;
  };
  region: string;
  featured: boolean;
}

export interface Event {
  id: string;
  title: string;
  country: string;
  city: string;
  date: string;
  endDate: string;
  venue: string;
  theme: string;
  description: string;
  region: string;
  status: 'upcoming' | 'ongoing' | 'past';
  image: string;
  registrationOpen: boolean;
  capacity: number;
  registered: number;
}

export interface Sponsor {
  id: string;
  name: string;
  logo: string;
  domain: string;
  tier: 'gold' | 'silver' | 'bronze' | 'partner';
  website: string;
  description: string;
}

export interface Region {
  id: string;
  name: string;
  slug: string;
  country: string;
  city: string;
  description: string;
  tagline: string;
  heroImage: string;
  coordinates: { lat: number; lng: number };
  upcomingEvent?: Event;
  pastEvents: number;
  totalDelegates: number;
}

export interface Testimonial {
  id: string;
  quote: string;
  author: string;
  title: string;
  company: string;
  photo: string;
  companyLogo: string;
  region: string;
}

export interface GalleryItem {
  id: string;
  src: string;
  alt: string;
  category: 'conference' | 'networking' | 'venue' | 'speakers' | 'awards';
  event: string;
  width: number;
  height: number;
}

export interface FAQ {
  question: string;
  answer: string;
}

export interface AgendaItem {
  time: string;
  title: string;
  speaker?: string;
  description: string;
  type: 'keynote' | 'panel' | 'workshop' | 'break' | 'networking' | 'ceremony';
}

export interface NavLink {
  label: string;
  page: string;
  /** If set, clicking this link smooth-scrolls to the homepage section with this ID instead of navigating. */
  sectionId?: string;
}

export interface Stat {
  value: number;
  suffix: string;
  label: string;
}

export type PageName =
  | 'home'
  | 'about'
  | 'events'
  | 'regions'
  | 'sponsors'
  | 'speakers'
  | 'gallery'
  | 'contact'
  | 'register'
  | (string & {});

export type RegionSlug =
  | 'egypt'
  | 'kenya'
  | 'ethiopia'
  | 'ghana'
  | 'johannesburg'
  | 'muscat'
  | 'riyadh'
  | 'turkey';