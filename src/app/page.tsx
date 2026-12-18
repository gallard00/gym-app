import Link from "next/link";
import { LEVELS, LEVEL_INFO } from "@/lib/types";

export default function Home() {
  return (
    <>
      <h1>Elegí tu nivel</h1>
      <p className="muted">Cada nivel tiene sus rutinas, con cómo hacer cada ejercicio, series, repeticiones y peso.</p>
      <div className="levels">
        {LEVELS.map((level) => (
          <Link key={level} href={`/nivel/${level}`} className={`card level level-${level}`}>
            <h2>{LEVEL_INFO[level].label}</h2>
            <p>{LEVEL_INFO[level].summary}</p>
            <span className="cta">Ver rutinas →</span>
          </Link>
        ))}
      </div>
    </>
  );
}
