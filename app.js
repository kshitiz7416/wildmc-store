// WILDMC Store - public browser configuration only.
// Never put a Supabase service_role/secret key in this file.
const SUPABASE_URL = "https://rtxmajxfapfewqhjhbug.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_7J9LBr5OMFvx-yd9X0N3Lg_BYhO9rXl";
const UPI_ID = "9827529540@fam";
const UPI_QR_URL = "https://rtxmajxfapfewqhjhbug.supabase.co/storage/v1/object/public/store-assets/wildmc-upi-qr.png";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);
let selectedProduct = null;

$("year").textContent = new Date().getFullYear();
$("upi-qr").src = UPI_QR_URL;

function money(value) {
  return new Intl.NumberFormat("en-IN", {style:"currency", currency:"INR", maximumFractionDigits:0}).format(value);
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function productDescription(p) {
  if (p.category === "rank") {
    const descriptions = {
      "Elite":"30-day Elite rank • Unenchanted diamond kit included",
      "WildLegend":"30-day WildLegend rank • Enchanted diamond kit included",
      "WildKing":"30-day WildKing rank • Fully enchanted netherite kit included"
    };
    return descriptions[p.name] || p.description || "30-day rank";
  }
  if (p.category === "keys") return p.description || "Use this key to unlock crate rewards in-game.";\n  return p.description || "In-game coin package";
}
function productCard(p) {
  return `<article class="product-card">
    <div class="tag">${p.category === "rank" ? "30-DAY RANK • KIT INCLUDED" : "WILDMC CURRENCY"}</div>
    <h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(productDescription(p))}</p>
    <div class="product-bottom"><span class="price">${money(p.price)}</span><button class="buy-button" data-buy="${escapeHtml(p.id)}">BUY NOW ↗</button></div>
  </article>`;
}
async function loadProducts() {
  const {data, error} = await db.from("products").select("id,name,category,description,price").eq("is_active", true).order("price");
  if (error) {
    $("rank-products").innerHTML = `<div class="loading">Couldn't load products. Please refresh or contact WILDMC staff.</div>`;
    $("coin-products").innerHTML = "";
    console.error(error);
    return;
  }
  const ranks = data.filter(p => p.category === "rank");
  const keys = data.filter(p => p.category === "keys");
  const coins = data.filter(p => p.category === "coins");
  $("rank-products").innerHTML = ranks.length ? ranks.map(productCard).join("") : `<div class="loading">No ranks are available right now.</div>`;
  $("key-products").innerHTML = keys.length ? keys.map(productCard).join("") : `<div class="loading">Crate keys are coming soon.</div>`;
  $("coin-products").innerHTML = coins.length ? coins.map(productCard).join("") : `<div class="loading">No coin packages are available right now.</div>`;
}
function openCheckout(product) {
  selectedProduct = product;
  $("checkout-title").textContent = product.name;
  $("checkout-price").textContent = money(product.price);
  $("checkout-message").textContent = "";
  $("checkout-message").className = "message";
  $("checkout-form").reset();
  $("checkout-dialog").showModal();
}
document.addEventListener("click", e => {
  const buy = e.target.closest("[data-buy]");
  if (buy) {
    const product = window.storeProducts?.find(p => p.id === buy.dataset.buy);
    if (product) openCheckout(product);
  }
  const close = e.target.closest("[data-close]");
  if (close) $(close.dataset.close).close();
});
async function refreshProductsForButtons() {
  const {data} = await db.from("products").select("id,name,category,description,price").eq("is_active", true);
  window.storeProducts = data || [];
}
$("copy-upi").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(UPI_ID); $("copy-upi").textContent = "Copied!"; }
  catch { $("copy-upi").textContent = UPI_ID; }
});
$("checkout-form").addEventListener("submit", async e => {
  e.preventDefault();
  if (!selectedProduct) return;
  const button = $("submit-order");
  const msg = $("checkout-message");
  button.disabled = true; button.textContent = "SUBMITTING…";
  msg.textContent = ""; msg.className = "message";
  const username = $("minecraft-username").value.trim();
  const reference = $("payment-reference").value.trim();
  const {data, error} = await db.rpc("create_store_order", {
    p_product_id: selectedProduct.id,
    p_minecraft_username: username,
    p_payment_reference: reference
  });
  button.disabled = false; button.textContent = "I HAVE PAID — SUBMIT ORDER";
  if (error) {
    msg.textContent = error.message || "Could not submit your order. Please contact staff.";
    msg.className = "message error"; return;
  }
  const order = Array.isArray(data) ? data[0] : data;
  $("order-result").textContent = `#${order.order_number}`;
  $("checkout-dialog").close();
  $("result-dialog").showModal();
});

