import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Analytics } from '@vercel/analytics/react';
import Home from './pages/Home';
import GenreView from './pages/GenreView';
import Reader from './pages/Reader';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/genre/:genre" element={<GenreView />} />
        <Route path="/reader/:bookId" element={<Reader />} />
      </Routes>
      <Analytics />
    </BrowserRouter>
  );
}

export default App;
