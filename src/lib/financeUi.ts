import type { CostCategory, Expense } from "@/types";

/** Paleta categórica validada (orden fijo; el color sigue a la categoría, nunca al rango) */
export const CAT_COLOR: Record<CostCategory, string> = { materials: "#1b7a50", labor: "#3b6fd4", equipment: "#d18a1f", other: "#9a5fc9" };
export const CATS: CostCategory[] = ["materials", "labor", "equipment", "other"];
/** Un gasto cuenta en el presupuesto salvo que se haya sacado expresamente */
export const counted = (e: Expense) => e.counts !== false;

/** Consumo acumulado antes de empezar a registrar en la app (proyectos que ya venían en marcha) */
export const OPENING = "Consumo previo (antes de usar la app)";
export const isOpening = (e: Expense) => e.concept === OPENING;

/** Valor entregado que aún no está respaldado por factura (0 si no se registró factura o el gasto no cuenta). */
export const pendingOf = (e: { amount: number; invoiced?: number | null; counts?: boolean }) => (e.invoiced == null || e.counts === false ? 0 : Math.max(0, e.amount - e.invoiced));
