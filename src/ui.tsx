import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Camera as BikeIcon, X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { useStore } from "./store";
import { isAdminRoute, isPublicRoute } from "./public-bootstrap";
import { money, promotionalPrice, slug, whatsapp, type Bike } from "./domain";
export function Brand() {
  const { state, settingsStatus } = useStore();
  const { pathname } = useLocation();
  const settingsRoute = isPublicRoute(pathname) || isAdminRoute(pathname) || pathname === "/acesso";
  const waitingForSettings = settingsRoute && (settingsStatus === "not-loaded" || settingsStatus === "loading");
  return (
    <Link to="/" className="brand" aria-label="Moreira Motos — início">
      {state.settings.logo ? (
        <img src={state.settings.logo} alt="Moreira Motos" />
      ) : waitingForSettings ? (
        <span className="brand-placeholder" aria-hidden="true" />
      ) : (
        <span>
          MOREIRA<span>MOTOS</span>
          <small>DUAS RODAS. NOVAS HISTÓRIAS.</small>
        </span>
      )}
    </Link>
  );
}

export function instagramLabel(value: string) {
  if (!value) return "Instagram";
  return value.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "@").replace(/\/$/, "");
}
export function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2a9.92 9.92 0 0 0-8.58 14.92L2 22l5.23-1.38A9.98 9.98 0 1 0 12.04 2Zm0 18.14a8.2 8.2 0 0 1-4.18-1.14l-.3-.18-3.1.82.83-3.02-.2-.31a8.2 8.2 0 1 1 6.95 3.83Zm4.5-6.14c-.25-.13-1.47-.73-1.7-.81-.23-.09-.4-.13-.56.12-.17.25-.64.81-.79.98-.14.17-.29.19-.54.06-.25-.12-1.05-.39-2-1.24-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.38.11-.5.11-.11.25-.3.37-.44.13-.15.17-.25.25-.42.08-.16.04-.31-.02-.44-.06-.12-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31s-.87.85-.87 2.08.89 2.41 1.01 2.58c.13.17 1.75 2.67 4.24 3.75.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.08.15-1.18-.06-.1-.23-.16-.48-.29Z"/></svg>;
}
export function WhatsApp({
  children = "Falar no WhatsApp",
  message = "Olá! Gostaria de conhecer as motocicletas da Moreira Motos.",
  className = "button",
  ...props
}: {
  children?: ReactNode;
  message?: string;
  className?: string;
}) {
  return (
    <a
      {...props}
      className={`${className} whatsapp-action`}
      href={whatsapp(message)}
      target="_blank"
      rel="noreferrer"
    >
      <WhatsAppIcon />
      {children}
      <ArrowUpRight size={17} />
    </a>
  );
}
export function Empty({
  title = "Nenhum resultado encontrado",
  children,
}: {
  title?: string;
  children?: ReactNode;
}) {
  return (
    <div className="empty">
      <BikeIcon size={38} />
      <h3>{title}</h3>
      <p>
        {children ||
          "Experimente ajustar os filtros ou cadastrar um novo registro."}
      </p>
    </div>
  );
}
export function Badge({ children }: { children: ReactNode }) {
  return <span className="badge">{children}</span>;
}
export function BikePhoto({ bike, variant = "thumbnail" }: { bike: Bike; variant?: "thumbnail" | "card" }) {
  return bike.photos.length ? (
    <img
      src={bike.imageVariants?.[0]?.[variant] ?? bike.photos[0]}
      alt={`${bike.brand} ${bike.model}`}
      loading="lazy"
    />
  ) : (
    <div className="no-photo">
      <BikeIcon size={64} strokeWidth={1} />
      <span>Foto do veículo a cadastrar</span>
    </div>
  );
}
export function BikeCard({ bike }: { bike: Bike }) {
  const { state } = useStore();
  const cardRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const card = cardRef.current;
    if (!card || !window.IntersectionObserver || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      const index = Array.from(card.parentElement?.children ?? []).indexOf(card);
      card.animate([{ opacity: .45, transform: "translateY(14px)" }, { opacity: 1, transform: "translateY(0)" }], { duration: 420, delay: Math.min(index % 6, 5) * 55, easing: "cubic-bezier(.16,1,.3,1)" });
      observer.disconnect();
    }, { threshold: .12 });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);
  const price = bike.promotionalPrice ?? promotionalPrice(bike, state.promotions);
  return (
    <article ref={cardRef} className="bike-card">
      <Link to={`/motos/${slug(bike)}`} className="bike-photo">
        <BikePhoto bike={bike} variant="card" />
        <span className="photo-badge">
          {bike.promotionalPrice !== undefined ? "Promoção" : price < bike.price ? "Oferta" : bike.condition}
        </span>
      </Link>
      <div className="bike-content">
        <span className="muted">{bike.brand}</span>
        <h3>
          <Link to={`/motos/${slug(bike)}`}>{bike.model}</Link>
        </h3>
        <p className="specs">
          {bike.year} <span>·</span> {bike.km.toLocaleString("pt-BR")} km{" "}
          <span>·</span> {bike.cc} cc
        </p>
        <div className="card-bottom">
          <div>
            {price < bike.price && <del>{money(bike.price)}</del>}
            <strong>{money(price)}</strong>
          </div>
          <Link
            className="icon-button"
            to={`/motos/${slug(bike)}`}
            aria-label={`Ver detalhes da ${bike.model}`}
          >
            <ArrowUpRight />
          </Link>
        </div>
      </div>
    </article>
  );
}
export function Notice() {
  const { notice, notify } = useStore();
  return notice ? (
    <div role="status" aria-live="polite" className="toast">
      {notice}
      <button aria-label="Fechar aviso" onClick={() => notify("")}>
        <X size={18} />
      </button>
    </div>
  ) : null;
}
export function PageTitle({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}
