import { useCallback, useEffect, useState } from "react";
import { getCategories, getInfo, getProducts } from "./api.js";
import ProductCard from "./components/ProductCard.jsx";
import ProductModal from "./components/ProductModal.jsx";

const SHOP = import.meta.env.VITE_SHOP_NAME || "My Shop";
const TAGLINE = import.meta.env.VITE_SHOP_TAGLINE || "Fresh finds, posted before you ask.";

export default function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const [whatsapp, setWhatsapp] = useState("");

  const load = useCallback(async () => {
    try {
      const list = await getProducts(category, q);
      setProducts(list);
      setError("");
      setOpen((cur) => (cur ? list.find((p) => p.id === cur.id) || null : cur));
    } catch {
      setError("Can't reach the shop right now. Check your connection and refresh.");
    } finally {
      setLoading(false);
    }
  }, [category, q]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
    getInfo().then((i) => setWhatsapp(i.whatsapp)).catch(() => {});
  }, []);

  return (
    <>
      <header className="hero">
        <div className="hero__inner">
          <p className="hero__brand">{SHOP}</p>
          <h1>{TAGLINE}</h1>
          <p className="hero__sub">Tap any tag to buy it now or name your own price.</p>
          <input className="search" type="search" placeholder="Search the shop" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
        </div>
        <div className="hero__strings" aria-hidden="true" />
      </header>

      <main className="wrap">
        {categories.length > 0 && (
          <nav className="chips" aria-label="Categories">
            <button className={!category ? "on" : ""} onClick={() => setCategory("")}>All</button>
            {categories.map((c) => (
              <button key={c.id} className={category === c.name ? "on" : ""} onClick={() => setCategory(c.name)}>{c.name}</button>
            ))}
          </nav>
        )}

        {loading ? (
          <p className="state">Loading the shelves…</p>
        ) : error ? (
          <p className="state state--error">{error}</p>
        ) : products.length === 0 ? (
          <p className="state">Nothing here yet. New items are posted often, so check back soon.</p>
        ) : (
          <section className="grid">
            {products.map((p) => <ProductCard key={p.id} product={p} onOpen={setOpen} />)}
          </section>
        )}
      </main>

      <footer className="foot">
        <p>{SHOP}. Items are posted before they sell, so ask or bid early.</p>
        {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">Chat on WhatsApp</a>}
      </footer>

      {open && <ProductModal product={open} whatsapp={whatsapp} onClose={() => setOpen(null)} onChanged={load} />}
    </>
  );
}
