import { useState, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getBookById } from '../services/libraryService';
import { ArrowLeft, Search, Grid, Bookmark, ZoomIn, ZoomOut, Maximize, X } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/Page/AnnotationLayer.css';
import 'react-pdf/dist/Page/TextLayer.css';
import { motion, AnimatePresence } from 'framer-motion';
import PDFThumbnail from '../components/library/PDFThumbnail';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';

// Set PDF.js worker source
pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export default function Reader() {
  const { bookId } = useParams();
  const navigate = useNavigate();
  const book = getBookById(bookId || '');
  
  const [pageTexts, setPageTexts] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [numPages, setNumPages] = useState<number | null>(null);
  const [textLoaded, setTextLoaded] = useState(false);
  // Compute search results based on extracted texts
  const searchResults = useMemo(() => {
    if (!searchTerm) return [];
    const term = searchTerm.toLowerCase();
    const results: { page: number; snippet: string }[] = [];
    pageTexts.forEach((text, idx) => {
      const lower = text.toLowerCase();
      const pos = lower.indexOf(term);
      if (pos !== -1) {
        const start = Math.max(0, pos - 30);
        const end = Math.min(lower.length, pos + term.length + 30);
        const snippet = text.slice(start, end).replace(/\s+/g, ' ');
        results.push({ page: idx + 1, snippet });
      }
    });
    return results;
  }, [searchTerm, pageTexts]);
  const [pageNumber, setPageNumber] = useState(1);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [pageWidth, setPageWidth] = useState<number>(560);
  const [uiVisible, setUiVisible] = useState(true);
  const [activePanel, setActivePanel] = useState<'search' | 'thumbnails' | 'bookmarks' | null>(null);
  const timeoutRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const baseScale = 0.7;
  const effectiveScale = (baseScale * zoomLevel) / 100;

  const calculatePageWidth = () => {
    const rawWidth = containerRef.current?.clientWidth ?? window.innerWidth;
    const offset = activePanel ? 460 : 140;
    const available = Math.max(rawWidth - offset, 520);
    setPageWidth(Math.min(Math.floor(available), 760));
  };

  useLayoutEffect(() => {
    calculatePageWidth();
  }, [activePanel, numPages]);

  useEffect(() => {
    const handleMouseMove = () => {
      setUiVisible(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setUiVisible(false), 3000);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activePanel) {
          setActivePanel(null);
          return;
        }

        if (document.fullscreenElement) {
          document.exitFullscreen();
          return;
        }

        navigate(-1);
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        setPageNumber(p => Math.min(numPages || p, p + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        setPageNumber(p => Math.max(1, p - 1));
      } else if (e.key === 'f') {
        toggleFullScreen();
      }
    };

    const updateWidth = calculatePageWidth;

    updateWidth();
    const resizeObserver = new ResizeObserver(updateWidth);
    if (containerRef.current) resizeObserver.observe(containerRef.current);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', updateWidth);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', updateWidth);
      resizeObserver.disconnect();
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [numPages, activePanel, navigate]);

  // Load text content for each page when document loads
  useEffect(() => {
    if (!book || !numPages || textLoaded) return;
    if (searchTerm.trim() === '' && activePanel !== 'search') return;

    let active = true;
    const loadTexts = async () => {
      try {
        const loadingTask = pdfjs.getDocument(book.path);
        const pdf = await loadingTask.promise;
        const texts: string[] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const page = await pdf.getPage(i);
          const content = await page.getTextContent();
          const strings = content.items.map(item => ('str' in item ? (item as any).str : '')).join(' ');
          texts.push(strings);
        }
        if (active) {
          setPageTexts(texts);
          setTextLoaded(true);
        }
      } catch (error) {
        console.error('Error cargando texto de búsqueda:', error);
      }
    };
    loadTexts();
    return () => {
      active = false;
    };
  }, [book, numPages, searchTerm, activePanel, textLoaded]);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen().catch(err => {
        console.error(`Error attempting to enable fullscreen: ${err.message}`);
      });
    } else {
      document.exitFullscreen();
    }
  };

  const togglePanel = (panel: 'search' | 'thumbnails' | 'bookmarks') => {
    setActivePanel(p => p === panel ? null : panel);
  };

  if (!book) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl mb-4">Libro no encontrado</h2>
          <button onClick={() => navigate(-1)} className="text-neutral-500 hover:text-neutral-900 transition-colors">Volver</button>
        </div>
      </div>
    );
  }

  function onDocumentLoadSuccess({ numPages }: { numPages: number }) {
    setNumPages(numPages);
    calculatePageWidth();
  }

  return (
    <div ref={containerRef} className="h-screen w-screen bg-[#f4f4f5] dark:bg-[#09090b] flex flex-col overflow-hidden relative group">
      
      {/* Top Bar */}
      <AnimatePresence>
        {(uiVisible || activePanel) && (
          <motion.header 
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="p-6 absolute top-0 left-0 w-full z-50 flex items-center justify-between"
          >
            <button 
              onClick={() => navigate(-1)}
              className="w-10 h-10 rounded-full bg-white/80 dark:bg-neutral-800/80 backdrop-blur-md shadow-sm flex items-center justify-center text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 transition-colors pointer-events-auto"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="bg-white/80 dark:bg-neutral-800/80 backdrop-blur-md px-4 py-2 rounded-full shadow-sm text-sm font-medium pointer-events-auto">
              {book.title}
            </div>
            <div className="w-10" /> {/* Spacer for centering */}
          </motion.header>
        )}
      </AnimatePresence>

      {/* Main Reader */}
      <main className={`flex-1 overflow-auto flex items-center justify-center transition-all duration-300 ${activePanel ? 'mr-80' : ''} px-4 sm:px-6 lg:px-10`}>
        <div className="h-full py-24 flex items-center justify-center w-full max-w-[90vw]">
          <Document
            file={book.path}
            onLoadSuccess={onDocumentLoadSuccess}
            loading={
              <div className="animate-pulse text-neutral-400">Cargando libro...</div>
            }
          >
            <Page 
              pageNumber={pageNumber}
              width={pageWidth ? Math.round(pageWidth * effectiveScale) : undefined}
              renderAnnotationLayer={false}
              renderTextLayer={false}
              className="shadow-2xl rounded-sm overflow-hidden"
            />
          </Document>
        </div>
      </main>

      {/* Side Panels */}
      <AnimatePresence>
        {activePanel && (
          <motion.aside
              initial={{ x: 320, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 320, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              onClick={e => e.stopPropagation()}
              className="absolute right-0 top-0 h-full w-full sm:w-80 border-l border-neutral-800 bg-neutral-900 text-neutral-100 z-60 p-6 flex flex-col pointer-events-auto"
            >
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="text-lg font-medium capitalize">{activePanel === 'thumbnails' ? 'Páginas' : activePanel === 'bookmarks' ? 'Marcadores' : 'Búsqueda'}</h3>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                className="w-12 h-12 rounded-full bg-neutral-800 text-neutral-100 hover:bg-neutral-700 flex items-center justify-center transition-colors shadow-md pointer-events-auto"
                aria-label="Cerrar panel"
                title="Cerrar panel"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <div className="flex-1 overflow-auto -mr-4 pr-4">
              
              {activePanel === 'thumbnails' && (
                <div className="grid grid-cols-3 gap-3">
                  {Array.from({ length: numPages || 0 }, (_, i) => (
                    <PDFThumbnail
                      key={i}
                      url={book.path}
                      pageNumber={i + 1}
                      isActive={pageNumber === i + 1}
                      onClick={() => setPageNumber(i + 1)}
                    />
                  ))}
                </div>
              )}

              {activePanel === 'bookmarks' && (
                <div className="flex flex-col gap-3">
                  <button 
                    onClick={() => {
                      const bm = JSON.parse(localStorage.getItem(`bookmarks-${bookId}`) || '[]');
                      if (!bm.includes(pageNumber)) {
                        const newBm = [...bm, pageNumber].sort((a,b)=>a-b);
                        localStorage.setItem(`bookmarks-${bookId}`, JSON.stringify(newBm));
                        // trigger re-render hack by toggling panel
                        setActivePanel(null); setTimeout(() => setActivePanel('bookmarks'), 50);
                      }
                    }}
                    className="w-full py-2.5 bg-neutral-900 dark:bg-white text-white dark:text-black rounded-lg text-sm font-medium hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors"
                  >
                    Marcar página {pageNumber}
                  </button>
                  
                  <div className="mt-4">
                    {JSON.parse(localStorage.getItem(`bookmarks-${bookId}`) || '[]').map((p: number) => (
                      <button 
                        key={p} 
                        onClick={() => setPageNumber(p)}
                        className="w-full text-left py-3 px-4 rounded-lg bg-neutral-50 dark:bg-neutral-800/50 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-sm mb-2 transition-colors flex justify-between items-center group"
                      >
                        <span className="font-medium">Página {p}</span>
                        <Bookmark className="w-4 h-4 text-neutral-400 group-hover:text-neutral-900 dark:group-hover:text-neutral-100" />
                      </button>
                    ))}
                    {JSON.parse(localStorage.getItem(`bookmarks-${bookId}`) || '[]').length === 0 && (
                      <p className="text-sm text-neutral-500 text-center py-8">No tienes marcadores en este libro.</p>
                    )}
                  </div>
                </div>
              )}

              {activePanel === 'search' && (
                <div className="flex flex-col gap-4">
                  <input
                    type="text"
                    placeholder="Buscar en el libro..."
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    className="w-full py-2 px-4 rounded-full border border-neutral-700 bg-neutral-800 text-neutral-100 placeholder-neutral-500 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-600 transition-all"
                  />
                  <div className="flex-1 overflow-auto max-h-80 space-y-2">
                    {searchTerm && searchResults.length > 0 &&
                      searchResults.map((res, idx) => (
                        <button
                          key={idx}
                          onClick={() => setPageNumber(res.page)}
                          className="w-full text-left py-2 px-3 rounded hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors flex flex-col"
                        >
                          <span className="font-medium text-neutral-900 dark:text-neutral-100">Página {res.page}</span>
                          <span className="text-sm text-neutral-500 line-clamp-2">{res.snippet}</span>
                        </button>
                      ))
                    }
                      {searchTerm && searchResults.length === 0 && (
                        <p className="text-sm text-neutral-500">No se encontraron coincidencias.</p>
                      )}
                    </div>
                  </div>
                )}

            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Floating Toolbar */}
      <AnimatePresence>
        {(uiVisible || activePanel) && (
          <motion.div 
            initial={{ y: 50, opacity: 0, x: '-50%' }}
            animate={{ y: 0, opacity: 1, x: '-50%' }}
            exit={{ y: 50, opacity: 0, x: '-50%' }}
            transition={{ duration: 0.3 }}
            className="absolute bottom-8 left-1/2 max-w-[95vw] w-full sm:w-auto flex items-center gap-2 p-2 bg-white/90 dark:bg-neutral-800/90 backdrop-blur-md rounded-full shadow-[0_8px_30px_rgb(0,0,0,0.12)] border border-black/5 dark:border-white/5 z-50 pointer-events-auto"
          >
            <button onClick={() => togglePanel('search')} className={`p-2.5 rounded-full transition-colors ${activePanel === 'search' ? 'bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100' : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700'}`}><Search className="w-5 h-5" /></button>
            <button onClick={() => togglePanel('thumbnails')} className={`p-2.5 rounded-full transition-colors ${activePanel === 'thumbnails' ? 'bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100' : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700'}`}><Grid className="w-5 h-5" /></button>
            <button onClick={() => togglePanel('bookmarks')} className={`p-2.5 rounded-full transition-colors ${activePanel === 'bookmarks' ? 'bg-neutral-200 dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100' : 'text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700'}`}><Bookmark className="w-5 h-5" /></button>
            <div className="w-px h-6 bg-neutral-200 dark:bg-neutral-700 mx-1" />
            <button onClick={() => setZoomLevel(z => Math.max(50, z - 10))} className="p-2.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-full transition-colors pointer-events-auto"><ZoomOut className="w-5 h-5" /></button>
            <span className="text-xs font-medium text-neutral-500 w-12 text-center select-none">{zoomLevel}%</span>
            <button onClick={() => setZoomLevel(z => Math.min(200, z + 10))} className="p-2.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-full transition-colors pointer-events-auto"><ZoomIn className="w-5 h-5" /></button>
            <div className="w-px h-6 bg-neutral-200 dark:bg-neutral-700 mx-1" />
            <button onClick={toggleFullScreen} className="p-2.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-full transition-colors pointer-events-auto"><Maximize className="w-5 h-5" /></button>
          </motion.div>
        )}
      </AnimatePresence>
      
      {/* Page Controls */}
      <AnimatePresence>
        {(uiVisible || activePanel) && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className={`absolute top-1/2 -translate-y-1/2 flex flex-col gap-4 z-50 transition-all duration-300 ${activePanel ? 'lg:right-88 right-4' : 'right-4'}`}
          >
            <button 
              onClick={() => setPageNumber(p => Math.max(1, p - 1))}
              disabled={pageNumber <= 1}
              className="w-10 h-10 bg-white/80 dark:bg-neutral-800/80 backdrop-blur-md rounded-full shadow-sm flex items-center justify-center text-neutral-600 disabled:opacity-50 hover:bg-white dark:hover:bg-neutral-700 transition-colors pointer-events-auto"
            >
              ↑
            </button>
            <div className="text-xs font-medium text-neutral-500 text-center bg-white/80 dark:bg-neutral-800/80 backdrop-blur-md py-2 rounded-full shadow-sm select-none">
              {pageNumber} / {numPages || '-'}
            </div>
            <button 
              onClick={() => setPageNumber(p => Math.min(numPages || p, p + 1))}
              disabled={pageNumber >= (numPages || 1)}
              className="w-10 h-10 bg-white/80 dark:bg-neutral-800/80 backdrop-blur-md rounded-full shadow-sm flex items-center justify-center text-neutral-600 disabled:opacity-50 hover:bg-white dark:hover:bg-neutral-700 transition-colors pointer-events-auto"
            >
              ↓
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
