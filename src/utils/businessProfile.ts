// Single source of truth for business identity (NAP) and local SEO.
// Keep this in sync with your Google Business Profile and all directory listings.
export const BUSINESS_PROFILE = {
  name: 'LeadClose AI',
  legalName: 'LeadClose AI, Inc.',
  url: 'https://leadclose.ai',
  logo: 'https://leadclose.ai/logo.png',
  description:
    'AI-powered sales automation platform for B2B sales teams. NVIDIA-powered lead scoring, personalized outreach, and real-time deal coaching.',
  email: 'support@leadclose.ai',
  salesEmail: 'sales@leadclose.ai',
  phone: '+1-415-555-0134',
  phoneDisplay: '(415) 555-0134',
  address: {
    street: '535 Mission Street, Suite 1400',
    city: 'San Francisco',
    state: 'CA',
    postalCode: '94105',
    country: 'US',
  },
  geo: {
    latitude: 37.7893,
    longitude: -122.3967,
  },
  openingHours: 'Mo-Fr 09:00-18:00',
  priceRange: '$$',
  socialProfiles: [
    'https://twitter.com/leadcloseai',
    'https://linkedin.com/company/leadcloseai',
    'https://www.facebook.com/leadcloseai',
  ],
  serviceAreas: [
    'San Francisco Bay Area',
    'New York City',
    'Austin',
    'Chicago',
    'Seattle',
    'Remote / Worldwide',
  ],
  /** Escaped phone/address strings safe for embedding in HTML attributes and JSON-LD. */
  encoded: {
    phone: encodeURIComponent('+1-415-555-0134'),
  },
} as const;

export const FULL_STREET_ADDRESS = `${BUSINESS_PROFILE.address.street}, ${BUSINESS_PROFILE.address.city}, ${BUSINESS_PROFILE.address.state} ${BUSINESS_PROFILE.address.postalCode}`;

export function localBusinessJsonLd(): Record<string, unknown> {
  const { address, geo } = BUSINESS_PROFILE;
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': `${BUSINESS_PROFILE.url}/#localbusiness`,
    name: BUSINESS_PROFILE.name,
    legalName: BUSINESS_PROFILE.legalName,
    url: BUSINESS_PROFILE.url,
    logo: BUSINESS_PROFILE.logo,
    image: BUSINESS_PROFILE.logo,
    description: BUSINESS_PROFILE.description,
    email: BUSINESS_PROFILE.email,
    telephone: BUSINESS_PROFILE.phone,
    priceRange: BUSINESS_PROFILE.priceRange,
    address: {
      '@type': 'PostalAddress',
      streetAddress: address.street,
      addressLocality: address.city,
      addressRegion: address.state,
      postalCode: address.postalCode,
      addressCountry: address.country,
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: geo.latitude,
      longitude: geo.longitude,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
        opens: '09:00',
        closes: '18:00',
      },
    ],
    areaServed: BUSINESS_PROFILE.serviceAreas.map((area) => ({
      '@type': 'Place',
      name: area,
    })),
    sameAs: BUSINESS_PROFILE.socialProfiles,
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'customer service',
        email: BUSINESS_PROFILE.email,
        telephone: BUSINESS_PROFILE.phone,
        availableLanguage: ['English'],
      },
      {
        '@type': 'ContactPoint',
        contactType: 'sales',
        email: BUSINESS_PROFILE.salesEmail,
        telephone: BUSINESS_PROFILE.phone,
        availableLanguage: ['English'],
      },
    ],
  };
}
