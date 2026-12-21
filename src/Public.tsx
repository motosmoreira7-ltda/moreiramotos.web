import { useEffect, useRef, useState } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useParams,
  useSearchParams,
  useNavigate,
} from "react-router-dom";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  Menu,
  X,
  SlidersHorizontal,
  ChevronLeft,
  ShieldCheck,
  RefreshCw,
  Calculator,
  Instagram,
  MapPin,
  Clock,
  Banknote,
  CreditCard,
  Landmark,
  Zap,
  LockKeyhole,
} from "lucide-react";
import { useStore } from "./store";
import { loadPublicMotorcycle, motorcycleIdFromSlug } from "./supabase-data";
import { available, money, slug, tradeEvaluationMessage, whatsapp } from "./domain";
import { Brand, WhatsApp, WhatsAppIcon, BikeCard, BikePhoto, Empty, instagramLabel } from "./ui";
import { SimulationPanel } from "./Simulation";
import { MarkdownContent } from "./markdown";
export function selectHomeBikes<T extends { id: string; featured: boolean }>(bikes: T[], limit = 3) {
  return [...bikes.filter((bike) => bike.featured), ...bikes.filter((bike) => !bike.featured)]
    .filter((bike, index, all) => all.findIndex((item) => item.id === bike.id) === index)
    .slice(0, limit);
}
export function PublicLayout() {
  const [open, setOpen] = useState(false);
  const { state } = useStore();
  const s = state.settings;
  return (
    <>
      <header className="public-header">
        <Brand />
        <button
          className="menu-toggle"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Fechar menu" : "Abrir menu"}
          aria-expanded={open}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav className={open ? "is-open" : ""} onClick={() => setOpen(false)}>
          <NavLink to="/" end>
            Início
          </NavLink>
          <NavLink to="/motos">Motocicletas</NavLink>
          <NavLink to="/financiamento">Financiamento</NavLink>
          <NavLink to="/troca">Troque sua moto</NavLink>
          <NavLink to="/sobre">Sobre nós</NavLink>
        </nav>
        <WhatsApp className="button compact">Fale com a gente</WhatsApp>
      </header>
      <main id="conteudo">
        <Outlet />
      </main>
      <footer>
        <div className="footer-main">
          <div>
            <Brand />
            <p>
              Sua próxima história começa
              <br />
              sobre duas rodas.
            </p>
          </div>
          <div>
            <h3>Explore</h3>
            <Link to="/motos">Nossas motocicletas</Link>
            <Link to="/financiamento">Financiamento</Link>
            <Link to="/troca">Avalie sua troca</Link>
            <Link to="/acesso">Área comercial</Link>
          </div>
          <div>
            <h3>Formas de pagamento</h3>
            <ul className="footer-payments">
              <li><Zap size={17} aria-hidden="true" /> Pix</li>
              <li><Banknote size={17} aria-hidden="true" /> Dinheiro</li>
              <li><CreditCard size={17} aria-hidden="true" /> Cartão de crédito</li>
              <li><Landmark size={17} aria-hidden="true" /> Financiamento</li>
            </ul>
          </div>
          <div className="footer-contact">
            <h3>Vamos conversar</h3>
            <WhatsApp className="text-link">{s.whatsapp || "Falar no WhatsApp"}</WhatsApp>
            {s.instagram && (
              <a href={s.instagram} target="_blank" rel="noreferrer">
                <Instagram size={16} /> {instagramLabel(s.instagram)}
              </a>
            )}
            {s.address && (
              <p>
                <MapPin size={16} />
                {s.address}
              </p>
            )}
            {s.hours && (
              <p>
                <Clock size={16} />
                {s.hours}
              </p>
            )}
          </div>
        </div>
        <div className="footer-security"><h3>Segurança</h3><div><LockKeyhole size={20} aria-hidden="true" /><span><strong>Conexão HTTPS</strong><small>Conexão criptografada com o site</small></span></div></div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {s.name}.
          </span>
          <Link to="/privacidade">Privacidade</Link>
          <span className="footer-credit">Desenvolvido por <img src="/nexora-white.png" alt="NEXORA" /></span>
        </div>
      </footer>
      <WhatsApp className="floating-whatsapp">Conversar</WhatsApp>
    </>
  );
}
// Traced on the unlit frame, relative to its plate crop (310, 40).
// Start at the bottom centre and follow the rim clockwise.
const plateRim = `
  M329 443 H78
  C61 453 34 442 40 415 L71 317
  C60 282 65 246 83 218 C109 175 161 149 217 159
  Q232 160 233 141 Q236 113 267 106
  C278 79 308 64 336 74 Q341 76 346 72
  Q358 63 392 62 Q397 62 404 56
  C432 33 463 74 434 105 L436 130
  Q438 157 488 147 Q520 140 531 174
  Q569 175 595 204 C623 216 633 261 603 275
  Q604 295 597 313 C628 320 635 345 617 377
  Q621 391 615 403 C636 435 606 456 586 443
  H329 Z
`;

