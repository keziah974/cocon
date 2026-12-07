import { useRef, useState, type DragEvent } from 'react';
import { FileUp, Loader2 } from 'lucide-react';
import type { InvoiceDto } from '@cocon/shared';
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';
import { api, errorMessage } from '@/lib/api';
import { keys } from '@/lib/queries';

const ACCEPT = 'application/pdf,.pdf';
const MAX_BYTES = 8 * 1024 * 1024;

/** Dépôt de factures PDF, une ou plusieurs à la fois : glisser-déposer ou sélecteur de fichiers. */
export function InvoiceUploader({ onUploaded }: { onUploaded: (invoice: InvoiceDto) => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const busy = progress !== null;
  const [dragging, setDragging] = useState(false);
  const client = useQueryClient();

  async function upload(files: ArrayLike<File> | null) {
    if (!files?.length) return;
    const batch = Array.from(files).filter((file) => {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        toast.error(`${file.name} : seuls les PDF sont acceptés`);
        return false;
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name} dépasse 8 Mo`);
        return false;
      }
      return true;
    });
    if (batch.length === 0) return;
    let ok = 0;
    setProgress({ done: 0, total: batch.length });
    for (const [index, file] of batch.entries()) {
      const body = new FormData();
      body.append('file', file);
      try {
        onUploaded(await api.post<InvoiceDto>('/invoices', body));
        ok += 1;
      } catch (error) {
        toast.error(`${file.name} : ${errorMessage(error)}`);
      }
      setProgress({ done: index + 1, total: batch.length });
    }
    await client.invalidateQueries({ queryKey: keys.invoices });
    setProgress(null);
    if (batch.length > 1 && ok > 0) toast.success(`${ok} facture${ok > 1 ? 's' : ''} envoyée${ok > 1 ? 's' : ''}`);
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
            <p className="font-bold">
              {progress.total > 1
                ? `Lecture des factures… ${progress.done}/${progress.total}`
                : 'Lecture de la facture…'}
            </p>
          </>
        ) : (
          <>
            <FileUp className="size-8 text-primary" aria-hidden="true" />
            <p className="font-bold">Dépose tes factures ici</p>
            <p className="text-sm text-muted">PDF · plusieurs à la fois · 8 Mo max chacun. On lit le montant pour toi.</p>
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
      </div>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          // Copie avant de vider le champ : la FileList est « vivante ».
          void upload(e.target.files ? Array.from(e.target.files) : null);
          e.target.value = '';
        }}
      />
    </div>
  );
}
