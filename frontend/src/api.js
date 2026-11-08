const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

async function request(path, options) {
  const res = await fetch(`${BASE}${path}`, options);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const first = Object.values(data).flat()[0];
    throw new Error(typeof first === "string" ? first : "Something went wrong. Please try again.");
  }
  return data;
}

const post = (path, body) =>
  request(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const getProducts = (category, q) => {
  const p = new URLSearchParams();
  if (category) p.set("category", category);
  if (q) p.set("q", q);
  return request(`/products/?${p}`);
};
export const getProduct = (id) => request(`/products/${id}/`);
export const getCategories = () => request("/categories/");
export const getInfo = () => request("/info/");
export const placeOrder = (body) => post("/orders/", body);
export const placeBid = (body) => post("/bids/", body);

export const kes = (n) => `KES ${Number(n).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;
