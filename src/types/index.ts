export interface Book {
  id: string;
  title: string;
  genre: string;
  path: string; // The URL to the PDF file
  author?: string;
  pages?: number;
  coverDataUrl?: string; // Cache the generated cover image
}

export interface Genre {
  name: string;
  booksCount: number;
}
