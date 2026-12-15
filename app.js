// WILDMC Store — browser-safe client only. Never place a service-role key here.
const SUPABASE_URL = "https://rtxmajxfapfewqhjhbug.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_7J9LBr5OMFvx-yd9X0N3Lg_BYhO9rXl";
const UPI_ID = "9827529540@fam";
const UPI_QR_URL = "https://rtxmajxfapfewqhjhbug.supabase.co/storage/v1/object/public/store-assets/wildmc-upi-qr.png";
const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
const $ = (id) => document.getElementById(id);
let products = [];
let selectedProduct = null;

const PRODUCT_IMAGES = {
  WildKing: "https://media.discordapp.net/attachments/1571116699934269530/1571117828709285978/WILDKING_Kit__Ultimate_Minecraft_Rank.png?ex=6b226f80&is=6b211e00&hm=4f455aa6a0be78a62206732d75d2dd819e305723f4ff331599e08a3273b942dd&format=webp&quality=lossless&width=413&height=233",
  WildLegend: "https://media.discordapp.net/attachments/1571116699934269530/1571117686329712660/WildLegend_Kit__The_Legendary_WildMC_Experience_1.png?ex=6b226f5e&is=6b211dde&hm=2b3e4b4968bfb234dad2f2a1ff50da6702ce0cd6ccfb816ad7b601427b785927&format=webp&quality=lossless&width=413&height=233",
  Elite: "https://media.discordapp.net/attachments/1571116699934269530/1571117551029723206/WildMC_Elite_Kit_Banner.png?ex=6b226f3e&is=6b211dbe&hm=7de90218653315d8f4b6ec398025e2e951a7ecd0db89a6c3e95e93ef47154067&format=webp&quality=lossless&width=413&height=233"
};

$("year").textContent = new Date().getFullYear();
$("upi-qr").src = UPI_QR_URL;
function money(value) {
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value) || 0);
}
function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function description(p) {
  if (p.category === "rank") return ({
    Elite: "30-day Elite rank • Diamond kit included",
    WildLegend: "30-day WildLegend rank • Enchanted diamond kit included",
    WildKing: "30-day WildKing rank • Enchanted netherite kit included"
  })[p.name] || p.description || "30-day WILDMC rank";
  if (p.category === "keys") return p.name === "WildFall Key" ? "Unlock rewards from the WildFall crate." : "Unlock rewards from the Wild crate.";
  return p.description || "Add coins to your WILDMC balance.";
}
function card(p) {
  const image = PRODUCT_IMAGES[p.name];
  const tag = p.category === "rank" ? "30-DAY RANK • KIT INCLUDED" : p.category === "keys" ? "CRATE KEY" : "IN-GAME CURRENCY";
  return `<article class="product-card">
    ${image ? `<img class="product-image" src="${image}" alt="${escapeHtml(p.name)} kit preview" loading="lazy" onerror="this.hidden=true">` : `<div class="product-art ${p.category}"><span>${p.category === "keys" ? "✦" : "W"}</span></div>`}
    <div class="tag">${tag}</div><h3>${escapeHtml(p.name)}</h3><p>${escapeHtml(description(p))}</p>
    <div class="product-bottom"><span class="price">${money(p.price)}</span><button class="buy-button" data-buy="${escapeHtml(p.id)}">BUY NOW <span>↗</span></button></div>
  </article>`;
}
function renderProducts() {
  const groups = [
    ["rank-products", "rank", "No ranks are available right now."],
    ["key-products", "keys", "Crate keys are coming soon."],
    ["coin-products", "coins", "No coin packages are available right now."]
  ];
  for (const [id, category, empty] of groups) {
    const items = products.filter(p => p.category === category);
    $(id).innerHTML = items.length ? items.map(card).join("") : `<div class="empty-state">${empty}</div>`;
  }
}
async function loadProducts() {
  const { data, error } = await db.from("products").select("id,name,category,description,price").eq("is_active", true).order("price");
  if (error) {
    for (const id of ["rank-products", "key-products", "coin-products"]) $(id).innerHTML = '<div class="empty-state">Store items could not load. Please refresh or contact staff.</div>';
    console.error("Product loading error:", error);
    return;
  }
  products = data || [];
  renderProducts();
}
function showMessage(id, message, type = "") {
  $(id).textContent = message;
  $(id).className = type ? `message ${type}` : "message";
}
function openCheckout(product) {
  selectedProduct = product;
  $("checkout-title").textContent = product.name;
  $("checkout-price").textContent = money(product.price);
  $("checkout-form").reset();
  showMessage("checkout-message", "");
  $("checkout-dialog").showModal();
}
document.addEventListener("click", event => {
  const buy = event.target.closest("[data-buy]");
  if (buy) {
    const product = products.find(p => p.id === buy.dataset.buy);
    if (product) openCheckout(product);
  }
  const close = event.target.closest("[data-close]");
  if (close) $(close.dataset.close).close();
});
$("copy-upi").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(UPI_ID);
    $("copy-upi").textContent = "COPIED!";
  } catch {
    $("copy-upi").textContent = UPI_ID;
  }
});
$("checkout-form").addEventListener("submit", async event => {
  event.preventDefault();
  if (!selectedProduct) return;
  const button = $("submit-order");
  button.disabled = true;
  button.textContent = "SUBMITTING…";
  showMessage("checkout-message", "Submitting your order…");
  const { data, error } = await db.rpc("create_store_order", {
    p_product_id: selectedProduct.id,
    p_minecraft_username: $("minecraft-username").value.trim(),
    p_payment_reference: $("payment-reference").value.trim()
  });
  button.disabled = false;
  button.textContent = "I HAVE PAID — SUBMIT ORDER";
  if (error) {
    showMessage("checkout-message", error.message || "Could not submit your order. Please contact staff.", "error");
    return;
  }
  const order = Array.isArray(data) ? data[0] : data;
  $("order-result").textContent = order?.order_number ? `ORDER #${order.order_number}` : "ORDER RECEIVED";
  $("checkout-dialog").close();
  $("result-dialog").showModal();
});

