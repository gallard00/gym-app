import { Suspense } from "react";
import { LoadingState } from "@/components/ui/Feedback";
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
    <Suspense fallback={<LoadingState />}>
      <Logger params={params} />
    </Suspense>
  );
}
