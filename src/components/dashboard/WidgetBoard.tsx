"use client";

import { DndContext, KeyboardSensor, PointerSensor, TouchSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, Check, GripVertical, LayoutGrid } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { useProjectStore } from "@/stores/projectStore";
import { useCan } from "@/stores/authStore";
import { cn } from "@/lib/format";
import { ActivityTimeline, FinanceOverview, InventoryWidget, MaterialsWidget, QuoteSummary } from "./widgets";

const WIDGETS: { id: string; label: string; node: ReactNode }[] = [
  { id: "quotes", label: "Cotizaciones", node: <QuoteSummary /> },
  { id: "materials", label: "Materiales", node: <MaterialsWidget /> },
  { id: "inventory", label: "Inventario", node: <InventoryWidget /> },
  { id: "finance", label: "Finanzas", node: <FinanceOverview /> },
  { id: "activity", label: "Actividad", node: <ActivityTimeline /> },
];
const DEFAULT = WIDGETS.map((w) => w.id);
const APPLE = [0.32, 0.72, 0, 1] as const;

/** Orden guardado del proyecto, depurado: sin ids desconocidos y con los nuevos al final. */
function sanitize(raw: string | undefined) {
  const saved = (raw ?? "").split(",").filter((id) => DEFAULT.includes(id));
  return [...new Set(saved), ...DEFAULT.filter((id) => !saved.includes(id))];
}

/** Widgets del dashboard: se reordenan arrastrando (o con las flechas) y el orden queda guardado por proyecto. */
export function WidgetBoard() {
  const canManage = useCan("projects.manage");
  const layout = useProjectStore((s) => s.projects.find((p) => p.id === s.projectId)?.modelSettings?.layout);
  const setOrder = useProjectStore((s) => s.setWidgetOrder);
  const [editing, setEditing] = useState(false);
  const order = useMemo(() => sanitize(layout), [layout]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 120, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const onEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = order.indexOf(String(active.id));
    const to = order.indexOf(String(over.id));
    if (from < 0 || to < 0) return;
    void setOrder(arrayMove(order, from, to));
  };
  const move = (id: string, d: -1 | 1) => {
    const i = order.indexOf(id);
    const j = i + d;
    if (i < 0 || j < 0 || j >= order.length) return;
    void setOrder(arrayMove(order, i, j));
  };

  return (
    <section aria-label="Gestión operativa y financiera" className="mt-6">
      {canManage && (
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-[12.5px] text-ink-3">{editing ? "Arrastra por el asa o usa las flechas. El orden se guarda para este proyecto." : ""}</p>
          <button
            onClick={() => setEditing((v) => !v)}
            aria-pressed={editing}
            className={cn("inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition", editing ? "bg-brand text-white" : "bg-white text-ink-2 ring-1 ring-line hover:text-ink")}
          >
            {editing ? <Check size={15} /> : <LayoutGrid size={15} />} {editing ? "Listo" : "Ordenar widgets"}
          </button>
        </div>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onEnd}>
        <SortableContext items={order} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 md:grid-cols-2 desk:grid-cols-3">
            {order.map((id, i) => {
              const w = WIDGETS.find((x) => x.id === id)!;
              return (
                <Item key={id} id={id} label={w.label} editing={editing && canManage} first={i === 0} last={i === order.length - 1} onMove={move}>
                  <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.08 }} transition={{ duration: 0.6, delay: Math.min(i, 4) * 0.06, ease: APPLE }}>
                    {w.node}
                  </motion.div>
                </Item>
              );
            })}
          </div>
        </SortableContext>
      </DndContext>
    </section>
  );
}

function Item({ id, label, editing, first, last, onMove, children }: { id: string; label: string; editing: boolean; first: boolean; last: boolean; onMove: (id: string, d: -1 | 1) => void; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({ id, disabled: !editing });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn("relative min-w-0", isDragging && "z-20 opacity-90")}>
      {editing && (
        <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 rounded-full bg-white/95 p-1 shadow-[var(--shadow-sm)] ring-1 ring-line">
          <button onClick={() => onMove(id, -1)} disabled={first} className="grid h-8 w-8 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 disabled:opacity-30" aria-label={`Subir ${label}`}>
            <ArrowUp size={15} />
          </button>
          <button onClick={() => onMove(id, 1)} disabled={last} className="grid h-8 w-8 place-items-center rounded-full text-ink-2 transition hover:bg-surface-2 disabled:opacity-30" aria-label={`Bajar ${label}`}>
            <ArrowDown size={15} />
          </button>
          <button ref={setActivatorNodeRef} {...attributes} {...listeners} className="grid h-8 w-8 cursor-grab touch-none place-items-center rounded-full bg-brand text-white active:cursor-grabbing" aria-label={`Arrastrar ${label}`}>
            <GripVertical size={16} />
          </button>
        </div>
      )}
      <div className={cn("rounded-[24px] transition", editing && "ring-2 ring-accent/40 ring-offset-2 ring-offset-bg", isDragging && "shadow-[var(--shadow-lg)]")}>{children}</div>
    </div>
  );
}
