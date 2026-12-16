import { Link, useLocation } from "react-router-dom";
import { ArrowUpRight, Camera as BikeIcon, MessageCircle, X } from "lucide-react";
import type { ReactNode } from "react";
import { useStore } from "./store";
import { isAdminRoute, isPublicRoute } from "./public-bootstrap";
import { money, promotionalPrice, slug, whatsapp, type Bike } from "./domain";
export function Brand() {
  const { state, settingsStatus } = useStore();
  const { pathname } = useLocation();
  const settingsRoute = isPublicRoute(pathname) || isAdminRoute(pathname);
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
  const { state } = useStore();
  return (
    <a
      {...props}
      className={className}
      href={whatsapp(state.settings.whatsapp, message)}
      target="_blank"
      rel="noreferrer"
    >
      <MessageCircle size={18} />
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
export function BikePhoto({ bike }: { bike: Bike }) {
  return bike.photos.length ? (
    <img
      src={bike.photos[0]}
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
  const price = promotionalPrice(bike, state.promotions);
  return (
    <article className="bike-card">
      <Link to={`/motos/${slug(bike)}`} className="bike-photo">
        <BikePhoto bike={bike} />
        <span className="photo-badge">
          {price < bike.price ? "Oferta" : bike.condition}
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
    <div role="status" className="toast">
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
