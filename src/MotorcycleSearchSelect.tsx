import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";
import { money, type Bike } from "./domain";

function bikeLabel(bike: Bike) { return `${bike.brand} ${bike.model} · ${bike.year} · ${money(bike.price)}`; }
export function motorcycleMatchesQuery(bike: Bike, query: string) {
  return `${bike.brand} ${bike.model} ${bike.version} ${bike.year} ${bike.manufacture} ${bike.color}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());
}
export function MotorcycleSearchSelect({ items, selectedId, onChange, name, placeholder = "Pesquisar motocicleta...", required = false }: {
  items: Bike[]; selectedId: string; onChange: (id: string) => void; name?: string; placeholder?: string; required?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [showSelectedLabel, setShowSelectedLabel] = useState(() => Boolean(selectedId));
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const inputId = useId();
  const listId = `${inputId}-list`;
  const selected = items.find((bike) => bike.id === selectedId);
  const filtered = items.filter((bike) => motorcycleMatchesQuery(bike, query));
  useEffect(() => {
    function close(event: MouseEvent) { if (!rootRef.current?.contains(event.target as Node)) setOpen(false); }
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);
  function select(bike: Bike) { onChange(bike.id); setQuery(""); setShowSelectedLabel(true); setOpen(false); setActiveIndex(0); }
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") { setOpen(false); return; }
    if (event.key === "ArrowDown") { event.preventDefault(); setOpen(true); setActiveIndex((index) => Math.min(index + 1, Math.max(filtered.length - 1, 0))); return; }
    if (event.key === "ArrowUp") { event.preventDefault(); setActiveIndex((index) => Math.max(index - 1, 0)); return; }
    if (event.key === "Enter" && open && filtered[activeIndex]) { event.preventDefault(); select(filtered[activeIndex]); }
  }
  return <div className="motorcycle-search" ref={rootRef}>
    {name && <input type="hidden" name={name} value={selectedId} />}
    <div className="motorcycle-search-control">
      <input id={inputId} role="combobox" aria-required={required} aria-autocomplete="list" aria-controls={listId} aria-expanded={open} aria-activedescendant={open && filtered[activeIndex] ? `${listId}-${filtered[activeIndex].id}` : undefined} value={showSelectedLabel && selected ? bikeLabel(selected) : query} placeholder={placeholder} onChange={(event) => { setShowSelectedLabel(false); setQuery(event.target.value); setOpen(true); setActiveIndex(0); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown} autoComplete="off" />
      <ChevronDown size={17} aria-hidden="true" />
    </div>
    {open && <div className="motorcycle-search-results" id={listId} role="listbox" aria-label="Motocicletas">
      {filtered.length ? filtered.map((bike, index) => <button type="button" role="option" id={`${listId}-${bike.id}`} aria-selected={bike.id === selectedId} className={index === activeIndex ? "is-active" : undefined} key={bike.id} onMouseDown={(event) => event.preventDefault()} onClick={() => select(bike)}>{bikeLabel(bike)}{bike.color ? ` · ${bike.color}` : ""}</button>) : <p className="motorcycle-search-empty">Nenhuma motocicleta encontrada</p>}
    </div>}
  </div>;
}
