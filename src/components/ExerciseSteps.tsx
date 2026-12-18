/** Pasos de ejecución. Plegables por defecto; abiertos si no hay otra forma de ver la técnica. */
export default function ExerciseSteps({ steps, defaultOpen = false }: { steps: string[]; defaultOpen?: boolean }) {
  if (steps.length === 0) return null;
  return (
    <details className="howto" open={defaultOpen}>
      <summary>Cómo se hace ({steps.length} pasos)</summary>
      <ol className="steps">
        {steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
    </details>
  );
}
