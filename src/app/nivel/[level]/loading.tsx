/** Esqueleto mientras se cargan las rutinas. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Cargando rutinas" className="stack">
      <div className="skeleton" style={{ height: 48 }} />
      <div className="skeleton" style={{ height: 32, width: "60%" }} />
      {[0, 1, 2].map((i) => (
        <div key={i} className="skeleton" style={{ height: 320 }} />
      ))}
    </div>
  );
}
