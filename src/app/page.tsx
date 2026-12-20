import Link from "next/link";
import InstallPrompt from "@/components/InstallPrompt";
import { PageHeader } from "@/components/ui/Feedback";
import { LEVELS, LEVEL_INFO } from "@/lib/types";

export default function Home() {
  return (
    <>
      <PageHeader
        title="Elegí tu nivel"
        subtitle="Cada nivel tiene sus rutinas, con video de cada ejercicio, series, repeticiones y peso."
      />
      <InstallPrompt />
      <div className="levels">
        {LEVELS.map((level) => (
          <Link key={level} href={`/nivel/${level}`} className={`card level level-${level}`}>
            <h2>{LEVEL_INFO[level].label}</h2>
            <p>{LEVEL_INFO[level].summary}</p>
            <div className="level-meta">
              <span className="muted small">{LEVEL_INFO[level].days} días por semana</span>
              <span className="cta">Ver rutinas →</span>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
