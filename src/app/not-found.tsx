import Link from "next/link";
import { EmptyState } from "@/components/ui/Feedback";

export default function NotFound() {
  return (
    <EmptyState title="No encontramos esa página" action={<Link href="/" className="btn btn-primary">Volver a elegir nivel</Link>} />
  );
}
