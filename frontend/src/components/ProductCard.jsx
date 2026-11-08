import { kes } from "../api.js";

export default function ProductCard({ product, onOpen }) {
  const { title, price, images, category, top_bid, is_sold, featured, bid_count } = product;
  return (
    <article className={`tag ${is_sold ? "tag--sold" : ""}`}>
      <button className="tag__btn" onClick={() => onOpen(product)} aria-label={`Open ${title}`}>
        <span className="tag__hole" aria-hidden="true" />
        <div className="tag__photo">
          {images[0] ? <img src={images[0]} alt={title} loading="lazy" /> : <span className="tag__noimg">No photo yet</span>}
          {featured && !is_sold && <span className="sticker sticker--new">Just in</span>}
          {is_sold && <span className="sticker sticker--sold">Sold</span>}
        </div>
        <div className="tag__body">
          {category && <p className="tag__cat">{category}</p>}
          <h3>{title}</h3>
          <div className="tag__prices">
            <span className="tag__price">{kes(price)}</span>
            {top_bid ? (
              <span className="tag__bid">Top bid {kes(top_bid)}{bid_count > 1 ? ` (${bid_count} bids)` : ""}</span>
            ) : (
              !is_sold && <span className="tag__bid tag__bid--empty">No bids yet</span>
            )}
          </div>
        </div>
      </button>
    </article>
  );
}
