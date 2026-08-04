import { useState, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { getBooksByGenre } from '../services/libraryService';
import PDFCover from '../components/library/PDFCover';
import TopBar from '../components/layout/TopBar';
import { ArrowLeft, Search, SlidersHorizontal } from 'lucide-react';
import { motion } from 'framer-motion';

export default function GenreView() {
  const { genre } = useParams();
  const navigate = useNavigate();
  const allBooks = getBooksByGenre(genre || '');

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'alpha' | 'alpha-reverse'>('alpha');

  const filteredBooks = useMemo(() => {
    let result = allBooks;
    if (searchQuery.trim() !== '') {
      result = result.filter(b => b.title.toLowerCase().includes(searchQuery.toLowerCase()));
    }
    
    if (sortBy === 'alpha') {
      result = [...result].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sortBy === 'alpha-reverse') {
      result = [...result].sort((a, b) => b.title.localeCompare(a.title));
    }
    return result;
  }, [allBooks, searchQuery, sortBy]);

  return (
    <div className="min-h-screen pt-16 pb-12 px-4 sm:px-8 max-w-5xl mx-auto text-neutral-900 dark:text-neutral-100">
      <TopBar />

      <header className="mb-12">
        <button 
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors mb-6"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>Volver</span>
        </button>
        <div className="flex flex-col gap-6 md:flex-row md:items-end justify-between">
          <div>
            <h1 className="text-3xl sm:text-4xl font-medium tracking-tight m-0 capitalize text-neutral-900 dark:text-neutral-100">{genre}</h1>
            <p className="text-neutral-500 mt-2">{filteredBooks.length} libros disponibles</p>
          </div>
          
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input 
                type="text" 
                placeholder="Buscar libro..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 rounded-full border border-white/40 dark:border-white/10 bg-white/40 dark:bg-black/30 backdrop-blur-md text-sm focus:outline-none focus:ring-2 focus:ring-white/40 dark:focus:ring-white/10 transition-all w-full text-neutral-900 dark:text-neutral-100 placeholder-neutral-500"
              />
            </div>
            
            <div className="relative group w-full sm:w-auto">
              <button className="w-full sm:w-auto h-[38px] px-4 rounded-full border border-white/40 dark:border-white/10 bg-white/40 dark:bg-black/30 backdrop-blur-md flex items-center justify-center gap-2 hover:bg-white/60 dark:hover:bg-black/50 transition-colors text-sm font-medium text-neutral-700 dark:text-neutral-300">
                <SlidersHorizontal className="w-4 h-4" />
                Ordenar
              </button>
              <div className="absolute left-0 top-full mt-2 w-full sm:w-48 bg-white/80 dark:bg-black/60 backdrop-blur-md rounded-xl shadow-lg border border-white/40 dark:border-white/10 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20 overflow-hidden">
                <button onClick={() => setSortBy('alpha')} className={`w-full text-left px-4 py-3 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors ${sortBy === 'alpha' ? 'font-semibold text-neutral-900 dark:text-neutral-100' : 'text-neutral-600 dark:text-neutral-400'}`}>A - Z</button>
                <button onClick={() => setSortBy('alpha-reverse')} className={`w-full text-left px-4 py-3 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors ${sortBy === 'alpha-reverse' ? 'font-semibold text-neutral-900 dark:text-neutral-100' : 'text-neutral-600 dark:text-neutral-400'}`}>Z - A</button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main>
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-x-6 gap-y-10">
          {filteredBooks.map((book, i) => (
            <Link key={book.id} to={`/reader/${book.id}`}>
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: i * 0.05 }}
                className="group cursor-pointer flex flex-col h-full"
              >
                <div className="aspect-[3/4] w-full bg-white/20 dark:bg-black/30 backdrop-blur-sm rounded-xl mb-4 shadow-sm group-hover:shadow-[0_8px_30px_rgb(0,0,0,0.2)] transition-all duration-300 overflow-hidden relative border border-white/30 dark:border-white/10">
                  <PDFCover url={book.path} bookId={book.id} />
                </div>
                <h3 className="font-medium text-sm leading-tight line-clamp-2 text-neutral-900 dark:text-neutral-100 group-hover:text-neutral-600 dark:group-hover:text-neutral-400 transition-colors">{book.title}</h3>
              </motion.div>
            </Link>
          ))}
          {filteredBooks.length === 0 && (
            <p className="text-neutral-500 col-span-full py-12">No hay libros en este género.</p>
          )}
        </div>
      </main>
    </div>
  );
}
