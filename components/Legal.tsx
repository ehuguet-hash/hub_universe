import legal from "@/lib/legal.json";

type Doc = { titre: string; maj: string; sections: [string, string][] };

// Page légale publique (texte partagé avec l'application : lib/legal.json)
export default function Legal({ k }: { k: "mentions" | "cgu" | "rgpd" | "cookies" }) {
  const d = (legal as unknown as Record<string, Doc>)[k];
  return (
    <main className="wrap" style={{ maxWidth: 760 }}>
      <div className="top"><a className="brand" href="/" style={{ textDecoration: "none", color: "inherit" }}><i />Hub Universe</a></div>
      <h1 style={{ fontSize: 30 }}>{d.titre}</h1>
      <p className="lead">Mise à jour : {d.maj}</p>
      {d.sections.map(([t, x]) => (
        <section key={t} style={{ marginTop: 18 }}>
          <h3 style={{ marginBottom: 6 }}>{t}</h3>
          <p style={{ lineHeight: 1.6, margin: 0 }}>{x}</p>
        </section>
      ))}
      <p className="sub" style={{ marginTop: 28 }}>
        <a href="/mentions-legales">Mentions légales</a> · <a href="/cgu">Conditions d&apos;utilisation</a> · <a href="/confidentialite">Confidentialité</a>
      </p>
    </main>
  );
}
