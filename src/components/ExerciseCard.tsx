import ExerciseSteps from "@/components/ExerciseSteps";
import ExerciseVideo from "@/components/ExerciseVideo";
import { formatRest, formatWeight, repUnitLabel } from "@/lib/format";
import type { RoutineExercise } from "@/lib/types";
import { parseVideoUrl } from "@/lib/video";

/** Tarjeta de un ejercicio dentro de una rutina: video, qué hacer (series/reps/peso/descanso) y pasos. */
export default function ExerciseCard({ item, index }: { item: RoutineExercise; index: number }) {
  const { exercise, sets, reps, weightKg, restSeconds } = item;
  const hasVideo = parseVideoUrl(exercise.videoUrl) !== null;

  return (
    <li className="card exercise">
      <ExerciseVideo url={exercise.videoUrl} title={exercise.name} />
      <div className="exercise-body">
        <div className="exercise-title">
          <span className="exercise-num" aria-hidden>{index}</span>
          <div>
            <h3>{exercise.name}</h3>
            <span className="tag">{exercise.muscleGroup}</span>
          </div>
        </div>
        <dl className="prescription">
          <div><dt>Series</dt><dd>{sets}</dd></div>
          <div><dt>{repUnitLabel(exercise.repUnit)}</dt><dd>{reps}</dd></div>
          <div><dt>Peso</dt><dd>{formatWeight(weightKg)}</dd></div>
          <div><dt>Descanso</dt><dd>{formatRest(restSeconds)}</dd></div>
        </dl>
        <ExerciseSteps steps={exercise.steps} defaultOpen={!hasVideo} />
      </div>
    </li>
  );
}
