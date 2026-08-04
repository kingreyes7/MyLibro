import { Link } from 'react-router-dom';

// Import assets from iconos folder (relative path from src/components/layout/ to project root iconos/)
import logoUrl from '../../../iconos/logo.png?url';
import personajeUrl from '../../../iconos/personaje.jpg?url';

export default function TopBar() {

  return (
    <header className="flex flex-wrap items-center justify-center sm:justify-between mb-8 sm:mb-16 gap-4 pt-2">
      {/* Logo */}
      <Link to="/" className="flex items-center gap-4 justify-center w-full sm:w-auto group">
        <img
          src={logoUrl}
          alt="MyLibro"
          className="h-24 sm:h-28 w-auto object-contain drop-shadow-sm group-hover:scale-105 transition-transform duration-200"
        />
        <span className="text-4xl sm:text-5xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100">
          MyLibro
        </span>
      </Link>

      {/* Right Controls */}
      <div className="hidden sm:flex items-center gap-4 w-full sm:w-auto justify-end">
        <div className="text-right">
          <p className="text-base font-semibold text-neutral-100">Hola, ¡Bienvenido!</p>
          <p className="text-sm text-neutral-300">Disfruta tu biblioteca</p>
        </div>
        <div className="w-14 h-14 rounded-full border-2 border-white/60 shadow-md overflow-hidden cursor-pointer hover:scale-105 transition-transform duration-200">
          <img
            src={personajeUrl}
            alt="Perfil"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </header>
  );
}
