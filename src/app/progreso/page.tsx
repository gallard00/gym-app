import AuthGate from "@/components/AuthGate";
import ProgressView from "@/components/ProgressView";

export const metadata = { title: "Progreso" };

export default function ProgresoPage() {
  return (
    <AuthGate>
      <ProgressView />
    </AuthGate>
  );
}
