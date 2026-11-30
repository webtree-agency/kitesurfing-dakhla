/**
 * Bewertungen direkt aus dem Google-Unternehmensprofil (Places API New).
 * Ohne GOOGLE_PLACES_API_KEY oder GOOGLE_PLACE_ID → null, die Seite zeigt dann die CMS-Bewertungen.
 */
import 'server-only';

import type { TestimonialItem } from './testimonials';

export interface GoogleReviews {
  rating: number;
  count: number;
  url: string;
  reviews: TestimonialItem[];
}

interface PlaceResponse {
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  reviews?: {
    rating?: number;
    text?: { text?: string };
    originalText?: { text?: string };
    authorAttribution?: { displayName?: string };
  }[];
}

// Einmal am Tag: Place Details mit Bewertungen ist bis 1'000 Abrufe im Monat gratis.
const ONE_DAY = 60 * 60 * 24;
const MIN_REVIEWS = 3;

export function mapPlace(place: PlaceResponse): GoogleReviews | null {
  const reviews = (place.reviews ?? [])
    .map((review) => ({
      name: review.authorAttribution?.displayName?.trim() ?? '',
      text: (review.text?.text ?? review.originalText?.text ?? '').trim(),
      rating: Math.round(review.rating ?? 0),
    }))
    .filter((review) => review.name && review.text && review.rating >= 4);

  if (!place.rating || !place.userRatingCount || reviews.length < MIN_REVIEWS) return null;

  return {
    rating: place.rating,
    count: place.userRatingCount,
    url: place.googleMapsUri ?? '',
    reviews,
  };
}

export async function getGoogleReviews(): Promise<GoogleReviews | null> {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;
  if (!key || !placeId) return null;

  try {
    const response = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}?languageCode=en`,
      {
        headers: {
          'X-Goog-Api-Key': key,
          'X-Goog-FieldMask': 'rating,userRatingCount,googleMapsUri,reviews',
        },
        next: { revalidate: ONE_DAY },
      },
    );
    if (!response.ok) return null;
    return mapPlace((await response.json()) as PlaceResponse);
  } catch {
    return null;
  }
}
