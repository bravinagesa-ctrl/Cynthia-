import { useEffect, useState } from "react";
import { kes, placeBid, placeOrder } from "../api.js";

const empty = { name: "", phone: "", location: "", note: "", quantity: 1, amount: "", website: "" };

export default function ProductModal({ product, whatsapp, onClose, onChanged }) {
  const [tab, setTab] = useState(product.allow_orders ? "order" : "bid");
  const [photo, setPhoto] = useState(0);
  const [form, setForm] = useState(empty);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const minBid = product.top_bid ? Number(product.top_bid) + Number(product.min_raise) : 1;
  const closed = product.is_sold;

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (tab === "order") {
        await placeOrder({ product: product.id, name: form.name, phone: form.phone, quantity: Number(form.quantity),
          location: form.location, note: form.note, website: form.website });
        setDone("Order sent. The owner will call or text you soon to confirm.");
      } else {
        await placeBid({ product: product.id, name: form.name, phone: form.phone, amount: form.amount,
          note: form.note, website: form.website });
        setDone(`Your bid of ${kes(form.amount)} is in. You'll be contacted if it wins.`);
      }
      setForm(empty);
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const waText = encodeURIComponent(`Hi, I'm interested in "${product.title}" (${kes(product.price)}).`);

  return (
    <div className="overlay" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={product.title} onClick={(e) => e.stopPropagation()}>
        <button className="modal__close" onClick={onClose} aria-label="Close">×</button>

        <div className="modal__media">
          <div className="modal__photo">
            {product.images[photo] ? <img src={product.images[photo]} alt={product.title} /> : <span className="tag__noimg">No photo yet</span>}
          </div>
          {product.images.length > 1 && (
            <div className="thumbs">
              {product.images.map((src, i) => (
                <button key={src} className={i === photo ? "on" : ""} onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`}>
                  <img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="modal__side">
          {product.category && <p className="tag__cat">{product.category}</p>}
          <h2>{product.title}</h2>
          <p className="modal__price">{kes(product.price)}</p>
          {product.top_bid && <p className="tag__bid">Top bid {kes(product.top_bid)} · {product.bid_count} bid{product.bid_count > 1 ? "s" : ""}</p>}
          {product.description && <p className="modal__desc">{product.description}</p>}
          <p className="modal__stock">{closed ? "This item has been sold." : `${product.stock} available`}</p>

          {closed ? null : done ? (
            <div className="done" role="status">
              <p>{done}</p>
              <button className="btn" onClick={onClose}>Back to the shop</button>
            </div>
          ) : (
            <>
              <div className="tabs" role="tablist">
                {product.allow_orders && <button role="tab" aria-selected={tab === "order"} className={tab === "order" ? "on" : ""} onClick={() => { setTab("order"); setError(""); }}>Buy now</button>}
                {product.allow_bids && <button role="tab" aria-selected={tab === "bid"} className={tab === "bid" ? "on" : ""} onClick={() => { setTab("bid"); setError(""); }}>Place a bid</button>}
              </div>

              <form onSubmit={submit} className="form">
                <input className="hp" tabIndex="-1" autoComplete="off" aria-hidden="true" value={form.website} onChange={set("website")} />
                <label>Your name<input required value={form.name} onChange={set("name")} autoComplete="name" /></label>
                <label>Phone number<input required type="tel" inputMode="tel" placeholder="07XX XXX XXX" value={form.phone} onChange={set("phone")} autoComplete="tel" /></label>

                {tab === "order" ? (
                  <>
                    <div className="row">
                      <label>Quantity<input type="number" min="1" max={product.stock} value={form.quantity} onChange={set("quantity")} /></label>
                      <label>Delivery area<input value={form.location} onChange={set("location")} placeholder="e.g. Uthiru" /></label>
                    </div>
                    <label>Note (optional)<textarea rows="2" value={form.note} onChange={set("note")} /></label>
                    <button className="btn" disabled={busy}>{busy ? "Sending…" : `Order for ${kes(product.price * (form.quantity || 1))}`}</button>
                  </>
                ) : (
                  <>
                    <label>Your bid (KES)
                      <input required type="number" min={minBid} step="1" value={form.amount} onChange={set("amount")} placeholder={`At least ${minBid}`} />
                    </label>
                    <label>Note (optional)<textarea rows="2" value={form.note} onChange={set("note")} /></label>
                    <button className="btn btn--bid" disabled={busy}>{busy ? "Sending…" : "Place bid"}</button>
                  </>
                )}
                {error && <p className="error" role="alert">{error}</p>}
              </form>
            </>
          )}

          {whatsapp && (
            <a className="wa" href={`https://wa.me/${whatsapp}?text=${waText}`} target="_blank" rel="noreferrer">
              Prefer to chat? Message on WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
