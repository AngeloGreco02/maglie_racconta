import { SOCIAL_LINKS } from '@/lib/site';

// Piè di pagina comune a tutte le pagine pubbliche.
export default function Footer({ backLink = false }: { backLink?: boolean }) {
  return (
    <footer className="footer">
      <div className="wrap footer-inner">
        <div>
          <strong>MAGLIE RACCONTA</strong>
          <p>Un magazine indipendente dedicato alla città e alla sua comunità.</p>
          {backLink && <p><a href="/">← Torna alla home</a></p>}
        </div>
        <div className="footer-side">
          <nav className="footer-links" aria-label="Seguici">
            {SOCIAL_LINKS.map(link => <a key={link.name} href={link.href} target="_blank" rel="noopener noreferrer">{link.name}</a>)}
            <a href="/feed.xml">RSS</a>
            <a href="/collabora">Collabora</a>
            <a href="/privacy">Privacy</a>
          </nav>
          <small>Contenuti e opinioni sono responsabilità dei rispettivi autori.</small>
        </div>
      </div>
    </footer>
  );
}
