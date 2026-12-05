# Local SEO Setup Guide — LeadClose AI

## What was added

1. **LocalBusiness structured data (JSON-LD)** in `landing.html`
   - Type: `ProfessionalService` (more accurate than a storefront type for a B2B SaaS)
   - Includes name, address, phone, geo coordinates, opening hours, service areas, social profiles, and contact points.
2. **Geo meta tags** in `landing.html` (`geo.region`, `geo.placename`, `geo.position`, `ICBM`).
3. **Visible NAP block in the footer** with schema.org microdata, so the name, address, and phone appear in machine-readable form on every page load.
4. **"Areas We Serve" footer section** with location-specific service text.
5. **Single source of truth** in `src/utils/businessProfile.ts` for use in any React components that need NAP data.

## CRITICAL: Update the placeholder NAP values

The address, phone, and coordinates currently in the code are **placeholders**. Before launch, replace them everywhere they appear with your real business details:

- `landing.html` — LocalBusiness JSON-LD block, geo meta tags, footer NAP block
- `src/utils/businessProfile.ts` — the `BUSINESS_PROFILE` object

Search for `555-0134` and `535 Mission Street` to find every spot. The values must be **identical in every place** — this is the whole point of NAP consistency.

## Google Business Profile integration

1. **Create / claim your profile** at https://business.google.com
   - Business name: exactly `LeadClose AI` (no taglines, no keyword stuffing)
   - Address: your real registered address (or a verified service-area business if fully remote — check "I deliver goods and services to my customers" instead of entering an address)
   - Phone: the same number used in the footer, in the same format
   - Website: `https://leadclose.ai`
   - Category: primary "Software Company" or "Marketing Agency"; secondary: "Sales Automation Service"
2. **Verify the listing** (postcard, phone, or video verification depending on what Google offers).
3. **Service areas**: add the same cities used in the "Areas We Serve" footer section — San Francisco, New York, Austin, Chicago, Seattle — so the GBP and site agree.
4. **Business hours**: enter the same Mon–Fri 9:00–18:00 PT hours that appear in the schema.
5. **Add photos, a description (750 chars), and start collecting reviews.** Aim for a steady trickle of reviews rather than a burst — respond to all of them.
6. **Add UTM-tagged links** to your website button (`?utm_source=gbp`) so you can measure how much traffic and how many leads the profile drives.
7. **Google Search Console**: verify `leadclose.ai` and submit a sitemap after launch.

## Keeping NAP consistent

The single rule: **name, address, and phone must be character-for-character identical** across:

- The website footer and structured data
- Google Business Profile
- All directories and social listings (LinkedIn, Crunchbase, Yelp, industry directories)
- Email signatures and invoices

Any mismatch (e.g. "St." vs "Street", a space in the zip code) splits trust signals between listings and weakens local ranking. The `src/utils/businessProfile.ts` file exists so React code never hardcodes these values separately.

## Local content ideas (later)

- City landing pages (e.g. `/sales-automation-san-francisco/`) if you pursue a specific metro
- Local case studies or customer stories
- Embedded map + GBP reviews widget on the contact section
