"use client";

/* eslint-disable @next/next/no-img-element */
import { Camera, FileText, LoaderCircle, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { receiptUrls, uploadReceipt } from "@/lib/docsApi";
import { useProjectStore } from "@/stores/projectStore";
import { useUI } from "@/stores/uiStore";
import { Modal } from "@/components/ui/overlays";

const isPdf = (p: string) => p.toLowerCase().endsWith(".pdf");

/** Hook: URLs firmadas de las facturas (se renuevan si cambia la lista). */
export function useReceiptUrls(paths: string[]) {
  const key = paths.join("|");
  const [urls, setUrls] = useState<Record<string, string>>({});
  useEffect(() => {
    let live = true;
    if (!paths.length) return;
    receiptUrls(paths)
      .then((u) => live && setUrls(u))
      .catch(() => {});
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return urls;
}

/** Campo para adjuntar fotos o PDF de las facturas de un gasto. */
export function ReceiptsField({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const remote = useProjectStore((s) => s.source === "remote");
  const projectId = useProjectStore((s) => s.projectId);
  const toast = useUI((s) => s.toast);
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(0);
  const [view, setView] = useState<string | null>(null);
  const urls = useReceiptUrls(value);

  if (!remote) return null;

  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    const added: string[] = [];
    setBusy((n) => n + files.length);
    for (const f of Array.from(files)) {
      try {
        added.push(await uploadReceipt(projectId, f));
      } catch (e) {
        toast({ title: "No se pudo subir la factura", description: (e as Error).message, tone: "warning" });
      }
      setBusy((n) => n - 1);
    }
    if (added.length) onChange([...value, ...added]);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div>
      <p className="mb-1.5 text-[12px] font-medium text-ink-2">Facturas</p>
      <div className="flex flex-wrap gap-2">
        {value.map((p) => (
          <div key={p} className="relative h-16 w-16 overflow-hidden rounded-[12px] bg-surface-2 ring-1 ring-line">
            <button type="button" onClick={() => setView(p)} className="grid h-full w-full place-items-center" aria-label="Ver factura">
              {isPdf(p) ? <FileText size={22} className="text-ink-2" /> : urls[p] ? <img src={urls[p]} alt="Factura" className="h-full w-full object-cover" /> : <LoaderCircle size={16} className="animate-spin text-ink-3" />}
            </button>
            <button type="button" onClick={() => onChange(value.filter((x) => x !== p))} className="absolute top-0.5 right-0.5 grid h-5 w-5 place-items-center rounded-full bg-black/60 text-white" aria-label="Quitar factura">
              <X size={12} />
            </button>
          </div>
        ))}
        {busy > 0 && (
          <div className="grid h-16 w-16 place-items-center rounded-[12px] bg-surface-2 ring-1 ring-line">
            <LoaderCircle size={18} className="animate-spin text-ink-2" />
          </div>
        )}
        <button type="button" onClick={() => inputRef.current?.click()} className="flex h-16 min-w-16 flex-col items-center justify-center gap-1 rounded-[12px] border border-dashed border-line-strong px-3 text-[11px] font-medium text-ink-2 transition hover:bg-surface-2">
          <Camera size={18} /> Agregar
        </button>
      </div>
      <input ref={inputRef} type="file" accept="image/*,application/pdf" multiple className="hidden" onChange={(e) => void pick(e.target.files)} />
      <ReceiptViewer paths={value} current={view} onClose={() => setView(null)} urls={urls} />
    </div>
  );
}

/** Visor de facturas (imagen a pantalla completa o PDF). */
export function ReceiptViewer({ paths, current, onClose, urls }: { paths: string[]; current: string | null; onClose: () => void; urls: Record<string, string> }) {
  return (
    <Modal open={!!current} onOpenChange={(v) => !v && onClose()} title="Factura" width={820}>
      {current && <ReceiptBody key={current} paths={paths} start={current} urls={urls} />}
    </Modal>
  );
}

function ReceiptBody({ paths, start, urls }: { paths: string[]; start: string; urls: Record<string, string> }) {
  const [sel, setSel] = useState(start);
  const active = paths.includes(sel) ? sel : paths[0];
  return (
    <>
      {active &&
        (isPdf(active) ? (
          urls[active] ? <iframe src={urls[active]} title="Factura PDF" className="h-[70vh] w-full rounded-[12px]" /> : null
        ) : urls[active] ? (
          <img src={urls[active]} alt="Factura" className="mx-auto max-h-[72vh] w-auto max-w-full rounded-[12px]" />
        ) : null)}
      {paths.length > 1 && (
        <div className="mt-3 flex justify-center gap-2">
          {paths.map((p, k) => (
            <button key={p} onClick={() => setSel(p)} className={`h-2.5 w-2.5 rounded-full ${p === active ? "bg-brand" : "bg-line-strong"}`} aria-label={`Factura ${k + 1}`} />
          ))}
        </div>
      )}
    </>
  );
}
