import Link from "next/link";
import { notFound } from "next/navigation";
import { getRoutinesByLevel } from "@/lib/routines";
import { LEVELS, LEVEL_INFO, isLevel, type RoutineExercise } from "@/lib/types";

// Revalida cada 5 minutos para tomar cambios hechos en Supabase.
export const revalidate = 300;

export function generateStaticParams() {
  return LEVELS.map((level) => ({ level }));
}

export default async function LevelPage({ params }: { params: Promise<{ level: string }> }) {
  const { level } = await params;
  if (!isLevel(level)) notFound();

  const routines = await getRoutinesByLevel(level);

  return (
    <>
      <nav className="levelnav" aria-label="Niveles">
        {LEVELS.map((l) => (
          <Link key={l} href={`/nivel/${l}`} className={l === level ? "active" : undefined} aria-current={l === level ? "page" : undefined}>
            {LEVEL_INFO[l].label}
          </Link>
        ))}
      </nav>

      <h1>Rutinas · {LEVEL_INFO[level].label}</h1>
      <p className="muted">{LEVEL_INFO[level].summary}</p>

      {routines.length === 0 && <p>Todavía no hay rutinas para este nivel.</p>}

      {routines.map((routine) => (
        <section key={routine.id} className="routine">
          <h2>{routine.name}</h2>
          <p className="muted">{routine.description}</p>
          <ol className="exercises">
            {routine.exercises.map((re) => (
              <ExerciseItem key={re.position} item={re} />
            ))}
          </ol>
        </section>
      ))}
    </>
  );
}

function ExerciseItem({ item }: { item: RoutineExercise }) {
  const { exercise, sets, reps, weightKg, restSeconds } = item;
  return (
    <li className="card exercise">
      <div className="exercise-head">
        <div>
          <h3>{exercise.name}</h3>
          <span className="tag">{exercise.muscleGroup}</span>
        </div>
        <dl className="stats">
          <div><dt>Series</dt><dd>{sets}</dd></div>
          <div><dt>{exercise.repUnit === "segundos" ? "Segundos" : "Reps"}</dt><dd>{reps}</dd></div>
          <div><dt>Peso</dt><dd>{weightKg === null ? "Corporal" : `${weightKg} kg`}</dd></div>
          <div><dt>Descanso</dt><dd>{restSeconds} s</dd></div>
        </dl>
      </div>
      <details>
        <summary>Cómo se hace</summary>
        <ol className="steps">
          {exercise.steps.map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      </details>
    </li>
  );
}
