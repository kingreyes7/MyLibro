import { useEffect, useState, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

// Global concurrency limiter — only N PDFs render simultaneously
const MAX_CONCURRENT = 2;
let activeCount = 0;
const waitQueue: Array<() => void> = [];

function acquireSlot(): Promise<void> {
  return new Promise((resolve) => {
    if (activeCount < MAX_CONCURRENT) {
      activeCount++;
      resolve();
    } else {
      waitQueue.push(() => {
        activeCount++;
        resolve();
      });
    }
  });
}

function releaseSlot() {
  activeCount = Math.max(0, activeCount - 1);
  const next = waitQueue.shift();
  if (next) next();
}

interface PDFCoverProps {
  url: string;
  bookId: string;
}

export default function PDFCover({ url, bookId }: PDFCoverProps) {
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Lazy load: only start when element enters viewport
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '100px' }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!isVisible) return;

    let isActive = true;

    const loadCover = async () => {
      try {
        // Check sessionStorage first (faster than localStorage; cleared on tab close)
        const cached = sessionStorage.getItem(`cover-${bookId}`) || localStorage.getItem(`cover-${bookId}`);
        if (cached) {
          if (isActive) {
            setCoverUrl(cached);
            setLoading(false);
          }
          return;
        }

        // Wait for a render slot
        await acquireSlot();
        if (!isActive) {
          releaseSlot();
          return;
        }

        try {
          // Use a small scale (0.4) for the cover thumbnail — much faster
          const THUMB_SCALE = 0.4;

          const loadingTask = pdfjsLib.getDocument({
            url,
            disableAutoFetch: true,
            disableStream: false,
          });
          const pdf = await loadingTask.promise;
          const page = await pdf.getPage(1);

          const viewport = page.getViewport({ scale: THUMB_SCALE });
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');

          if (!context || !isActive) {
            releaseSlot();
            return;
          }

          canvas.height = viewport.height;
          canvas.width = viewport.width;

          await page.render({
            canvasContext: context,
            viewport: viewport,
            canvas,
          }).promise;

          // Low quality JPEG for quick thumbnails
          const dataUrl = canvas.toDataURL('image/jpeg', 0.55);

          if (isActive) {
            setCoverUrl(dataUrl);
            setLoading(false);
            // Try to cache in localStorage; fall back gracefully
            try {
              localStorage.setItem(`cover-${bookId}`, dataUrl);
            } catch {
              // localStorage full — try sessionStorage
              try {
                sessionStorage.setItem(`cover-${bookId}`, dataUrl);
              } catch {
                /* ignore */
              }
            }
          }

          // Cleanup pdf document to free memory
          pdf.destroy();
        } finally {
          releaseSlot();
        }
      } catch (error) {
        console.error('Error generating cover for', url, error);
        if (isActive) setLoading(false);
      }
    };

    loadCover();

    return () => {
      isActive = false;
    };
  }, [url, bookId, isVisible]);

  return (
    <div ref={containerRef} className="absolute inset-0">
      {loading && !coverUrl ? (
        <div className="absolute inset-0 flex items-center justify-center bg-neutral-100 dark:bg-neutral-800 animate-pulse">
          <span className="text-neutral-400 text-xs">⏳</span>
        </div>
      ) : coverUrl ? (
        <img
          src={coverUrl}
          alt="Portada"
          loading="lazy"
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-neutral-100 dark:bg-neutral-800">
          <span className="text-neutral-400 text-xs">Sin portada</span>
        </div>
      )}
    </div>
  );
}
