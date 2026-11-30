import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const { mapPlace } = await import('./google-reviews');

const review = (name: string, rating: number, text = 'Great school') => ({
  rating,
  text: { text },
  authorAttribution: { displayName: name },
});

describe('mapPlace', () => {
  it('übernimmt Schnitt, Anzahl und Bewertungen ab vier Sternen', () => {
    const result = mapPlace({
      rating: 4.8,
      userRatingCount: 120,
      googleMapsUri: 'https://maps.google.com/?cid=1',
      reviews: [review('A', 5), review('B', 4), review('C', 2), review('D', 5), review('E', 5, ' ')],
    });
    expect(result?.count).toBe(120);
    expect(result?.reviews.map((r) => r.name)).toEqual(['A', 'B', 'D']);
  });

  it('gibt null zurück, wenn zu wenige Bewertungen bleiben', () => {
    expect(mapPlace({ rating: 5, userRatingCount: 2, reviews: [review('A', 5), review('B', 5)] })).toBeNull();
  });
});