// Staff access is checked against public.store_admins after Supabase Auth login.
$("admin-open").addEventListener("click", () => $("admin-dialog").showModal());
$("login-form").addEventListener("submit", async event => {
  event.preventDefault();
  showMessage("admin-message", "Signing in…");
  const { data, error } = await db.auth.signInWithPassword({
    email: $("admin-email").value.trim(),
    password: $("admin-password").value
  });
  if (error) return showMessage("admin-message", error.message, "error");
  await showAdmin(data.user);
});
async function showAdmin(user) {
  const { data: admin, error } = await db.from("store_admins").select("user_id").eq("user_id", user.id).maybeSingle();
  if (error || !admin) {
    await db.auth.signOut();
    showMessage("admin-message", "This account is not authorized as a WILDMC Store admin.", "error");
    return;
  }
  $("admin-login").hidden = true;
  $("admin-panel").hidden = false;
  $("admin-who").textContent = user.email || "Authorized staff";
  await loadOrders();
}
async function loadOrders() {
  const target = $("admin-orders");
  target.innerHTML = '<div class="loading">Loading orders…</div>';
  const { data, error } = await db.from("orders").select("*").order("created_at", { ascending: false }).limit(150);
  if (error) {
    target.textContent = error.message;
    return;
  }
  if (!data?.length) {
    target.innerHTML = '<div class="empty-state">No orders yet.</div>';
    return;
  }
  target.innerHTML = data.map(o => `<article class="order-row">
    <div class="order-head"><strong>ORDER #${escapeHtml(o.order_number)} · ${escapeHtml(o.product_name)}</strong><span class="status-pill">${escapeHtml(o.payment_status)} / ${escapeHtml(o.delivery_status)}</span></div>
    <div class="order-meta">Player: <b>${escapeHtml(o.minecraft_username)}</b><br>Amount: ${money(o.amount)}<br>Payment reference: <code>${escapeHtml(o.payment_reference || "—")}</code><br>Created: ${new Date(o.created_at).toLocaleString()}</div>
    <div class="order-actions">
      <button data-status="${escapeHtml(o.id)}" data-payment="verified">Verify payment</button>
      <button data-status="${escapeHtml(o.id)}" data-payment="rejected">Reject payment</button>
      <button data-status="${escapeHtml(o.id)}" data-delivery="delivered">Mark delivered</button>
      <button data-status="${escapeHtml(o.id)}" data-delivery="pending">Set delivery pending</button>
    </div>
  </article>`).join("");
}
$("admin-orders").addEventListener("click", async event => {
  const button = event.target.closest("button[data-status]");
  if (!button) return;
  button.disabled = true;
  const update = {};
  if (button.dataset.payment) update.payment_status = button.dataset.payment;
  if (button.dataset.delivery) update.delivery_status = button.dataset.delivery;
  const { error } = await db.from("orders").update(update).eq("id", button.dataset.status);
  button.disabled = false;
  if (error) {
    showMessage("admin-message", error.message, "error");
    return;
  }
  showMessage("admin-message", "Order updated.");
  await loadOrders();
});
$("admin-refresh").addEventListener("click", loadOrders);
$("admin-logout").addEventListener("click", async () => {
  await db.auth.signOut();
  $("admin-panel").hidden = true;
  $("admin-login").hidden = false;
  showMessage("admin-message", "Signed out.");
});
db.auth.getSession().then(async ({ data }) => {
  if (data.session) {
    $("admin-dialog").showModal();
    await showAdmin(data.session.user);
  }
});
loadProducts();
