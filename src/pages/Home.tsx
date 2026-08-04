import { Link } from 'react-router-dom';
import { getLibraryData } from '../services/libraryService';
import { BookOpen } from 'lucide-react';
import { motion } from 'framer-motion';

import TopBar from '../components/layout/TopBar';

// Import genre icons from the iconos folder (relative from src/pages/ to iconos/)
import iconFisica from '../../iconos/icono_fisica.png?url';
import iconHacking from '../../iconos/icono_hacking.png?url';
import iconMatematicas from '../../iconos/icono_matematicas.png?url';
import iconMedicina from '../../iconos/icono_medicina.png?url';
import iconMotivacion from '../../iconos/icono_motivacion.png?url';
import iconNovelas from '../../iconos/icono_novelas.png?url';
import iconProgramacion from '../../iconos/icono_programacion.png?url';

// Map genre names (case-insensitive) to their icon image
const genreIconMap: Record<string, string> = {
  fisica: iconFisica,
  física: iconFisica,
  hacking: iconHacking,
  matematica: iconMatematicas,
  matematicas: iconMatematicas,
  matemáticas: iconMatematicas,
  medicina: iconMedicina,
  motivacion: iconMotivacion,
  motivación: iconMotivacion,
  novelas: iconNovelas,
  programacion: iconProgramacion,
  programación: iconProgramacion,
};

function getGenreIcon(genreName: string): string | null {
  const key = genreName.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const normalized: Record<string, string> = {};
  Object.entries(genreIconMap).forEach(([k, v]) => {
    normalized[k.normalize('NFD').replace(/[\u0300-\u036f]/g, '')] = v;
  });
  return normalized[key] || null;
}

export default function Home() {
  const { genres } = getLibraryData();

  return (
    <div className="min-h-screen pt-16 pb-12 px-4 sm:px-8 max-w-5xl mx-auto">
      <TopBar />

      <main>
        <h2 className="text-3xl font-medium mb-12 tracking-tight text-neutral-900 dark:text-neutral-100 drop-shadow-sm">
          Explorar Biblioteca
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {genres.map((genre, i) => {
            const iconUrl = getGenreIcon(genre.name);
            return (
              <Link key={genre.name} to={`/genre/${genre.name.toLowerCase()}`}>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  whileHover={{ y: -6, scale: 1.03 }}
                  transition={{ duration: 0.3, delay: i * 0.05 }}
                  className="relative overflow-hidden h-32 sm:h-44 rounded-3xl border border-white/30 dark:border-white/10 bg-white/40 dark:bg-black/30 backdrop-blur-md shadow-md hover:shadow-xl transition-all cursor-pointer flex flex-col items-center justify-center group"
                >
                  {/* Hover gradient overlay */}
                  <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-white/5 dark:from-white/5 dark:to-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-3xl" />

                  {/* Genre icon */}
                  <div className="relative z-10 mb-4 w-16 h-16 flex items-center justify-center">
                    {iconUrl ? (
                      <img
                        src={iconUrl}
                        alt={genre.name}
                        className="w-16 h-16 object-contain drop-shadow-sm group-hover:scale-110 transition-transform duration-300"
                      />
                    ) : (
                      <BookOpen className="w-12 h-12 text-neutral-400 dark:text-neutral-500 group-hover:text-neutral-700 dark:group-hover:text-neutral-200 transition-colors" />
                    )}
                  </div>

                  <h3 className="font-semibold text-lg sm:text-xl text-neutral-800 dark:text-neutral-100 group-hover:text-black dark:group-hover:text-white transition-colors relative z-10 capitalize drop-shadow-sm leading-snug">
                    {genre.name}
                  </h3>
                  <span className="text-sm text-neutral-500 dark:text-neutral-400 font-medium mt-1 relative z-10">
                    {genre.booksCount} libros
                  </span>
                </motion.div>
              </Link>
            );
          })}
          {genres.length === 0 && (
            <p className="text-neutral-500 col-span-full py-12 text-center">
              No se encontraron carpetas en LIBROS/
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
