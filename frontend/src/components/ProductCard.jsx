import { kes } from "../api.js";

export default function ProductCard({ product, onOpen, onAdd, onWishlist, wished }) {
  const { title, price, images, category, top_bid, is_sold, featured, bid_count, allow_orders } = product;
  return (
    <article className={`store-card ${is_sold ? "store-card--sold" : ""}`}>
      <div className="store-card__media">
        <button type="button" className="store-card__image" onClick={() => onOpen(product)} aria-label={`View ${title}`}>
          {images[0] ? <img src={images[0]} alt={title} loading="lazy" /> : <span className="store-card__placeholder">{title?.slice(0, 1)}</span>}
        </button>
        {featured && !is_sold && <span className="store-card__badge">New</span>}
        {is_sold && <span className="store-card__badge store-card__badge--sold">Sold</span>}
        {!is_sold && <button type="button" className={wished ? "store-card__wish store-card__wish--active" : "store-card__wish"} onClick={() => onWishlist(product)} aria-label={wished ? `Remove ${title} from wishlist` : `Save ${title}`}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill={wished ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg>
        </button>}
        {!is_sold && allow_orders && <button type="button" className="store-card__quick" onClick={() => onAdd(product)}>Quick add</button>}
      </div>
      <button type="button" className="store-card__copy" onClick={() => onOpen(product)}>
        {category && <span>{category}</span>}
        <h3>{title}</h3>
        <div><strong>{kes(price)}</strong>{top_bid && <small>{kes(top_bid)} top bid</small>}</div>
        {bid_count > 0 && <p>{bid_count} bid{bid_count === 1 ? "" : "s"}</p>}
      </button>
    </article>
  );
}
