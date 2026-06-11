export interface ImageResult {
  imageUrl: string | null;
  thumbnailUrl: string | null;
  photographer: string | null;
  photographerUrl: string | null;
  source: string | null; // e.g. 'unsplash'
  altText: string | null;
}

export interface NewsletterState {
  topic: string;
  docs: any[];
  draft: string;
  hallucinationScore: number;
  approved: boolean;
  // Optional image attached to this topic's draft
  image?: ImageResult | null;
}
