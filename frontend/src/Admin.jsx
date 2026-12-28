import { useEffect, useState } from "react";
import {
  adminLogin,
  adminLogout,
  adminSession,
  deleteAdminBid,
  deleteAdminCategory,
  deleteAdminOrder,
  deleteAdminProduct,
  getAdminBids,
  getAdminCategories,
  getAdminOrders,
  getAdminProducts,
  kes,
  saveAdminBid,
  saveAdminCategory,
  saveAdminOrder,
  saveAdminProduct,
} from "./api.js";

const SHOP_NAME = import.meta.env.VITE_SHOP_NAME || "My Shop";
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";
const BACKEND_URL = API_URL.replace(/\/api\/?$/, "");
const EMPTY_PRODUCT = {
  title: "",
  description: "",
  category: "",
  price: "",
  allow_bids: true,
  allow_orders: true,
  min_raise: "50",
  stock: "1",
  featured: false,
  is_sold: false,
  is_visible: true,
};
const STATUS = ["new", "confirmed", "done", "cancelled"];

export default function Admin() {
  const [unlocked, setUnlocked] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [section, setSection] = useState("overview");
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [bids, setBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [categoryName, setCategoryName] = useState("");
  const [editingCategory, setEditingCategory] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_PRODUCT);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productModal, setProductModal] = useState(false);

  useEffect(() => {
    adminSession()
      .then(() => setUnlocked(true))
      .catch(() => setUnlocked(false))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (!unlocked) return;
    setLoading(true);
    Promise.all([getAdminCategories(), getAdminProducts(), getAdminOrders(), getAdminBids()])
      .then(([cats, prods, ords, bids]) => {
        setCategories(cats);
        setProducts(prods);
        setOrders(ords);
        setBids(bids);
      })
      .catch(() => setError("The backend could not be reached."))
      .finally(() => setLoading(false));
  }, [unlocked]);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await adminLogin(password);
      setUnlocked(true);
    } catch (err) {
      setError(err.message || "Incorrect password.");
    } finally {
      setBusy(false);
    }
  };

  const logout = async () => {
    await adminLogout().catch(() => {});
    setPassword("");
    setUnlocked(false);
  };

  const reload = async () => {
    setLoading(true);
    try {
      const [cats, prods, ords, bids] = await Promise.all([
        getAdminCategories(), getAdminProducts(), getAdminOrders(), getAdminBids(),
      ]);
      setCategories(cats);
      setProducts(prods);
      setOrders(ords);
      setBids(bids);
    } finally {
      setLoading(false);
    }
  };

  const submitCategory = async (event) => {
    event.preventDefault();
    if (!categoryName.trim()) return;
    setBusy(true);
    try {
      await saveAdminCategory({ name: categoryName.trim() }, editingCategory?.id);
      setCategoryName("");
      setEditingCategory(null);
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const removeCategory = async (category) => {
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    try {
      await deleteAdminCategory(category.id);
      await reload();
    } catch (err) {
      setError(err.message);
    }
  };

  const openProduct = (product = null) => {
    setEditingProduct(product);
    setProductForm(product ? {
      title: product.title,
      description: product.description || "",
      category: product.category ? String(product.category) : "",
      price: product.price,
      allow_bids: product.allow_bids,
      allow_orders: product.allow_orders,
      min_raise: product.min_raise,
      stock: product.stock,
      featured: product.featured,
      is_sold: product.is_sold,
      is_visible: product.is_visible,
    } : EMPTY_PRODUCT);
    setProductModal(true);
  };

  const submitProduct = async (event) => {
    event.preventDefault();
    setBusy(true);
    const formData = new FormData();
    Object.entries(productForm).forEach(([key, value]) => {
      if (key !== "image" && key !== "image2" && key !== "image3") {
        if (key !== "category" || value !== "") {
          formData.append(key, value === "" ? "" : value);
        }
      }
    });
    ["image", "image2", "image3"].forEach((key) => {
      const file = event.currentTarget.elements[key]?.files?.[0];
      if (file) formData.append(key, file);
    });
    try {
      await saveAdminProduct(formData, editingProduct?.id);
      setProductModal(false);
      await reload();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const removeProduct = async (product) => {
    if (!window.confirm(`Delete "${product.title}"?`)) return;
    try {
      await deleteAdminProduct(product.id);
      await reload();
    } catch (err) {
      setError(err.message);
    }
  };

  if (checking) {
    return <main className="admin-login"><div className="admin-loader">Opening console...</div></main>;
  }

  if (!unlocked) {
    return (
      <main className="admin-login">
        <section className="login-card" aria-labelledby="admin-login-title">
          <a className="login-card__back" href="/">&#8592; Back to shop</a>
          <div className="login-card__mark">A</div>
          <p className="eyebrow">Owner access</p>
          <h1 id="admin-login-title">{SHOP_NAME} Admin</h1>
          <p className="login-card__copy">Enter the password to open shop management.</p>
          <form className="login-form" onSubmit={submit}>
            <label htmlFor="admin-password">Password</label>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              autoFocus
            />
            {error && <p className="admin-error" role="alert">{error}</p>}
            <button className="admin-primary" type="submit">Open dashboard</button>
          </form>
        </section>
      </main>
    );
  }

  const visible = products.filter((product) => product.is_visible && !product.is_sold).length;
  const sold = products.filter((product) => product.is_sold).length;
  const newOrders = orders.filter((order) => order.status === "new").length;
  const newBids = bids.filter((bid) => bid.status === "new").length;

  const categoryNameFor = (id) =>
    categories.find((category) => category.id === id)?.name || "Uncategorised";
  const productPhoto = (product) =>
    product.image && !product.image.startsWith("http")
      ? `${BACKEND_URL}${product.image}`
      : product.image;

  const updateOrderStatus = async (order, status) => {
    await saveAdminOrder(order.id, { status }).then(reload).catch((err) => setError(err.message));
  };

  const removeOrder = async (order) => {
    if (!window.confirm(`Delete order #${order.id}?`)) return;
    await deleteAdminOrder(order.id).then(reload).catch((err) => setError(err.message));
  };

  const updateBidStatus = async (bid, status) => {
    await saveAdminBid(bid.id, { status }).then(reload).catch((err) => setError(err.message));
  };

  const removeBid = async (bid) => {
    if (!window.confirm(`Delete bid #${bid.id}?`)) return;
    await deleteAdminBid(bid.id).then(reload).catch((err) => setError(err.message));
  };

  const nav = [
    ["overview", "Overview"],
    ["products", "Products"],
    ["categories", "Categories"],
    ["orders", "Orders"],
    ["bids", "Bids"],
  ];

  return (
    <main className="admin-shell">
      <header className="admin-topbar">
        <button className="admin-brand" type="button" onClick={() => setSection("overview")}>
          {SHOP_NAME}<span>Admin</span>
        </button>
        <div className="admin-topbar__actions">
          <a href="/">View shop</a>
          <button type="button" onClick={logout}>Log out</button>
        </div>
      </header>

      <div className="admin-layout">
        <aside className="admin-nav" aria-label="Admin sections">
          <p>Manage</p>
          {nav.map(([key, label]) => (
            <button className={section === key ? "on" : ""} type="button" key={key} onClick={() => setSection(key)}>
              {label}
              {key === "orders" && newOrders > 0 && <b>{newOrders}</b>}
              {key === "bids" && newBids > 0 && <b>{newBids}</b>}
            </button>
          ))}
        </aside>

        <section className="admin-content">
          {error && <div className="admin-banner" role="alert">{error}<button type="button" onClick={() => setError("")}>×</button></div>}

          {section === "overview" && (
            <>
              <div className="admin-heading">
                <div><p className="eyebrow">Shop overview</p><h1>Good to see you.</h1></div>
                <button className="admin-primary admin-primary--small" type="button" onClick={() => openProduct()}>
                  + Add product
                </button>
              </div>
              <div className="admin-stats">
                <article><p>Active listings</p><strong>{loading ? "--" : visible}</strong></article>
                <article><p>Sold items</p><strong>{loading ? "--" : sold}</strong></article>
                <article><p>New orders</p><strong>{loading ? "--" : newOrders}</strong></article>
                <article><p>New bids</p><strong>{loading ? "--" : newBids}</strong></article>
              </div>
              <div className="admin-overview-grid">
                <section className="admin-section">
                  <div className="admin-section__head">
                    <div><p className="eyebrow">Catalog</p><h2>Recent products</h2></div>
                    <button type="button" onClick={() => setSection("products")}>Manage all</button>
                  </div>
                  {loading ? <p className="admin-empty">Loading products...</p> : (
                    <div className="admin-products">
                      {products.slice(0, 6).map((product) => (
                        <button className="admin-product" type="button" key={product.id} onClick={() => openProduct(product)}>
                          <span className="admin-product__photo">
                            {product.image ? <img src={productPhoto(product)} alt="" /> : <span>No photo</span>}
                          </span>
                          <span className="admin-product__text">
                            <h3>{product.title}</h3>
                            <p>{categoryNameFor(product.category)} · {kes(product.price)}</p>
                          </span>
                          <span className={`admin-status ${product.is_sold ? "admin-status--sold" : ""}`}>
                            {product.is_sold ? "Sold" : product.is_visible ? "Active" : "Hidden"}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </section>
                <aside className="admin-quick">
                  <p className="eyebrow">Quick actions</p>
                  <button type="button" onClick={() => setSection("orders")}><span>Orders</span><strong>{newOrders} need attention</strong></button>
                  <button type="button" onClick={() => setSection("bids")}><span>Bids</span><strong>{newBids} new submissions</strong></button>
                  <button type="button" onClick={() => setSection("categories")}><span>Categories</span><strong>{categories.length} in catalog</strong></button>
                </aside>
              </div>
            </>
          )}

          {section === "products" && (
            <section className="admin-page">
              <div className="admin-heading">
                <div><p className="eyebrow">Catalog</p><h1>Products</h1></div>
                <button className="admin-primary admin-primary--small" type="button" onClick={() => openProduct()}>+ Add product</button>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id}>
                        <td><strong>{product.title}</strong></td>
                        <td>{categoryNameFor(product.category)}</td>
                        <td>{kes(product.price)}</td>
                        <td>{product.stock}</td>
                        <td><span className={`admin-status ${product.is_sold ? "admin-status--sold" : ""}`}>{product.is_sold ? "Sold" : product.is_visible ? "Active" : "Hidden"}</span></td>
                        <td className="admin-row-actions">
                          <button type="button" onClick={() => openProduct(product)}>Edit</button>
                          <button className="danger" type="button" onClick={() => removeProduct(product)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {section === "categories" && (
            <section className="admin-page">
              <div className="admin-heading">
                <div><p className="eyebrow">Catalog</p><h1>Categories</h1></div>
              </div>
              <div className="admin-categories-grid">
                <form className="admin-card" onSubmit={submitCategory}>
                  <p className="eyebrow">{editingCategory ? "Edit category" : "New category"}</p>
                  <h2>{editingCategory ? "Update name" : "Add to catalog"}</h2>
                  <label htmlFor="category-name">Category name</label>
                  <input id="category-name" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="e.g. Electronics" />
                  <div className="admin-card__actions">
                    {editingCategory && <button type="button" onClick={() => { setEditingCategory(null); setCategoryName(""); }}>Cancel</button>}
                    <button className="admin-primary" type="submit" disabled={busy}>{editingCategory ? "Save changes" : "Add category"}</button>
                  </div>
                </form>
                <div className="admin-card admin-card--list">
                  {categories.map((category) => (
                    <div className="admin-list-row" key={category.id}>
                      <div><strong>{category.name}</strong><p>{products.filter((product) => product.category === category.id).length} products</p></div>
                      <div className="admin-row-actions">
                        <button type="button" onClick={() => { setEditingCategory(category); setCategoryName(category.name); }}>Edit</button>
                        <button className="danger" type="button" onClick={() => removeCategory(category)}>Delete</button>
                      </div>
                    </div>
                  ))}
                  {categories.length === 0 && <p className="admin-empty">No categories yet.</p>}
                </div>
              </div>
            </section>
          )}

          {section === "orders" && (
            <section className="admin-page">
              <div className="admin-heading"><div><p className="eyebrow">Sales</p><h1>Orders</h1></div></div>
              <div className="admin-table-wrap">
                <table className="admin-table admin-table--wide">
                  <thead><tr><th>Order</th><th>Customer</th><th>Product</th><th>Quantity</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>{orders.map((order) => (
                    <tr key={order.id}>
                      <td><strong>#{order.id}</strong><small>{order.location || "No area"}</small></td>
                      <td><strong>{order.name}</strong><small>{order.phone}</small></td>
                      <td>{order.product_title}</td>
                      <td>{order.quantity}</td>
                      <td><select className="admin-select" value={order.status} onChange={(event) => updateOrderStatus(order, event.target.value)}>{STATUS.map((status) => <option key={status} value={status}>{status}</option>)}</select></td>
                      <td><button className="danger" type="button" onClick={() => removeOrder(order)}>Delete</button></td>
                    </tr>
                  ))}</tbody>
                </table>
                {orders.length === 0 && <p className="admin-empty">No orders have been submitted.</p>}
              </div>
            </section>
          )}

          {section === "bids" && (
            <section className="admin-page">
              <div className="admin-heading"><div><p className="eyebrow">Sales</p><h1>Bids</h1></div></div>
              <div className="admin-table-wrap">
                <table className="admin-table admin-table--wide">
                  <thead><tr><th>Bid</th><th>Customer</th><th>Product</th><th>Amount</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                  <tbody>{bids.map((bid) => (
                    <tr key={bid.id}>
                      <td><strong>#{bid.id}</strong><small>{bid.note || "No note"}</small></td>
                      <td><strong>{bid.name}</strong><small>{bid.phone}</small></td>
                      <td>{bid.product_title}</td>
                      <td><strong>{kes(bid.amount)}</strong></td>
                      <td><select className="admin-select" value={bid.status} onChange={(event) => updateBidStatus(bid, event.target.value)}>{STATUS.map((status) => <option key={status} value={status}>{status}</option>)}</select></td>
                      <td><button className="danger" type="button" onClick={() => removeBid(bid)}>Delete</button></td>
                    </tr>
                  ))}</tbody>
                </table>
                {bids.length === 0 && <p className="admin-empty">No bids have been submitted.</p>}
              </div>
            </section>
          )}
        </section>
      </div>

      {productModal && (
        <div className="overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setProductModal(false); }}>
          <form className="admin-modal" onSubmit={submitProduct}>
            <div className="admin-modal__head">
              <div><p className="eyebrow">{editingProduct ? "Edit listing" : "New listing"}</p><h2>{editingProduct ? "Update product" : "Add product"}</h2></div>
              <button type="button" onClick={() => setProductModal(false)}>×</button>
            </div>
            <div className="admin-form-grid">
              <label className="admin-field admin-field--wide">Title<input required value={productForm.title} onChange={(event) => setProductForm({ ...productForm, title: event.target.value })} /></label>
              <label className="admin-field">Category<select value={productForm.category} onChange={(event) => setProductForm({ ...productForm, category: event.target.value })}><option value="">Uncategorised</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
              <label className="admin-field">Asking price (KES)<input required type="number" min="0" step="0.01" value={productForm.price} onChange={(event) => setProductForm({ ...productForm, price: event.target.value })} /></label>
              <label className="admin-field">Stock<input required type="number" min="0" value={productForm.stock} onChange={(event) => setProductForm({ ...productForm, stock: event.target.value })} /></label>
              <label className="admin-field">Minimum bid raise<input type="number" min="0" step="0.01" value={productForm.min_raise} onChange={(event) => setProductForm({ ...productForm, min_raise: event.target.value })} /></label>
              <label className="admin-field admin-field--wide">Description<textarea rows="4" value={productForm.description} onChange={(event) => setProductForm({ ...productForm, description: event.target.value })} /></label>
              <div className="admin-field admin-field--wide"><span>Photos</span><div className="admin-photo-inputs"><label>Photo 1<input name="image" type="file" accept="image/*" /></label><label>Photo 2<input name="image2" type="file" accept="image/*" /></label><label>Photo 3<input name="image3" type="file" accept="image/*" /></label></div></div>
            </div>
            <div className="admin-switches">
              {[["allow_bids", "Allow bids"], ["allow_orders", "Allow orders"], ["featured", "Featured"], ["is_sold", "Mark sold"], ["is_visible", "Visible in shop"]].map(([key, label]) => (
                <label key={key}><input type="checkbox" checked={Boolean(productForm[key])} onChange={(event) => setProductForm({ ...productForm, [key]: event.target.checked })} /><span>{label}</span></label>
              ))}
            </div>
            <div className="admin-modal__actions"><button type="button" onClick={() => setProductModal(false)}>Cancel</button><button className="admin-primary" type="submit" disabled={busy}>{busy ? "Saving..." : editingProduct ? "Save changes" : "Create product"}</button></div>
          </form>
        </div>
      )}
    </main>
  );
}
