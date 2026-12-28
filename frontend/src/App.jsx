import { useCallback, useEffect, useMemo, useState } from "react";
import { getCategories, getInfo, getProducts, kes, placeOrder } from "./api.js";
import ProductCard from "./components/ProductCard.jsx";
import ProductModal from "./components/ProductModal.jsx";

const SHOP = import.meta.env.VITE_SHOP_NAME || "Nuru";
const TAGLINE = import.meta.env.VITE_SHOP_TAGLINE || "Well made. Easy to live with.";

const Icon = ({ name, size = 20 }) => {
  const paths = {
    search: <><circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4.5 21a7.5 7.5 0 0 1 15 0"/></>,
    heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>,
    bag: <><path d="M6 8h12l1 13H5L6 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></>,
    menu: <><path d="M4 7h16M4 12h16M4 17h16"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    close: <><path d="M6 6l12 12M18 6 6 18"/></>,
    minus: <path d="M5 12h14"/>,
    plus: <path d="M12 5v14M5 12h14"/>,
    trash: <><path d="M4 7h16M9 7V4h6v3M8 7l1 13h6l1-13"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
};

export default function App() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const [whatsapp, setWhatsapp] = useState("");
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem("maison_cart") || "[]"));
  const [wishlist, setWishlist] = useState(() => JSON.parse(localStorage.getItem("maison_wishlist") || "[]"));
  const [drawer, setDrawer] = useState("");
  const [checkoutDone, setCheckoutDone] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getProducts(category, query);
      setProducts(list);
      setError("");
      setOpen((current) => current ? list.find((item) => item.id === current.id) || null : current);
    } catch {
      setError("We couldn't load the collection. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [category, query]);

  useEffect(() => {
    const timer = setTimeout(load, 220);
    return () => clearTimeout(timer);
  }, [load]);

  useEffect(() => {
    getCategories().then(setCategories).catch(() => {});
    getInfo().then((info) => setWhatsapp(info.whatsapp)).catch(() => {});
  }, []);

  useEffect(() => localStorage.setItem("maison_cart", JSON.stringify(cart)), [cart]);
  useEffect(() => localStorage.setItem("maison_wishlist", JSON.stringify(wishlist)), [wishlist]);

  const notify = (message) => {
    setToast(message);
    window.clearTimeout(window.__maisonToast);
    window.__maisonToast = window.setTimeout(() => setToast(""), 2600);
  };

  const visibleProducts = useMemo(() => {
    const list = [...products];
    if (sort === "price-low") return list.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === "price-high") return list.sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === "bids") return list.sort((a, b) => (b.bid_count || 0) - (a.bid_count || 0));
    if (sort === "newest") return list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return list.sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, sort]);

  const toggleWishlist = (product) => {
    setWishlist((current) => current.includes(product.id)
      ? current.filter((id) => id !== product.id)
      : [...current, product.id]);
  };

  const addToCart = (product, quantity = 1) => {
    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);
      if (existing) return current.map((item) => item.id === product.id ? { ...item, quantity: Math.min(item.quantity + quantity, product.stock) } : item);
      return [...current, { id: product.id, title: product.title, price: Number(product.price), image: product.images?.[0] || "", quantity: Math.min(quantity, product.stock), stock: product.stock }];
    });
    notify(`${product.title} added to bag`);
  };

  const changeQuantity = (id, amount) => {
    setCart((current) => current.map((item) => item.id === id ? { ...item, quantity: Math.max(1, Math.min(item.quantity + amount, item.stock)) } : item).filter((item) => item.quantity > 0));
  };

  const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = subtotal >= 15000 || subtotal === 0 ? 0 : 350;
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistProducts = products.filter((product) => wishlist.includes(product.id));

  const categoryInitial = (name) => name?.trim().charAt(0).toUpperCase() || "All";

  return (
    <div className="store">
      <div className="announcement">
        <p>Complimentary delivery within Nairobi on orders over KES 15,000</p>
        <button type="button" onClick={() => document.querySelector("#shop")?.scrollIntoView()}>Shop now <Icon name="arrow" size={14}/></button>
      </div>

      <header className="nav">
        <button className="nav__menu" type="button" aria-label="Open menu" onClick={() => setMenuOpen(!menuOpen)}><Icon name="menu"/></button>
        <a className="nav__brand" href="/" aria-label={`${SHOP} home`}><span>{SHOP.slice(0, 1)}</span>{SHOP}</a>
        <nav className={menuOpen ? "nav__links nav__links--open" : "nav__links"} aria-label="Primary navigation">
          <button type="button" onClick={() => { setCategory(""); setMenuOpen(false); document.querySelector("#shop")?.scrollIntoView(); }}>New in</button>
          {categories.slice(0, 5).map((item) => <button type="button" key={item.id} onClick={() => { setCategory(item.name); setMenuOpen(false); document.querySelector("#shop")?.scrollIntoView(); }}>{item.name}</button>)}
          <button type="button" onClick={() => { setCategory(""); setMenuOpen(false); document.querySelector("#offers")?.scrollIntoView(); }}>Offers</button>
        </nav>
        <div className="nav__tools">
          <label className="nav__search">
            <Icon name="search" size={18}/>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search" aria-label="Search products"/>
          </label>
          <button type="button" className="nav__icon" aria-label="Account" onClick={() => setDrawer("account")}><Icon name="user"/></button>
          <button type="button" className="nav__icon nav__icon--badge" aria-label="Wishlist" onClick={() => setDrawer("wishlist")}>
            <Icon name="heart"/>{wishlist.length > 0 && <span>{wishlist.length}</span>}
          </button>
          <button type="button" className="nav__icon nav__icon--badge" aria-label="Shopping bag" onClick={() => setDrawer("cart")}>
            <Icon name="bag"/>{cartCount > 0 && <span>{cartCount}</span>}
          </button>
        </div>
      </header>

      <main>
        <section className="hero-store">
          <div className="hero-store__copy">
            <p className="section-kicker">The summer edit · 2026</p>
            <h1>{TAGLINE}</h1>
            <p>Considered pieces for everyday life. Discover a curated edit of exceptional objects, selected with purpose.</p>
            <div className="hero-store__actions">
              <button type="button" className="button button--dark" onClick={() => document.querySelector("#shop")?.scrollIntoView()}>Explore collection <Icon name="arrow" size={17}/></button>
              <button type="button" className="text-link" onClick={() => setCategory("")}>View all products</button>
            </div>
          </div>
          <div className="hero-store__visual" aria-label="Featured collection">
            {products[0]?.images?.[0] ? <img src={products[0].images[0]} alt={products[0].title}/> : <div className="hero-placeholder"><span>{SHOP.slice(0, 1)}</span></div>}
            {products[0] && <button type="button" className="hero-store__product" onClick={() => setOpen(products[0])}>
              <span><small>Featured piece</small><strong>{products[0].title}</strong></span><b>{kes(products[0].price)}</b>
            </button>}
          </div>
        </section>

        <section className="trust-strip" aria-label="Shop benefits">
          <div><strong>Curated with care</strong><span>Exceptional quality</span></div>
          <div><strong>Secure checkout</strong><span>Protected payments</span></div>
          <div><strong>Local delivery</strong><span>Across Kenya</span></div>
          <div><strong>Personal service</strong><span>Here when you need us</span></div>
        </section>

        <section className="section category-section">
          <div className="section-heading">
            <div><p className="section-kicker">Departments</p><h2>Find your next piece</h2></div>
            <button type="button" className="text-link" onClick={() => setCategory("")}>All departments <Icon name="arrow" size={16}/></button>
          </div>
          <div className="category-grid">
            {categories.map((item, index) => {
              const representative = products.find((product) => product.category === item.name);
              return (
                <button type="button" className={`category-card ${index === 0 ? "category-card--large" : ""}`} key={item.id} onClick={() => setCategory(item.name)}>
                  <div className="category-card__image">
                    {representative?.images?.[0] ? <img src={representative.images[0]} alt="" loading="lazy"/> : <span>{categoryInitial(item.name)}</span>}
                  </div>
                  <div className="category-card__label"><span>{item.name}</span><Icon name="arrow" size={17}/></div>
                </button>
              );
            })}
            {categories.length === 0 && <p className="empty-inline">Categories will appear as the collection grows.</p>}
          </div>
        </section>

        <section className="section collection" id="shop">
          <div className="section-heading collection-heading">
            <div><p className="section-kicker">Current collection</p><h2>{category || "Available now"}</h2></div>
            <div className="collection-tools">
              <label>Sort:
                <select value={sort} onChange={(event) => setSort(event.target.value)}>
                  <option value="featured">Featured</option>
                  <option value="newest">Newest</option>
                  <option value="bids">Most popular</option>
                  <option value="price-low">Price: low to high</option>
                  <option value="price-high">Price: high to low</option>
                </select>
              </label>
            </div>
          </div>
          {categories.length > 0 && (
            <div className="filter-pills" aria-label="Filter by category">
              <button type="button" className={!category ? "active" : ""} onClick={() => setCategory("")}>All</button>
              {categories.map((item) => <button type="button" className={category === item.name ? "active" : ""} key={item.id} onClick={() => setCategory(item.name)}>{item.name}</button>)}
            </div>
          )}
          {loading ? (
            <div className="product-grid">{[1,2,3,4].map((item) => <div className="product-skeleton" key={item}><div/><span/><span/></div>)}</div>
          ) : error ? (
            <div className="store-state"><h3>Something went wrong</h3><p>{error}</p><button className="button button--dark" type="button" onClick={load}>Try again</button></div>
          ) : visibleProducts.length === 0 ? (
            <div className="store-state"><h3>No pieces found</h3><p>Try another category or search phrase.</p><button className="button button--dark" type="button" onClick={() => { setCategory(""); setQuery(""); }}>Clear filters</button></div>
          ) : (
            <div className="product-grid">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  wished={wishlist.includes(product.id)}
                  onOpen={setOpen}
                  onWishlist={toggleWishlist}
                  onAdd={addToCart}
                />
              ))}
            </div>
          )}
        </section>

        {products.length > 0 && (
          <section className="offer-section" id="offers">
            <div className="offer-section__copy">
              <p className="section-kicker">Private selection</p>
              <h2>Exceptional pieces,<br/>thoughtfully chosen.</h2>
              <p>Discover the latest arrivals and pieces that are defining the season.</p>
              <button type="button" className="button button--light" onClick={() => setCategory("")}>Discover more <Icon name="arrow" size={17}/></button>
            </div>
            <div className="offer-section__image">
              {products[0]?.images?.[0] && <img src={products[0].images[0]} alt={products[0].title} loading="lazy"/>}
            </div>
          </section>
        )}

        <section className="section editorial">
          <div className="editorial__main">
            <p className="section-kicker">The journal</p>
            <h2>Live beautifully.</h2>
            <p>Stories, ideas, and considered guidance for creating a home and a life you love.</p>
            <button type="button" className="text-link">Read the journal <Icon name="arrow" size={16}/></button>
          </div>
          <div className="editorial__card"><span>01</span><h3>The art of the everyday</h3><p>How small, intentional choices make lasting impact.</p></div>
        </section>

        <section className="newsletter">
          <div><p className="section-kicker">Join the inner circle</p><h2>Notes on beautiful living.</h2></div>
          <form onSubmit={(event) => { event.preventDefault(); notify("You're on the list"); event.currentTarget.reset(); }}>
            <label><span className="sr-only">Email address</span><input type="email" required placeholder="Email address"/></label>
            <button type="submit" aria-label="Subscribe"><Icon name="arrow"/></button>
          </form>
        </section>
      </main>

      <footer className="store-footer">
        <div className="store-footer__top">
          <div className="store-footer__brand"><a className="nav__brand nav__brand--footer" href="/"><span>{SHOP.slice(0, 1)}</span>{SHOP}</a><p>{TAGLINE}<br/>Selected objects, delivered with care.</p></div>
          <div><h3>Shop</h3><button type="button" onClick={() => setCategory("")}>New arrivals</button><button type="button" onClick={() => setCategory("")}>All products</button>{categories.slice(0, 4).map((item) => <button type="button" key={item.id} onClick={() => setCategory(item.name)}>{item.name}</button>)}</div>
          <div><h3>Help</h3><button type="button" onClick={() => setDrawer("account")}>My account</button><button type="button" onClick={() => setDrawer("cart")}>Delivery & returns</button>{whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">WhatsApp us</a>}</div>
          <div><h3>Visit</h3><p>Nairobi, Kenya<br/>Mon–Sat, 9am–6pm</p>{whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">Contact us</a>}</div>
        </div>
        <div className="store-footer__bottom"><p>© 2026 {SHOP}. All rights reserved.</p><div><a href="/admin">Admin</a><button type="button">Privacy</button><button type="button">Terms</button></div><p className="payments">VISA · MASTERCARD · M-PESA</p></div>
      </footer>

      {open && <ProductModal product={open} whatsapp={whatsapp} onClose={() => setOpen(null)} onChanged={load} onAdd={addToCart}/>}

      {drawer && (
        <div className="drawer-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setDrawer(""); }}>
          <aside className="drawer" role="dialog" aria-modal="true" aria-label={drawer}>
            <div className="drawer__head"><div><p className="section-kicker">Your store</p><h2>{drawer === "cart" ? `Shopping bag (${cartCount})` : drawer === "wishlist" ? "Saved pieces" : "My account"}</h2></div><button type="button" onClick={() => setDrawer("")} aria-label="Close"><Icon name="close"/></button></div>
            {drawer === "cart" && (
              checkoutDone ? (
                <div className="drawer__success"><span>✓</span><h3>Order received</h3><p>Our team will contact you to confirm delivery and payment.</p><button className="button button--dark" type="button" onClick={() => { setCheckoutDone(false); setDrawer(""); }}>Continue shopping</button></div>
              ) : (
                <>
                  <div className="drawer__body">
                    {cart.length === 0 ? <div className="drawer-empty"><Icon name="bag" size={34}/><h3>Your bag is empty</h3><p>Explore the collection and add something you love.</p><button className="button button--dark" type="button" onClick={() => setDrawer("")}>Start shopping</button></div> :
                      cart.map((item) => (
                        <article className="cart-row" key={item.id}>
                          <div className="cart-row__image">{item.image ? <img src={item.image} alt={item.title}/> : <span>{item.title[0]}</span>}</div>
                          <div className="cart-row__copy"><h3>{item.title}</h3><p>{kes(item.price)}</p><div className="quantity"><button type="button" onClick={() => changeQuantity(item.id, -1)} aria-label="Decrease quantity"><Icon name="minus" size={14}/></button><span>{item.quantity}</span><button type="button" onClick={() => changeQuantity(item.id, 1)} aria-label="Increase quantity"><Icon name="plus" size={14}/></button></div></div>
                          <button className="cart-row__remove" type="button" onClick={() => setCart((current) => current.filter((row) => row.id !== item.id))} aria-label={`Remove ${item.title}`}><Icon name="trash" size={16}/></button>
                        </article>
                      ))
                    }
                  </div>
                  {cart.length > 0 && (
                    <div className="drawer__footer">
                      <div className="summary-lines"><p><span>Subtotal</span><strong>{kes(subtotal)}</strong></p><p><span>Delivery</span><strong>{shipping ? kes(shipping) : "Free"}</strong></p><p className="summary-total"><span>Total</span><strong>{kes(subtotal + shipping)}</strong></p></div>
                      <button className="button button--dark button--full" type="button" onClick={() => setDrawer("checkout")}>Continue to checkout <Icon name="arrow" size={17}/></button>
                    </div>
                  )}
                </>
              )
            )}

            {drawer === "wishlist" && (
              <div className="drawer__body">
                {wishlistProducts.length === 0 ? <div className="drawer-empty"><Icon name="heart" size={34}/><h3>No saved pieces</h3><p>Tap the heart on a product to save it here.</p></div> :
                  wishlistProducts.map((product) => (
                    <article className="wishlist-row" key={product.id}>
                      <button type="button" className="wishlist-row__image" onClick={() => { setOpen(product); setDrawer(""); }}>{product.images?.[0] ? <img src={product.images[0]} alt={product.title}/> : <span>{product.title[0]}</span>}</button>
                      <button type="button" className="wishlist-row__copy" onClick={() => { setOpen(product); setDrawer(""); }}><h3>{product.title}</h3><p>{kes(product.price)}</p></button>
                      <button type="button" onClick={() => toggleWishlist(product)} aria-label="Remove from wishlist"><Icon name="close" size={16}/></button>
                    </article>
                  ))
                }
              </div>
            )}

            {drawer === "account" && <AccountPanel wishlistCount={wishlist.length} cartCount={cartCount}/>}

            {drawer === "checkout" && (
              <CheckoutPanel
                cart={cart}
                subtotal={subtotal}
                shipping={shipping}
                onDone={async (details) => {
                  for (const item of cart) {
                    await placeOrder({ product: item.id, name: details.name, phone: details.phone, quantity: item.quantity, location: details.location, note: `${details.payment}; ${details.note || ""}`, website: "" });
                  }
                  setCart([]);
                  setCheckoutDone(true);
                  setDrawer("cart");
                }}
              />
            )}
          </aside>
        </div>
      )}

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}

function AccountPanel({ wishlistCount, cartCount }) {
  const [mode, setMode] = useState("login");
  return (
    <div className="drawer__body account-panel">
      <div className="account-tabs"><button type="button" className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Sign in</button><button type="button" className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Create account</button></div>
      <form onSubmit={(event) => event.preventDefault()}>
        {mode === "register" && <label>Full name<input required name="name" autoComplete="name"/></label>}
        <label>Email address<input required type="email" name="email" autoComplete="email"/></label>
        <label>Password<input required type="password" name="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength="6"/></label>
        <button className="button button--dark button--full" type="submit">{mode === "login" ? "Sign in" : "Create account"}</button>
      </form>
      <div className="account-summary"><div><strong>{cartCount}</strong><span>Bag items</span></div><div><strong>{wishlistCount}</strong><span>Saved pieces</span></div></div>
      <p className="account-note">Account details are stored privately on this device. For order management, use your confirmed checkout details.</p>
    </div>
  );
}

function CheckoutPanel({ cart, subtotal, shipping, onDone }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const data = Object.fromEntries(new FormData(event.currentTarget));
    try { await onDone(data); } catch (err) { setError(err.message); } finally { setBusy(false); }
  };
  return (
    <form className="checkout" onSubmit={submit}>
      <div className="drawer__body">
        <p className="section-kicker">Delivery details</p>
        <div className="checkout-grid">
          <label className="checkout-field checkout-field--wide">Full name<input required name="name" autoComplete="name"/></label>
          <label className="checkout-field">Phone number<input required name="phone" type="tel" autoComplete="tel"/></label>
          <label className="checkout-field">Email address<input required name="email" type="email" autoComplete="email"/></label>
          <label className="checkout-field checkout-field--wide">Delivery address<input required name="location" autoComplete="street-address"/></label>
          <label className="checkout-field checkout-field--wide">Delivery note<textarea name="note" rows="3" placeholder="Gate code, landmark, preferred time..."/></label>
        </div>
        <p className="section-kicker">Payment</p>
        <div className="payment-options">
          <label><input type="radio" name="payment" value="M-Pesa on confirmation" defaultChecked/><span><strong>M-Pesa</strong><small>Pay after confirmation</small></span></label>
          <label><input type="radio" name="payment" value="Cash on delivery"/><span><strong>Cash</strong><small>Pay on delivery</small></span></label>
        </div>
        {error && <p className="error">{error}</p>}
      </div>
      <div className="drawer__footer">
        <div className="summary-lines"><p><span>{cart.length} item{cart.length === 1 ? "" : "s"}</span><strong>{kes(subtotal)}</strong></p><p><span>Delivery</span><strong>{shipping ? kes(shipping) : "Free"}</strong></p><p className="summary-total"><span>Total</span><strong>{kes(subtotal + shipping)}</strong></p></div>
        <button className="button button--dark button--full" type="submit" disabled={busy}>{busy ? "Placing order..." : "Place order"} <Icon name="arrow" size={17}/></button>
      </div>
    </form>
  );
}