$("admin-open").addEventListener("click", () => $("admin-dialog").showModal());
$("login-form").addEventListener("submit", async e => {
  e.preventDefault();
  const msg = $("admin-message"); msg.textContent = "Signing in…"; msg.className = "message";
  const {data, error} = await db.auth.signInWithPassword({
    email: $("admin-email").value.trim(),
    password: $("admin-password").value
  });
  if (error) { msg.textContent = error.message; msg.className = "message error"; return; }
  await showAdmin(data.user);
});
async function showAdmin(user) {
  const msg = $("admin-message");
  const {data:admin, error:adminError} = await db.from("store_admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (adminError || !admin) {
    await db.auth.signOut();
    msg.textContent = "This account is not authorized as a WILDMC Store admin.";
    msg.className = "message error"; return;
  }
  $("admin-login").hidden = true; $("admin-panel").hidden = false;
  $("admin-who").textContent = user.email || "Signed in";
  await loadOrders();
}
async function loadOrders() {
  const target = $("admin-orders"); target.innerHTML = `<div class="loading">Loading orders…</div>`;
  const {data, error} = await db.from("orders").select("*").order("created_at", {ascending:false}).limit(100);
  if (error) { target.textContent = error.message; return; }
  if (!data.length) { target.innerHTML = `<div class="loading">No orders yet.</div>`; return; }
  target.innerHTML = data.map(o => `<article class="order-row">
    <strong>Order #${o.order_number} — ${escapeHtml(o.product_name)}</strong>
    <div class="order-meta">Player: ${escapeHtml(o.minecraft_username)}<br>Amount: ${money(o.amount)}<br>Payment: ${escapeHtml(o.payment_status)} • Delivery: ${escapeHtml(o.delivery_status)}<br>Reference: ${escapeHtml(o.payment_reference || "—")}<br>Created: ${new Date(o.created_at).toLocaleString()}</div>
    <div class="order-actions">
      <button data-status="${o.id}" data-payment="verified">Mark payment verified</button>
      <button data-status="${o.id}" data-payment="rejected">Reject payment</button>
      <button data-status="${o.id}" data-delivery="delivered">Mark delivered</button>
    </div>
  </article>`).join("");
}
$("admin-orders").addEventListener("click", async e => {
  const btn = e.target.closest("button[data-status]"); if (!btn) return;
  btn.disabled = true;
  const update = {};
  if (btn.dataset.payment) update.payment_status = btn.dataset.payment;
  if (btn.dataset.delivery) update.delivery_status = btn.dataset.delivery;
  const {error} = await db.from("orders").update(update).eq("id", btn.dataset.status);
  btn.disabled = false;
  if (error) { $("admin-message").textContent = error.message; $("admin-message").className = "message error"; }
  else await loadOrders();
});
$("admin-refresh").addEventListener("click", loadOrders);
$("admin-logout").addEventListener("click", async () => {
  await db.auth.signOut();
  $("admin-panel").hidden = true; $("admin-login").hidden = false;
  $("admin-message").textContent = "Signed out.";
});
db.auth.getSession().then(async ({data}) => {
  if (data.session) {
    $("admin-dialog").showModal();
    await showAdmin(data.session.user);
  }
});
async function init() { await loadProducts(); await refreshProductsForButtons(); }
init();
