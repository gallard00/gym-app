import AuthGate from "@/components/AuthGate";
import AdminPanel from "@/components/AdminPanel";

export const metadata = { title: "Administrador", robots: { index: false } };

export default function AdminPage() {
  return (
    <AuthGate>
      <AdminPanel />
    </AuthGate>
  );
}
