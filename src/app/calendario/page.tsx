import { Suspense } from "react";
import { LoadingState } from "@/components/ui/Feedback";
import AuthGate from "@/components/AuthGate";
import TrainingCalendar from "@/components/TrainingCalendar";

export const metadata = { title: "Calendario de entrenamientos" };

// El calendario depende de la fecha de hoy y de tus datos, así que se arma en cada visita.
export default function CalendarioPage() {
  return (
    <Suspense fallback={<LoadingState label="Cargando calendario…" />}>
      <AuthGate>
        <TrainingCalendar />
      </AuthGate>
    </Suspense>
  );
}
