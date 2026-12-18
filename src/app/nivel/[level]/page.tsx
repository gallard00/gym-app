import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ExerciseCard from "@/components/ExerciseCard";
import { EmptyState, PageHeader } from "@/components/ui/Feedback";
import { getRoutinesByLevel } from "@/lib/routines";
import { LEVELS, LEVEL_INFO, isLevel } from "@/lib/types";

// Revalida cada 5 minutos para tomar cambios hechos en Supabase.
export const revalidate = 300;

type Props = { params: Promise<{ level: string }> };

export function generateStaticParams() {
  return LEVELS.map((level) => ({ level }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { level } = await params;
  return { title: isLevel(level) ? `Rutinas ${LEVEL_INFO[level].label}` : "Rutinas" };
}

export default async function LevelPage({ params }: Props) {
  const { level } = await params;
  if (!isLevel(level)) notFound();

  const routines = await getRoutinesByLevel(level);
  const info = LEVEL_INFO[level];

  return (
    <>
      <nav className="segmented" aria-label="Niveles">
        {LEVELS.map((l) => (
          <Link key={l} href={`/nivel/${l}`} aria-current={l === level ? "page" : undefined}>
            {LEVEL_INFO[l].label}
          </Link>
        ))}
      </nav>

      <PageHeader title={`Rutinas · ${info.label}`} subtitle={`${info.summary} ${info.days} días por semana.`} />

      {routines.length === 0 && (
        <EmptyState title="Todavía no hay rutinas para este nivel">Probá con otro nivel mientras tanto.</EmptyState>
      )}

      {routines.map((routine) => (
        <section key={routine.id} className="routine" aria-labelledby={`r-${routine.id}`}>
          <div className="routine-head">
            <h2 id={`r-${routine.id}`}>{routine.name}</h2>
            <p>{routine.description}</p>
          </div>
          <ol className="exercises">
            {routine.exercises.map((re, i) => (
              <ExerciseCard key={re.position} item={re} index={i + 1} />
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}
