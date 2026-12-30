"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Building2, Check, ChevronDown, ClipboardList, Coins, HardHat, Layers, Package, Users } from "lucide-react";
import { useState } from "react";
import { useProjectStore } from "@/stores/projectStore";
import { useAuth, useCan } from "@/stores/authStore";
import { useUI } from "@/stores/uiStore";
import { SETUP_STEPS } from "@/lib/setup";
import { cn } from "@/lib/format";
import { GlassButton, ProgressBar } from "@/components/ui/primitives";
import { useSetupProgress } from "./SetupWizard";

const APPLE = [0.32, 0.72, 0, 1] as const;
const STEP_ICONS = { general: Building2, team: Users, stages: Layers, tasks: ClipboardList, budget: Coins, inventory: Package, quotes: HardHat };

const OPEN_KEY = "rc-setup-open";
const readOpen = () => {
  try {
    return localStorage.getItem(OPEN_KEY) === "1";
  } catch {
    return false;
  }
};

/** Tarjeta "Completa tu proyecto": colapsada por defecto para no quitar espacio; se abre al tocarla. Desaparece cuando todos los pasos están resueltos. */
export function SetupProgressCard() {
  const progress = useSetupProgress();
  const openSetup = useUI((s) => s.openSetup);
  const remote = useProjectStore((s) => s.source === "remote");
  const [open, setOpen] = useState(readOpen);
  if (!remote || !progress.project || progress.complete) return null;
  const pct = Math.round(progress.fraction * 100);
  const toggle = () => {
    setOpen((v) => {
      try {
        localStorage.setItem(OPEN_KEY, v ? "0" : "1");
      } catch {
        /* sin almacenamiento */
      }
      return !v;
    });
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: -8, filter: "blur(6px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.7, ease: APPLE }}
      className="surface-card mb-6 overflow-hidden"
      aria-label="Progreso de configuración del proyecto"
    >
      <button onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-4 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold text-ink">Completa tu proyecto</span>
          <span className="mt-0.5 block truncate text-[13px] text-ink-2">
            {progress.resolved} de {progress.total} pasos · <strong className="font-medium text-ink">{progress.next?.title}</strong>
          </span>
          <span className="mt-2.5 flex items-center gap-3">
            <ProgressBar value={progress.fraction} height={6} label="Progreso de configuración" />
            <span className="tabular shrink-0 text-[13px] font-semibold whitespace-nowrap text-brand">{pct}%</span>
          </span>
        </span>
        <ChevronDown size={20} className={cn("shrink-0 text-ink-2 transition-transform duration-300", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: APPLE }} className="overflow-hidden">
            <div className="flex flex-col gap-4 px-5 pb-5 lg:flex-row lg:items-center">
              <ol className="flex flex-1 flex-wrap gap-1.5">
                {progress.statuses.map(({ step, status }) => {
                  const Icon = STEP_ICONS[step.id];
                  return (
                    <li key={step.id}>
                      <button
                        onClick={() => openSetup(step.id)}
                        className={cn(
                          "inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium transition",
                          status === "done" ? "bg-accent-soft text-[#13704a]" : status === "skipped" ? "bg-surface-2 text-ink-3" : "bg-white text-ink-2 ring-1 ring-line hover:text-ink hover:ring-accent",
                        )}
                      >
                        {status === "done" ? <Check size={14} strokeWidth={2.5} /> : <Icon size={14} />}
                        {step.short}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <GlassButton variant="primary" size="lg" trailing={<ArrowRight size={17} />} onClick={() => openSetup(progress.next?.id ?? "general")}>
                Continuar
              </GlassButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}

/** Estado vacío cuando aún no hay proyectos en la base de datos. */
export function NoProjects() {
  const openSetup = useUI((s) => s.openSetup);
  const canCreate = useCan("projects.manage");
  const firstName = useAuth((s) => s.profile?.firstName);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16, filter: "blur(8px)" }}
      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      transition={{ duration: 0.9, ease: APPLE }}
      className="surface-card mx-auto mt-6 max-w-[880px] p-8 sm:p-12"
    >
      <h1 className="text-[32px] leading-[1.1] font-semibold tracking-[-0.03em] text-ink">{firstName ? `Hola, ${firstName}` : "Bienvenido"}</h1>
      <p className="mt-3 max-w-[560px] text-[15px] leading-relaxed text-ink-2">
        {canCreate ? "Aún no hay proyectos. Te guiaremos paso a paso para cargar tu primera obra con toda su información." : "Aún no hay proyectos cargados. Cuando un administrador o director cree uno, lo verás aquí."}
      </p>
      <ol className="mt-8 grid gap-3 sm:grid-cols-2">
        {SETUP_STEPS.map((s, i) => {
          const Icon = STEP_ICONS[s.id];
          return (
            <li key={s.id} className="flex gap-3 rounded-[16px] bg-surface-2/60 p-4">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[11px] bg-white text-brand ring-1 ring-line">
                <Icon size={17} />
              </span>
              <span>
                <span className="block text-[14px] font-medium text-ink">
                  {i + 1}. {s.title}
                  {s.optional && <span className="ml-1.5 text-[11px] font-normal text-ink-3">opcional</span>}
                </span>
                <span className="mt-0.5 block text-[12px] leading-snug text-ink-2">{s.why}</span>
              </span>
            </li>
          );
        })}
      </ol>
      {canCreate && (
        <GlassButton variant="primary" size="lg" className="mt-8" trailing={<ArrowRight size={17} />} onClick={() => openSetup("general", true)}>
          Crear mi primer proyecto
        </GlassButton>
      )}
    </motion.section>
  );
}
