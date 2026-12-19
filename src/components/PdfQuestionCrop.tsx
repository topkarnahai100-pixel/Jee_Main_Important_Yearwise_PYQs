import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { QuestionSource } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

// Cache loaded PDFDocumentProxy and rendered page canvases so switching questions is instant
const pdfDocCache = new Map<string, Promise<pdfjsLib.PDFDocumentProxy>>();
const pdfPageCanvasCache = new Map<string, Promise<HTMLCanvasElement>>();

function loadPdfDocument(url: string): Promise<pdfjsLib.PDFDocumentProxy> {
  let promise = pdfDocCache.get(url);
  if (!promise) {
    promise = pdfjsLib.getDocument({ url }).promise;
    pdfDocCache.set(url, promise);
    promise.catch(() => {
      pdfDocCache.delete(url);
    });
  }
  return promise;
}

function renderPdfPageToCanvas(url: string, pageNo: number): Promise<HTMLCanvasElement> {
  const key = `${url}#${pageNo}`;
  let promise = pdfPageCanvasCache.get(key);
  if (!promise) {
    promise = (async () => {
      const pdf = await loadPdfDocument(url);
      const page = await pdf.getPage(pageNo);
      const renderScale = 2.1;
      const viewport = page.getViewport({ scale: renderScale });

      const offscreen = document.createElement('canvas');
      offscreen.width = Math.ceil(viewport.width);
      offscreen.height = Math.ceil(viewport.height);
      const offCtx = offscreen.getContext('2d');
      if (!offCtx) throw new Error('Canvas 2D context unavailable');

      offCtx.fillStyle = '#FFFFFF';
      offCtx.fillRect(0, 0, offscreen.width, offscreen.height);

      await page.render({
        canvasContext: offCtx,
        viewport,
        canvas: offscreen,
      }).promise;

      return offscreen;
    })();
    pdfPageCanvasCache.set(key, promise);
    promise.catch(() => {
      pdfPageCanvasCache.delete(key);
    });
  }
  return promise;
}

interface PdfQuestionCropProps {
  source: QuestionSource;
  alt: string;
  className?: string;
}

export const PdfQuestionCrop: React.FC<PdfQuestionCropProps> = ({
  source,
  alt,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [dataUrls, setDataUrls] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setDataUrls([]);

    const regions = source.cropBoxes && source.cropBoxes.length > 0
      ? source.cropBoxes
      : source.cropBox
      ? [{ ...source.cropBox, sourcePage: source.sourcePage }]
      : [];

    if (!source.sourcePdf || regions.length === 0) {
      setStatus('error');
      return;
    }

    (async () => {
      try {
        const urls: string[] = [];

        for (const region of regions) {
          const pageNo = region.sourcePage ?? source.sourcePage;
          const offscreen = await renderPdfPageToCanvas(source.sourcePdf, pageNo);

          const sx = Math.max(0, Math.floor(region.x * offscreen.width));
          const sy = Math.max(0, Math.floor(region.y * offscreen.height));
          const sw = Math.min(offscreen.width - sx, Math.ceil(region.width * offscreen.width));
          const sh = Math.min(offscreen.height - sy, Math.ceil(region.height * offscreen.height));

          const cropCanvas = document.createElement('canvas');
          cropCanvas.width = Math.max(1, sw);
          cropCanvas.height = Math.max(1, sh);
          const cropCtx = cropCanvas.getContext('2d');
          if (!cropCtx) throw new Error('Crop canvas context unavailable');

          cropCtx.fillStyle = '#FFFFFF';
          cropCtx.fillRect(0, 0, cropCanvas.width, cropCanvas.height);
          cropCtx.drawImage(offscreen, sx, sy, sw, sh, 0, 0, sw, sh);

          urls.push(cropCanvas.toDataURL('image/png'));
        }

        if (!cancelled) {
          setDataUrls(urls);
          setStatus('ready');
        }
      } catch {
        if (!cancelled) {
          setStatus('error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [source]);

  if (status === 'error') {
    return (
      <div className="rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] px-4 py-3 text-xs text-[#526071]">
        PDF crop unavailable for page {source.sourcePage}. Ensure{' '}
        <code className="font-mono text-[#0F172A]">{source.sourcePdf}</code> is accessible.
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`space-y-2 ${className}`}>
      {status === 'loading' && (
        <div className="flex min-h-[110px] items-center justify-center rounded-xl border border-[#E2E6EC] bg-[#F8FAFC] text-xs text-[#64748B]">
          Rendering question panel from PDF page {source.sourcePage}…
        </div>
      )}
      {status === 'ready' &&
        dataUrls.map((url, idx) => (
          <img
            key={`${source.sourcePage}-${idx}`}
            src={url}
            alt={regionsLabel(alt, idx, dataUrls.length)}
            className="block w-full max-w-3xl rounded-xl border border-[#E2E6EC] bg-white"
            draggable={false}
          />
        ))}
    </div>
  );
};

function regionsLabel(alt: string, idx: number, total: number): string {
  return total > 1 ? `${alt} (part ${idx + 1} of ${total})` : alt;
}
