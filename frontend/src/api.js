const BASE = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

async function request(path, options) {
  const res = await fetch(`${BASE}${path}`, { credentials: "include", ...options });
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

export const adminLogin = (password) => post("/admin/login/", { password });
export const adminSession = () => request("/admin/session/");
export const adminLogout = () =>
  request("/admin/session/", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });

export const getAdminCategories = () => request("/admin/categories/");
export const saveAdminCategory = (body, id) =>
  request(`/admin/categories/${id ? `${id}/` : ""}`, {
    method: id ? "PATCH" : "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
export const deleteAdminCategory = (id) =>
  request(`/admin/categories/${id}/`, { method: "DELETE" });

export const getAdminProducts = () => request("/admin/products/");
export const saveAdminProduct = (formData, id) =>
  request(`/admin/products/${id ? `${id}/` : ""}`, {
    method: id ? "PATCH" : "POST",
    body: formData,
  });
export const deleteAdminProduct = (id) =>
  request(`/admin/products/${id}/`, { method: "DELETE" });

export const getAdminOrders = () => request("/admin/orders/");
export const saveAdminOrder = (id, body) =>
  request(`/admin/orders/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
export const deleteAdminOrder = (id) =>
  request(`/admin/orders/${id}/`, { method: "DELETE" });

export const getAdminBids = () => request("/admin/bids/");
export const saveAdminBid = (id, body) =>
  request(`/admin/bids/${id}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
export const deleteAdminBid = (id) =>
  request(`/admin/bids/${id}/`, { method: "DELETE" });

export const kes = (n) => `KES ${Number(n).toLocaleString("en-KE", { maximumFractionDigits: 0 })}`;
