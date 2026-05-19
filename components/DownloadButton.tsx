
import React, { useState } from 'react';
import JSZip from 'jszip';
import FileSaver from 'file-saver';

interface DownloadButtonProps {
    images: string[];
    prefix?: string;
    label?: string;
}

export const DownloadButton: React.FC<DownloadButtonProps> = ({ images, prefix = 'vogue-ai', label = 'Download All' }) => {
    const [isZipping, setIsZipping] = useState(false);

    // Helper to handle file-saver export variations (esm.sh often exports as default)
    const triggerDownload = (data: Blob | string, filename: string) => {
        // @ts-ignore
        const save = FileSaver.saveAs || FileSaver;
        save(data, filename);
    };

    const handleDownload = async () => {
        if (!images.length) return;
        
        // Single Image: Download directly via Fetch -> Blob to force download behavior
        if (images.length === 1) {
            try {
                const response = await fetch('/api/proxy', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ targetUrl: images[0], method: 'GET' })
                });
                if (!response.ok) throw new Error("Network response was not ok");
                const blob = await response.blob();
                triggerDownload(blob, `${prefix}-${Date.now()}.png`);
            } catch (e) {
                console.warn("Single image fetch failed, falling back to direct save", e);
                // Fallback: This might open in new tab if CORS prevents blob access, but better than nothing
                triggerDownload(images[0], `${prefix}-${Date.now()}.png`);
            }
            return;
        }

        // Multiple Images: Zip them
        setIsZipping(true);
        try {
            const zip = new JSZip();
            const folder = zip.folder("images");
            
            await Promise.all(images.map(async (url, i) => {
                try {
                    const response = await fetch('/api/proxy', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ targetUrl: url, method: 'GET' })
                    });
                    const blob = await response.blob();
                    folder?.file(`${prefix}-${i + 1}.png`, blob);
                } catch (e) {
                    console.error("Failed to fetch image for zip", url, e);
                }
            }));

            const content = await zip.generateAsync({ type: "blob" });
            triggerDownload(content, `${prefix}-batch-${Date.now()}.zip`);
        } catch (e) {
            console.error("Zip generation failed", e);
        } finally {
            setIsZipping(false);
        }
    };

    return (
        <button
            onClick={handleDownload}
            disabled={isZipping}
            className="flex items-center gap-1.5 px-2.5 py-0.5 bg-stone-100 hover:bg-stone-200 dark:bg-stone-800 dark:hover:bg-stone-700 text-stone-600 dark:text-stone-300 rounded-full text-[10px] font-medium transition-colors border border-stone-200 dark:border-stone-700 shadow-sm"
            title={label}
        >
            {isZipping ? (
                <svg className="animate-spin w-3 h-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            ) : (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-3 h-3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M12 3v13.5m0 0l-3.75-3.75M12 16.5l3.75-3.75" />
                </svg>
            )}
            <span>{label}</span>
        </button>
    );
};
