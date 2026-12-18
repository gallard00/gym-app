"use client";

import Link from "next/link";
import { useEffect } from "react";
import { EmptyState } from "@/components/ui/Feedback";

export default function RoutinesError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      title="No pudimos cargar las rutinas"
      action={
        <div className="row">
          <button type="button" className="btn btn-primary" onClick={() => retry()}>Reintentar</button>
          <Link href="/" className="btn">Volver al inicio</Link>
        </div>
      }
    >
      Revisá tu conexión y probá de nuevo.
    </EmptyState>
  );
}