function HeroMedia() {
  const frame = useRef<HTMLDivElement>(null);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setAnimate(!motion.matches);
    sync();
    motion.addEventListener("change", sync);
    return () => motion.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    const media = frame.current;
    const video = media?.querySelector("video");
    if (!animate || !media || !video) return;

    let pending = 0;
    let current: number | undefined;
    let lastTime = 0;
    const update = (now: number) => {
      pending = 0;
      // On phones the media sits below the copy. Finish while the logo is still visible.
      const range = media.offsetTop + Math.round(media.offsetHeight * 0.25);
      const target = Math.max(0, Math.min(1, window.scrollY / range));
      // Smooth wheel steps with a short, frame-rate-independent response.
      const elapsed = now - lastTime;
      const weight = 1 - Math.exp(-(elapsed > 100 ? 16 : elapsed) / 18);
      lastTime = now;
      current = current === undefined ? target : current + (target - current) * weight;
      if (Math.abs(target - current) < 0.0001) current = target;
      else schedule();
      const progress = current;
      media.style.setProperty("--hero-progress", String(progress));
      if (video.readyState < 1 || video.seeking) return;

      // The clip has 49 frames at 24 fps. Seek inside the frame, never to EOF.
      const time = (Math.round(progress * 48) + 0.5) / 24;
      if (Math.abs(video.currentTime - time) > 1 / 48) video.currentTime = time;
    };
    const schedule = () => {
      if (!pending) pending = requestAnimationFrame(update);
    };
    const stop = () => {
      video.removeEventListener("loadedmetadata", schedule);
      video.removeEventListener("seeked", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      current = undefined;
      cancelAnimationFrame(pending);
      pending = 0;
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return stop();
      video.addEventListener("loadedmetadata", schedule);
      video.addEventListener("seeked", schedule);
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", schedule);
      schedule();
    });
    observer.observe(media);
    return () => {
      observer.disconnect();
      stop();
      media.style.removeProperty("--hero-progress");
    };
  }, [animate]);

  return (
    <div className="hero-image" ref={frame} aria-hidden="true">
      {animate && (
        <div className="hero-zoom">
          <div className="hero-scene">
            <video muted playsInline preload="auto" poster="/images/moreira-hero-poster.webp">
              <source src="/videos/moreira-hero.mp4" type="video/mp4" />
            </video>
            <svg viewBox="0 0 1280 720" fill="none">
              {/* Cover the baked-in light but keep the scrubbed floor reflection. */}
              <image href="/images/moreira-hero-plate.webp" width="1280" height="720" />
              <defs><path id="hero-rim" d={plateRim} pathLength="1" /></defs>
              <g transform="translate(310 40)" strokeLinecap="round" strokeLinejoin="round">
                <use href="#hero-rim" stroke="#ff1414" strokeWidth="28" opacity=".04" />
                <use href="#hero-rim" stroke="#ff1414" strokeWidth="19" opacity=".07" />
                <use href="#hero-rim" stroke="#ff1414" strokeWidth="13" opacity=".14" />
                <use href="#hero-rim" stroke="#ff1919" strokeWidth="8" opacity=".32" />
                <use href="#hero-rim" stroke="#ff3731" strokeWidth="4.5" />
                <use href="#hero-rim" stroke="#ffddd1" strokeWidth="2" />
              </g>
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}

export function Home() {
  const navigate = useNavigate();
  const { state, publicBikes, publicOfferBikes, publicStatus, refreshPublic } = useStore();
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");
  const bikes = publicBikes.filter(available);
  return (
    <>
      <section className="hero">
        <div className="hero-content">
          <p className="hero-kicker">Desde 1990.</p>
          <span className="hero-accent" aria-hidden="true" />
          <h1>
            Referência em qualidade
            <br />
            <em>e compromisso!</em>
          </h1>
          <p>
            Tradição e confiança sobre duas rodas.
            <br /> A Moreira Motos continua ao seu lado, sempre.
          </p>
          <div className="actions">
            <Link to="/motos" className="button">
              Ver motocicletas <ArrowUpRight size={19} />
            </Link>
            <WhatsApp className="button outline whatsapp-home-action">
              Conversar com a equipe
            </WhatsApp>
          </div>
        </div>
        <HeroMedia />
      </section>
      <form className="quick-search" onSubmit={event=>{event.preventDefault();navigate(`/motos?${new URLSearchParams({busca:search,marca:brand})}`);}}>
        <div className="search-intro">
          <Search />
          <strong>
            Encontre a sua
            <br />
            próxima moto
          </strong>
        </div>
        <label>
          O que você procura?
          <input
            name="busca"
            placeholder="Modelo ou marca"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
        <label>
          Marca
          <select
            name="marca"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          >
            <option value="">Todas as marcas</option>
            <option>Honda</option>
            <option>Yamaha</option>
          </select>
        </label>
        <button className="button">
          Buscar motocicletas <ArrowRight size={18} />
        </button>
      </form>
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Encontre sua próxima conquista.</h2>
            <p>Consulte as motocicletas disponíveis no estoque atual.</p>
          </div>
          <Link className="text-link" to="/motos">
            Ver todas as motos <ArrowUpRight size={20} />
          </Link>
        </div>
        {publicStatus === "loading" || publicStatus === "not-loaded" ? <p role="status">Carregando motocicletas…</p> : publicStatus === "error" ? <div className="empty"><h3>Não foi possível carregar as motocicletas</h3><button className="button" onClick={() => void refreshPublic()}>Tentar novamente</button></div> : <div className="bike-grid">{selectHomeBikes(bikes, 3).map((b) => <BikeCard key={b.id} bike={b} />)}</div>}
        <p className="caption">
          Consulte as motocicletas disponíveis no estoque atual.
        </p>
      </section>
      <section className="ownership">
        <div>
          <h2>
            Seu próximo caminho
            <br />
            pode começar aqui.
          </h2>
          <p>
            Uma escolha importante merece uma conversa de verdade. Conheça as
            possibilidades para dar o próximo passo.
          </p>
        </div>
        <div className="ownership-options">
          <Link to="/financiamento">
            <ShieldCheck />
            <div>
              <h3>Vamos falar de financiamento?</h3>
              <p>
                Consulte as possibilidades com nossa equipe.
                <br />
                Sujeito a análise e aprovação.
              </p>
            </div>
            <ArrowUpRight />
          </Link>
          <Link to="/troca">
            <RefreshCw />
            <div>
              <h3>Sua moto pode fazer parte da troca.</h3>
              <p>
                Conte para a gente sobre seu veículo
                <br />e solicite uma avaliação.
              </p>
            </div>
            <ArrowUpRight />
          </Link>
        </div>
      </section>
      <section className="section">
        <div className="section-heading">
          <div>
            <h2>Um novo motivo para acelerar.</h2>
            <p>Veja como as ofertas serão apresentadas no catálogo.</p>
          </div>
          <Link to="/motos?ofertas=1" className="text-link">
            Explorar ofertas <ArrowUpRight size={20} />
          </Link>
        </div>
        {publicOfferBikes.length ? (
          <div className="bike-grid">
            {publicOfferBikes.map((offer) => <article className="bike-card" key={offer.id}>
              <Link to={`/motos/${slug(offer)}`} className="bike-photo">
                <img src={offer.imageVariants?.[0]?.card ?? offer.photos[0]} alt={`${offer.brand} ${offer.model}`} loading="lazy" />
                <span className="photo-badge">Oferta</span>
              </Link>
              <div className="bike-content"><span className="muted">{offer.brand}</span><h3><Link to={`/motos/${slug(offer)}`}>{offer.model}</Link></h3><p className="specs">{offer.version || `${offer.year} · ${offer.condition}`}</p><div className="card-bottom"><div><strong>{money(offer.price)}</strong></div><Link className="icon-button" to={`/motos/${slug(offer)}`} aria-label={`Ver oferta da ${offer.model}`}><ArrowUpRight /></Link></div></div>
            </article>)}
          </div>
        ) : <p className="catalog-empty">Novas ofertas serão apresentadas aqui.</p>}
      </section>
      <section className="about-callout">
        <div>
          <h2>
            Mais que escolher uma moto.
            <br />
            Escolher o próximo capítulo.
          </h2>
          <MarkdownContent source={state.settings.about} className="about-markdown" />
          <Link to="/sobre" className="text-link">
            Conheça a Moreira Motos <ArrowUpRight size={20} />
          </Link>
        </div>
        <div className="contact-panel">
          <h3>Vamos encontrar sua próxima moto?</h3>
          <p>Fale com a equipe e tire suas dúvidas.</p>
          <WhatsApp />
        </div>
      </section>
    </>
  );
}
export function Catalog() {
  const { publicBikes, publicTotal, publicStatus, refreshPublic } = useStore();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const get = (k: string) => params.get(k) || "";
  function update(k: string, v: string) {
    setParams((p) => {
      if (v) p.set(k, v);
      else p.delete(k);
      if (k !== "page") p.delete("page");
      return p;
    });
  }
  const bikes = publicBikes;
  const page = Math.max(Number(get("page") || 1), 1);
  const pageCount = Math.max(Math.ceil(publicTotal / 12), 1);
  const catalogQuery = {
    page, pageSize: 12, search: get("busca") || undefined, brand: get("marca") || undefined,
    condition: get("condicao") || undefined, minPrice: get("min") ? Number(get("min")) : undefined,
    maxPrice: get("max") ? Number(get("max")) : undefined, minYear: get("ano") ? Number(get("ano")) : undefined,
    maxKm: get("km") ? Number(get("km")) : undefined, offersOnly: get("ofertas") === "1",
    order: get("ordem") === "menor" ? "lowest" as const : get("ordem") === "maior" ? "highest" as const : get("ordem") === "ano" ? "year" as const : "recent" as const,
  };
  const pages = Array.from({ length: pageCount }, (_, index) => index + 1)
    .filter((item) => item === 1 || item === pageCount || Math.abs(item - page) <= 2);
  function goToPage(nextPage: number) {
    setParams((p) => { p.set("page", String(Math.min(Math.max(nextPage, 1), pageCount))); return p; });
    document.querySelector(".catalog-grid")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  return (
    <section className="section catalog">
      <div className="page-title">
        <div>
          <h1>Qual é a sua próxima moto?</h1>
          <p>Explore, compare e encontre a que tem a sua cara.</p>
        </div>
      </div>
      <div className="catalog-layout">
        <aside className={filtersOpen ? "filters open" : "filters"}>
          <h2>
            <SlidersHorizontal size={19} /> Filtre sua busca
          </h2>
          <label>
            Modelo ou marca
            <input
              placeholder="O que você procura?"
              value={get("busca")}
              onChange={(e) => update("busca", e.target.value)}
            />
          </label>
          <label>
            Marca
            <select
              value={get("marca")}
              onChange={(e) => update("marca", e.target.value)}
            >
              <option value="">Todas as marcas</option>
              {[...new Set(publicBikes.map((b) => b.brand))].map((b) => (
                <option key={b}>{b}</option>
              ))}
            </select>
          </label>
          <label>
            Condição
            <select
              value={get("condicao")}
              onChange={(e) => update("condicao", e.target.value)}
            >
              <option value="">Todas</option>
              <option>Nova</option>
              <option>Usada</option>
            </select>
          </label>
          <div className="two-col">
            <label>
              Preço mínimo
              <input
                type="number"
                min="0"
                placeholder="R$ 0"
                value={get("min")}
                onChange={(e) => update("min", e.target.value)}
              />
            </label>
            <label>
              Preço máximo
              <input
                type="number"
                min="0"
                placeholder="Sem limite"
                value={get("max")}
                onChange={(e) => update("max", e.target.value)}
              />
            </label>
          </div>
          <label>
            Ano a partir de
            <input
              type="number"
              min="1950"
              placeholder="Todos os anos"
              value={get("ano")}
              onChange={(e) => update("ano", e.target.value)}
            />
          </label>
          <label>
            Quilometragem até
            <input
              type="number"
              min="0"
              placeholder="Sem limite"
              value={get("km")}
              onChange={(e) => update("km", e.target.value)}
            />
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={!!get("ofertas")}
              onChange={(e) => update("ofertas", e.target.checked ? "1" : "")}
            />{" "}
            Somente ofertas
          </label>
          <button className="button outline" onClick={() => setParams({})}>
            Limpar filtros
          </button>
        </aside>
        <div>
          <div className="results-header">
            <span>{publicTotal ? `Exibindo ${(page - 1) * 12 + 1}–${Math.min(page * 12, publicTotal)} de ${publicTotal} motos` : "Nenhuma moto encontrada"}</span>
            <button
              className="filter-toggle"
              onClick={() => setFiltersOpen(!filtersOpen)}
            >
              <SlidersHorizontal size={17} /> Filtros
            </button>
            <label className="sort">
              Ordenar por
              <select
                value={get("ordem")}
                onChange={(e) => update("ordem", e.target.value)}
              >
                <option value="">Mais recentes</option>
                <option value="menor">Menor preço</option>
                <option value="maior">Maior preço</option>
                <option value="ano">Maior ano</option>
              </select>
            </label>
          </div>
          {publicStatus === "loading" || publicStatus === "not-loaded" ? <p role="status">Carregando motocicletas…</p> : publicStatus === "error" ? <div className="empty"><h3>Não foi possível carregar as motocicletas</h3><button className="button" onClick={() => void refreshPublic(catalogQuery)}>Tentar novamente</button></div> : bikes.length ? (
            <div className="bike-grid catalog-grid">
              {bikes.map((b) => (
                <BikeCard key={b.id} bike={b} />
              ))}
            </div>
          ) : (
            <Empty />
          )}
          {publicStatus === "loaded" && pageCount > 1 && <nav className="catalog-pagination" aria-label="Paginação do catálogo">
            <button className="pagination-button" onClick={() => goToPage(page - 1)} disabled={page === 1} aria-label="Página anterior">‹</button>
            {pages.map((item, index) => <span key={item}>{index > 0 && item - pages[index - 1] > 1 && <span className="pagination-ellipsis" aria-hidden="true">…</span>}<button className="pagination-button" onClick={() => goToPage(item)} aria-current={item === page ? "page" : undefined} aria-label={`Página ${item}`}>{item}</button></span>)}
            <button className="pagination-button" onClick={() => goToPage(page + 1)} disabled={page === pageCount} aria-label="Próxima página">›</button>
          </nav>}
        </div>
      </div>
    </section>
  );
}
export function Detail() {
  const { publicBikes } = useStore();
  const { slug: route } = useParams();
  const [bike, setBike] = useState<ReturnType<typeof useStore>["state"]["bikes"][number] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const id = motorcycleIdFromSlug(route);
  // The detail state mirrors an asynchronous route-driven request.
  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLoading(true); setLoadError(""); setBike(null);
    if (!id) { setLoading(false); return; }
    void loadPublicMotorcycle(id).then((result) => { if (active) setBike(result && available(result) ? result : null); }).catch((error) => { if (active) setLoadError(error instanceof Error ? error.message : "Não foi possível carregar a motocicleta."); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);
  const [photo, setPhoto] = useState(0);
  const [simulationOpen, setSimulationOpen] = useState(false);
  if (loading) return <section className="section"><p role="status">Carregando motocicleta…</p></section>;
  if (loadError) return <section className="section"><div className="empty"><h3>Não foi possível carregar a motocicleta</h3><p>{loadError}</p><Link to="/motos">Voltar às motocicletas</Link></div></section>;
  if (!bike)
    return (
      <section className="section">
        <Empty title="Motocicleta não disponível">
          <Link to="/motos">Voltar ao catálogo</Link>
        </Empty>
      </section>
    );
  return (
    <section className="section detail">
      <Link to="/motos" className="text-link">
        <ChevronLeft size={17} /> Voltar às motocicletas
      </Link>
      <div className="detail-grid">
        <div>
          <div className="detail-photo">
            {bike.photos.length ? (
              <img
                src={bike.imageVariants?.[photo]?.product || bike.photos[photo] || bike.photos[0]}
                alt={`${bike.brand} ${bike.model}, foto ${photo + 1}`}
              />
            ) : (
              <BikePhoto bike={bike} />
            )}
          </div>
          {bike.photos.length > 1 && (
            <div className="thumbnails">
              {bike.photos.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setPhoto(i)}
                  aria-label={`Ver foto ${i + 1}`}
                  aria-pressed={photo === i}
                >
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <span className="badge">
            {bike.condition} · {bike.status}
          </span>
          <h1>
            {bike.brand}
            <br />
            {bike.model}
          </h1>
          <p>{bike.version}</p>
          <div className="detail-price">
            <strong>{money(bike.price)}</strong>
          </div>
          <WhatsApp
            message={`🏍️ Olá! Tenho interesse na motocicleta ${bike.brand} ${bike.model} (${bike.year}).`}
          >
            Consultar disponibilidade real
          </WhatsApp>
          <Link to="/troca" className="button outline full">
            Quero avaliar minha troca <RefreshCw size={18} />
          </Link>
            <button className="button outline full" onClick={() => setSimulationOpen(true)}>
              <Calculator size={18} /> Simular condições de compra
            </button>
          <dl className="spec-grid">
            {[
              ["Ano/modelo", `${bike.manufacture}/${bike.year}`],
              ["Quilometragem", `${bike.km.toLocaleString("pt-BR")} km`],
              ["Cilindrada", `${bike.cc} cc`],
              ["Cor", bike.color],
              ["Combustível", bike.fuel],
              ["Condição", bike.condition],
            ].map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      {(() => {
        const details = (typeof bike.features === "string" ? bike.features : "").split(";").map((item) => item.trim()).filter(Boolean);
        const description = typeof bike.description === "string" ? bike.description.trim() : "";
        if (!description && !details.length) return null;
        return <div className="description">
          <h2>Conheça os detalhes.</h2>
          {description && <p>{description}</p>}
          {details.length > 0 && <ul>{details.map((item) => <li key={item}>{item}</li>)}</ul>}
        </div>;
      })()}
      <section className="detail-paths">
        <h2>Outros caminhos para você.</h2>
        <div className="bike-grid">
          {publicBikes
            .filter((x) => available(x) && x.id !== bike.id)
            .slice(0, 3)
            .map((b) => (
              <BikeCard key={b.id} bike={b} />
            ))}
        </div>
      </section>
      {simulationOpen && <SimulationPanel bike={bike} onClose={() => setSimulationOpen(false)} />}
    </section>
  );
}
export function Financing() {
  return (
    <section className="section editorial">
      <h1>
        O próximo passo
        <br />
        começa com uma conversa.
      </h1>
      <p className="lead">
        Quer conhecer as possibilidades de financiamento para sua próxima moto?
        A equipe da Moreira Motos pode orientar você.
      </p>
      <div className="info-block">
        <h2>Condições para o seu momento.</h2>
        <p>
          Entrada, parcelas, taxas e prazos dependem da instituição financeira,
          do veículo e da análise de crédito. O contato não representa proposta
          aprovada nem garantia de financiamento.
        </p>
        <WhatsApp message="Olá! Gostaria de consultar as possibilidades de financiamento de uma motocicleta." />
      </div>
      <Link to="/motos" className="text-link">
        Explore as motocicletas <ArrowRight size={18} />
      </Link>
    </section>
  );
}
export function Trade() {
  const [values, setValues] = useState({
    model: "",
    year: "",
    km: "",
    description: "",
  });
  return (
    <section className="section editorial">
      <h1>
        Novos caminhos.
        <br />A sua moto faz parte deles.
      </h1>
      <p className="lead">
        Conte sobre seu veículo. Vamos encaminhar as informações pelo WhatsApp
        para uma avaliação da equipe.
      </p>
      <form
        className="form-panel"
        onSubmit={(e) => {
          e.preventDefault();
          window.open(
            whatsapp(tradeEvaluationMessage(values)),
            "_blank",
            "noopener,noreferrer",
          );
        }}
      >
        <label>
          Marca e modelo
          <input
            required
            value={values.model}
            onChange={(e) => setValues({ ...values, model: e.target.value })}
            placeholder="Ex.: Honda CG 160"
          />
        </label>
        <div className="two-col">
          <label>
            Ano
            <input
              required
              type="number"
              min="1950"
              max={new Date().getFullYear() + 2}
              value={values.year}
              onChange={(e) => setValues({ ...values, year: e.target.value })}
            />
          </label>
          <label>
            Quilometragem
            <input
              required
              type="number"
              min="0"
              value={values.km}
              onChange={(e) => setValues({ ...values, km: e.target.value })}
            />
          </label>
        </div>
        <label>
          Conte um pouco sobre a moto
          <textarea
            maxLength={1000}
            value={values.description}
            onChange={(e) =>
              setValues({ ...values, description: e.target.value })
            }
            placeholder="Estado de conservação e informações relevantes. Não inclua documentos pessoais."
          />
        </label>
        <p className="caption">
          Seus dados serão enviados ao WhatsApp. A solicitação não representa
          aceitação da troca ou fechamento de negócio.
        </p>
        <button className="button whatsapp-action">
          <WhatsAppIcon /> Solicitar avaliação pelo WhatsApp <ArrowUpRight size={18} />
        </button>
      </form>
    </section>
  );
}
export function About() {
  const { state } = useStore();
  return (
    <section className="section editorial">
      <h1>
        Moreira Motos.
        <br />
        Sua próxima história.
      </h1>
      <MarkdownContent source={state.settings.about} className="lead about-markdown" />
      <div className="info-block">
        <h2>Venha conversar com a gente.</h2>
        <p>
          {state.settings.address ||
            "Consulte nossa equipe para informações sobre localização e visita presencial."}
        </p>
        {state.settings.hours && <p>{state.settings.hours}</p>}
        <WhatsApp />
      </div>
    </section>
  );
}
export function Privacy() {
  return (
    <section className="section editorial">
      <h1>Privacidade</h1>
      <p>
        Este site apresenta informações públicas da Moreira Motos. Os dados
        enviados a serviços externos seguem as políticas de privacidade aplicáveis.
      </p>
      <h2>Contato externo</h2>
      <p>
        Ao usar os botões do WhatsApp ou Instagram, você acessa serviços
        externos e fica sujeito às políticas deles. O formulário de troca
        encaminha somente as informações preenchidas por você.
      </p>
      <h2>Próxima etapa</h2>
      <p>
        A política definitiva de tratamento, retenção e atendimento aos
        titulares será revisada com a empresa antes da operação com dados reais.
      </p>
    </section>
  );
}
