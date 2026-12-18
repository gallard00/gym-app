import { Suspense } from "react";
import AuthGate from "@/components/AuthGate";
import SessionLogger from "@/components/SessionLogger";

export const metadata = { title: "Registrar entrenamiento" };

async function Logger({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AuthGate>
      <SessionLogger sessionId={id} />
    </AuthGate>
  );
}

export default function SesionPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p style={{ padding: "1rem" }}>Cargando…</p>}>
      <Logger params={params} />
    </Suspense>
  );
}
