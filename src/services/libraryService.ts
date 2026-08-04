import type { Book, Genre } from '../types';

// We use import.meta.glob to statically scan all PDFs in the LIBROS folder at build time.
// Since the LIBROS folder is in the root directory (outside src), Vite needs to process it.
const pdfModules = import.meta.glob('/LIBROS/**/*.pdf', { query: '?url', import: 'default', eager: true });

export function getLibraryData() {
  const books: Book[] = [];
  const genreMap = new Map<string, number>();

  for (const path in pdfModules) {
    // path example: /LIBROS/Programacion/React.pdf
    const parts = path.split('/');
    if (parts.length >= 4) {
      const genre = parts[2];
      const filename = parts[parts.length - 1];
      const title = filename.replace('.pdf', '').replace(/_/g, ' ');
      const id = `${genre}-${title}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      
      const bookUrl = pdfModules[path] as string;
      
      books.push({
        id,
        title,
        genre,
        path: bookUrl,
      });

      genreMap.set(genre, (genreMap.get(genre) || 0) + 1);
    }
  }

  const genres: Genre[] = Array.from(genreMap.entries()).map(([name, booksCount]) => ({
    name,
    booksCount,
  })).sort((a, b) => a.name.localeCompare(b.name));

  return { books, genres };
}

export function getBooksByGenre(genre: string): Book[] {
  const { books } = getLibraryData();
  return books.filter(b => b.genre.toLowerCase() === genre.toLowerCase());
}

export function getBookById(id: string): Book | undefined {
  const { books } = getLibraryData();
  return books.find(b => b.id === id);
}
