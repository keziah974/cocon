import { useRef, useState, type DragEvent } from 'react';
import { Camera, FileUp, Loader2 } from 'lucide-react';
import type { InvoiceDto } from '@cocon/shared';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/lib/api';
import { keys } from '@/lib/queries';

const ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp';
const MAX_BYTES = 8 * 1024 * 1024;

/** Dépôt de factures : glisser-déposer, sélecteur de fichiers ou appareil photo (mobile). */
export function InvoiceUploader({ onUploaded }: { onUploaded: (invoice: InvoiceDto) => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const client = useQueryClient();

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    for (const file of Array.from(files)) {
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name} dépasse 8 Mo`);
        continue;
      }
      const body = new FormData();
      body.append('file', file);
      try {
        onUploaded(await api.post<InvoiceDto>('/invoices', body));
      } catch (error) {
        toast.error(`${file.name} : ${errorMessage(error)}`);
      }
    }
    await client.invalidateQueries({ queryKey: keys.invoices });
    setBusy(false);
  }

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    void upload(e.dataTransfer.files);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      className={`rounded-4xl border-2 border-dashed p-5 text-center transition ${
        dragging ? 'border-primary bg-primary-soft' : 'border-line bg-surface'
      }`}
    >
      <div aria-live="polite" className="mb-4 flex flex-col items-center gap-2">
        {busy ? (
          <>
            <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
            <p className="font-bold">Lecture de la facture…</p>
          </>
        ) : (
          <>
            <FileUp className="size-8 text-primary" aria-hidden="true" />
            <p className="font-bold">Dépose tes factures ici</p>
            <p className="text-sm text-muted">PDF, JPEG, PNG ou WebP · 8 Mo max. On lit le montant pour toi.</p>
          </>
        )}
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => fileInput.current?.click()}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 font-bold text-primary-fg disabled:opacity-60"
        >
          <FileUp className="size-4" aria-hidden="true" /> Choisir des fichiers
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => cameraInput.current?.click()}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-surface-2 px-5 font-bold disabled:opacity-60"
        >
          <Camera className="size-4" aria-hidden="true" /> Prendre en photo
        </button>
      </div>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          void upload(e.target.files);
          e.target.value = '';
        }}
      />
      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => {
          void upload(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}
