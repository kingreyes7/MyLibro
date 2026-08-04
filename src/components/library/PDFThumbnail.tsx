import { memo, useRef, useState, useEffect } from 'react';
import { pdfjs } from 'react-pdf';

interface PDFThumbnailProps {
  url: string;
  pageNumber: number;
  isActive?: boolean;
  onClick?: () => void;
}

const thumbnailCache = new Map<string, string>();
let activeThumbnailCount = 0;
const thumbnailQueue: Array<() => void> = [];

function acquireThumbnailSlot(): Promise<void> {
  return new Promise((resolve) => {
    if (activeThumbnailCount < 2) {
      activeThumbnailCount += 1;
      resolve();
    } else {
      thumbnailQueue.push(() => {
        activeThumbnailCount += 1;
        resolve();
      });
    }
  });
}

function releaseThumbnailSlot() {
  activeThumbnailCount = Math.max(0, activeThumbnailCount - 1);
  const next = thumbnailQueue.shift();
  if (next) next();
}

// Lazy-rendered thumbnail: only renders when visible in the sidebar scroll container
const PDFThumbnail = memo(function PDFThumbnail({ url, pageNumber, isActive, onClick }: PDFThumbnailProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  const [thumbUrl, setThumbUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (visible) return; // already loaded, no need to keep observing

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      {
        // Use the nearest scrollable ancestor as root for sidebar context
        rootMargin: '100px',
      }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;

    const cacheKey = `${url}|${pageNumber}`;
    if (thumbnailCache.has(cacheKey)) {
      setThumbUrl(thumbnailCache.get(cacheKey) || null);
      setLoading(false);
      return;
    }

    let active = true;

    const loadThumbnail = async () => {
      await acquireThumbnailSlot();
      if (!active) {
        releaseThumbnailSlot();
        return;
      }

      try {
        const loadingTask = pdfjs.getDocument({ url, disableAutoFetch: true });
        const pdf = await loadingTask.promise;

        if (!pdf) {
          setLoading(false);
          return;
        }

        const page = await pdf.getPage(pageNumber);
        const viewport = page.getViewport({ scale: 0.12 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        if (!context) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        await page.render({ canvasContext: context, viewport, canvas }).promise;

        const dataUrl = canvas.toDataURL('image/jpeg', 0.28);
        thumbnailCache.set(cacheKey, dataUrl);

        if (active) {
          setThumbUrl(dataUrl);
          setLoading(false);
        }

        pdf.destroy();
      } catch {
        if (active) setLoading(false);
      } finally {
        releaseThumbnailSlot();
      }
    };

    loadThumbnail();

    return () => {
      active = false;
    };
  }, [visible, url, pageNumber]);

  return (
    <button
      ref={ref}
      onClick={onClick}
      title={`Ir a página ${pageNumber}`}
      className="group relative flex flex-col items-center gap-1 w-full focus:outline-none"
    >
      {/* Page preview box */}
      <div
        className={`w-full aspect-[2/3] rounded overflow-hidden border-2 transition-all ${
          isActive
            ? 'border-blue-500 shadow-md'
            : 'border-neutral-200 hover:border-neutral-400'
        }`}
        style={{ background: '#fff' }}
      >
        {visible ? (
          thumbUrl ? (
            <img
              src={thumbUrl}
              alt={`Página ${pageNumber}`}
              loading="lazy"
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-neutral-100">
              {loading ? (
                <span className="text-[10px] text-neutral-400">Cargando…</span>
              ) : (
                <span className="text-[10px] text-red-400">!</span>
              )}
            </div>
          )
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-neutral-100">
            <span className="text-[10px] text-neutral-300">{pageNumber}</span>
          </div>
        )}
      </div>

      {/* Page number label */}
      <span className="text-[11px] font-medium text-neutral-500">{pageNumber}</span>
    </button>
  );
});

export default PDFThumbnail;
