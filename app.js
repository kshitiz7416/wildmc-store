// WILDMC Store — browser-safe Supabase client. Never expose service-role keys here.
const SUPABASE_URL="https://rtxmajxfapfewqhjhbug.supabase.co";
const SUPABASE_PUBLISHABLE_KEY="sb_publishable_7J9LBr5OMFvx-yd9X0N3Lg_BYhO9rXl";
const UPI_ID="9827529540@fam";
const UPI_QR_URL="https://rtxmajxfapfewqhjhbug.supabase.co/storage/v1/object/public/store-assets/wildmc-upi-qr.png";
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
const $=id=>document.getElementById(id);
let products=[],selectedProduct=null;
const category=document.body.dataset.category||"all";
const PRODUCT_IMAGES={
WildKing:"https://i.ibb.co/HLm22zhY/Gemini-Generated-Image.png",
WildLegend:"https://media.discordapp.net/attachments/1571116699934269530/1571117686329712660/WildLegend_Kit__The_Legendary_WildMC_Experience_1.png?ex=6b226f5e&is=6b211dde&hm=2b3e4b4968bfb234dad2f2a1ff50da6702ce0cd6ccfb816ad7b601427b785927&format=webp&quality=lossless&width=413&height=233",
Elite:"https://media.discordapp.net/attachments/1571116699934269530/1571117551029723206/WildMC_Elite_Kit_Banner.png?ex=6b226f3e&is=6b211dbe&hm=7de90218653315d8f4b6ec398025e2e951a7ecd0db89a6c3e95e93ef47154067&format=webp&quality=lossless&width=413&height=233"};
if($("year"))$("year").textContent=new Date().getFullYear();
if($("upi-qr"))$("upi-qr").src=UPI_QR_URL;
const money=v=>new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR",maximumFractionDigits:0}).format(Number(v)||0);
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function desc(p){if(p.category==="hearts")return p.description||"Lifesteal hearts. Rate: ₹1 = 1 heart.";if(p.category==="rank")return({Elite:"30-day Elite rank access",WildLord:"30-day WildLord rank access",WildLegend:"30-day WildLegend rank access",WildKing:"30-day WildKing rank access",WildApex:"30-day WildApex rank access"})[p.name]||p.description||"30-day WILDMC rank";if(p.category==="keys")return p.name==="WildFall Key"?"Unlock rewards from the WildFall crate.":"Unlock rewards from the Wild crate.";return p.description||"Add coins to your WILDMC balance."}
function card(p){const image=PRODUCT_IMAGES[p.name],tag=p.category==="hearts"?"LIFESTEAL HEARTS":p.category==="rank"?"30-DAY RANK":p.category==="keys"?"CRATE KEY":"IN-GAME CURRENCY";return `<article class="product-card">${image?`<img class="product-image" src="${image}" alt="${esc(p.name)} kit preview" loading="lazy" onerror="this.hidden=true">`:`<div class="product-art ${p.category}"><span>${p.category==="hearts"?"♥":p.category==="keys"?"✦":"W"}</span></div>`}<div class="tag">${tag}</div><h3>${esc(p.name)}</h3><p>${esc(desc(p))}</p><div class="product-bottom"><span class="price">${money(p.price)}</span><button class="buy-button" data-buy="${esc(p.id)}">BUY NOW ↗</button></div></article>`}
async function loadProducts(){const targets={rank:"rank-products",keys:"key-products",coins:"coin-products",hearts:"heart-products"};const {data,error}=await db.from("products").select("id,name,category,description,price").eq("is_active",true).order("price");if(error){const el=$(targets[category]);if(el)el.innerHTML='<div class="empty-state">Store items could not load. Please refresh or contact staff.</div>';console.error(error);return}products=data||[];if(category==="all"){for(const [cat,id]of Object.entries(targets)){const el=$(id);if(el){const items=products.filter(p=>p.category===cat);el.innerHTML=items.slice(0,3).map(card).join("")}}}else{const el=$(targets[category]);if(el){const items=products.filter(p=>p.category===category);el.innerHTML=items.length?items.map(card).join(""):'<div class="empty-state">No items are available right now.</div>'}}}
function msg(id,value,type=""){const el=$(id);if(el){el.textContent=value;el.className=type?`message ${type}`:"message"}}
let currentUser=null,currentProfile=null;
async function loadCurrentProfile(user){
  if(!user){currentUser=null;currentProfile=null;return null}
  currentUser=user;
  let {data:profile,error}=await db.from("store_profiles").select("user_id,minecraft_username").eq("user_id",user.id).maybeSingle();
  if(error)throw error;
  if(!profile){
    const username=String(user.user_metadata?.minecraft_username||"").trim();
    if(username){
      const result=await db.from("store_profiles").upsert({user_id:user.id,minecraft_username:username},{onConflict:"user_id"}).select("user_id,minecraft_username").single();
      if(result.error)throw result.error;
      profile=result.data;
    }
  }
  currentProfile=profile||null;
  return currentProfile;
}
function statusText(value){return ({submitted:"Submitted — awaiting payment review",verified:"Payment verified",rejected:"Payment rejected",pending:"Awaiting delivery",delivered:"Delivered"})[String(value||"").toLowerCase()]||String(value||"Pending").replace(/_/g," ")}
function checkout(p){if(!currentUser||!currentProfile){window.location.href="account.html?return=store";return}selectedProduct=p;$("minecraft-username").value=currentProfile.minecraft_username;$("minecraft-username").readOnly=true;$("checkout-title").textContent=p.name;$("checkout-price").textContent=money(p.price);$("checkout-form").reset();msg("checkout-message","");$("checkout-dialog").showModal()}
document.addEventListener("click",e=>{if(e.target.closest("#track-order-open"))$("track-order-dialog").showModal();const buy=e.target.closest("[data-buy]");if(buy){const p=products.find(x=>x.id===buy.dataset.buy);if(p)checkout(p)}const close=e.target.closest("[data-close]");if(close)$(close.dataset.close).close()});
document.addEventListener("click",async e=>{const b=e.target.closest("[data-copy-text]");if(!b)return;const value=b.dataset.copyText;try{await navigator.clipboard.writeText(value);const previous=b.textContent;b.textContent="COPIED";setTimeout(()=>b.textContent=previous,1600)}catch{b.textContent=value}});
if($("copy-upi"))$("copy-upi").addEventListener("click",async()=>{try{await navigator.clipboard.writeText(UPI_ID);$("copy-upi").textContent="COPIED"}catch{$("copy-upi").textContent=UPI_ID}});
if($("checkout-form"))$("checkout-form").addEventListener("submit",async e=>{e.preventDefault();if(!selectedProduct)return;const b=$("submit-order");b.disabled=true;b.textContent="SUBMITTING…";msg("checkout-message","Submitting your order…");const{data,error}=await db.rpc("create_store_order",{p_product_id:selectedProduct.id,p_minecraft_username:currentProfile?.minecraft_username||"",p_payment_reference:$("payment-reference").value.trim()});b.disabled=false;b.textContent="I HAVE PAID — SUBMIT ORDER";if(error){msg("checkout-message",error.message||"Could not submit order.","error");return}const order=Array.isArray(data)?data[0]:data;$("order-result").textContent=order?.order_number?`ORDER #${order.order_number}`:"ORDER RECEIVED";$("checkout-dialog").close();$("result-dialog").showModal()});
if($("admin-open"))$("admin-open").addEventListener("click",()=>$("admin-dialog").showModal());
if($("login-form"))$("login-form").addEventListener("submit",async e=>{e.preventDefault();msg("admin-message","Signing in…");const{data,error}=await db.auth.signInWithPassword({email:$("admin-email").value.trim(),password:$("admin-password").value});if(error){msg("admin-message",error.message,"error");return}await showAdmin(data.user)});
async function showAdmin(user){const{data:admin,error}=await db.from("store_admins").select("user_id").eq("user_id",user.id).maybeSingle();if(error||!admin){await db.auth.signOut();msg("admin-message","This account is not authorized as a WILDMC Store admin.","error");return}$("admin-login").hidden=true;$("admin-panel").hidden=false;$("admin-who").textContent=user.email||"Authorized staff";await loadOrders()}
async function loadOrders(){const target=$("admin-orders");target.innerHTML='<div class="loading">Loading orders…</div>';const{data,error}=await db.from("orders").select("*").order("created_at",{ascending:false}).limit(150);if(error){target.textContent=error.message;return}if(!data?.length){target.innerHTML='<div class="empty-state">No orders yet.</div>';return}target.innerHTML=data.map(o=>`<article class="order-row"><div class="order-head"><strong>ORDER #${esc(o.order_number)} · ${esc(o.product_name)}</strong><span class="status-pill">${esc(o.payment_status)} / ${esc(o.delivery_status)}</span></div><div class="order-meta">Player: <b>${esc(o.minecraft_username)}</b><br>Amount: ${money(o.amount)}<br>Payment reference: <code>${esc(o.payment_reference||"—")}</code><br>Created: ${new Date(o.created_at).toLocaleString()}</div><div class="order-actions"><button data-status="${esc(o.id)}" data-payment="verified">Verify payment</button><button data-status="${esc(o.id)}" data-payment="rejected">Reject payment</button><button data-status="${esc(o.id)}" data-delivery="delivered">Mark delivered</button><button data-status="${esc(o.id)}" data-delivery="pending">Set delivery pending</button></div></article>`).join("")}
if($("admin-orders"))$("admin-orders").addEventListener("click",async e=>{const b=e.target.closest("button[data-status]");if(!b)return;b.disabled=true;const update={};if(b.dataset.payment)update.payment_status=b.dataset.payment;if(b.dataset.delivery)update.delivery_status=b.dataset.delivery;const{error}=await db.from("orders").update(update).eq("id",b.dataset.status);b.disabled=false;if(error){msg("admin-message",error.message,"error");return}msg("admin-message","Order updated.");await loadOrders()});
if($("admin-refresh"))$("admin-refresh").addEventListener("click",loadOrders);
if($("admin-logout"))$("admin-logout").addEventListener("click",async()=>{await db.auth.signOut();$("admin-panel").hidden=true;$("admin-login").hidden=false;msg("admin-message","Signed out.")});
db.auth.getSession().then(async({data})=>{if(data.session&&$("admin-dialog")){$("admin-dialog").showModal();await showAdmin(data.session.user)}});

async function refreshAccountPage(){
  if(!$("account-view"))return;
  const {data:{user}}=await db.auth.getUser();
  if(!user){$("account-auth").hidden=false;$("account-dashboard").hidden=true;return}
  try{await loadCurrentProfile(user)}catch(e){msg("account-message",e.message||"Could not load your player profile.","error");return}
  if(!currentProfile){$("account-auth").hidden=false;$("account-dashboard").hidden=true;msg("account-message","Your player profile is missing. Please contact WILDMC staff.","error");return}
  $("account-auth").hidden=true;$("account-dashboard").hidden=false;
  $("account-email").textContent=user.email||"";
  $("account-username").textContent=currentProfile.minecraft_username;
  await loadPlayerOrders();
}
async function loadPlayerOrders(){
  const target=$("player-orders");if(!target)return;
  target.innerHTML='<div class="loading">Loading your orders…</div>';
  const {data,error}=await db.from("orders").select("order_number,product_name,amount,payment_status,delivery_status,created_at").order("created_at",{ascending:false}).limit(100);
  if(error){target.innerHTML='<p class="message error">Could not load orders. Please refresh.</p>';return}
  if(!data?.length){target.innerHTML='<div class="empty-state">You have no orders yet. Your future purchases will appear here.</div>';return}
  target.innerHTML=data.map(o=>`<article class="player-order"><div class="player-order-top"><strong>ORDER #${esc(o.order_number)}</strong><span class="status-pill">${esc(statusText(o.delivery_status))}</span></div><h3>${esc(o.product_name)}</h3><div class="player-order-meta">${money(o.amount)} · ${new Date(o.created_at).toLocaleString()}</div><div class="player-order-status"><span>Payment: <b>${esc(statusText(o.payment_status))}</b></span><span>Delivery: <b>${esc(statusText(o.delivery_status))}</b></span></div></article>`).join("");
}
if($("account-view")){
  $("register-form").addEventListener("submit",async e=>{
    e.preventDefault();const b=$("register-submit");b.disabled=true;b.textContent="CREATING ACCOUNT…";msg("account-message","Registering your WILDMC account…");
    const email=$("register-email").value.trim(),password=$("register-password").value,username=$("register-username").value.trim();
    const {data,error}=await db.auth.signUp({email,password,options:{emailRedirectTo:window.location.origin+"/account.html",data:{minecraft_username:username}}});
    b.disabled=false;b.textContent="CREATE ACCOUNT";
    if(error){msg("account-message",error.message,"error");return}
    if(data.session&&data.user){try{await loadCurrentProfile(data.user);await refreshAccountPage();msg("account-message","Your account is ready. Welcome to WILDMC!")}catch(err){msg("account-message",err.message,"error")}}
    else msg("account-message","Registration successful! Check your email and confirm your address, then return here and log in.");
  });
  $("login-form-account").addEventListener("submit",async e=>{
    e.preventDefault();const b=$("login-submit");b.disabled=true;b.textContent="SIGNING IN…";msg("account-message","Signing you in…");
    const {data,error}=await db.auth.signInWithPassword({email:$("login-email").value.trim(),password:$("login-password").value});
    b.disabled=false;b.textContent="LOGIN";
    if(error){msg("account-message",error.message,"error");return}
    try{await refreshAccountPage();msg("account-message","You are signed in.")}catch(err){msg("account-message",err.message,"error")}
  });
  $("show-register").addEventListener("click",()=>{$("login-panel").hidden=true;$("register-panel").hidden=false;msg("account-message","")});
  $("show-login").addEventListener("click",()=>{$("register-panel").hidden=true;$("login-panel").hidden=false;msg("account-message","")});
  $("forgot-password").addEventListener("click",async()=>{const email=$("login-email").value.trim();if(!email){msg("account-message","Enter your email address first.","error");return}const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:window.location.origin+"/account.html"});msg("account-message",error?error.message:"If this email is registered, a password reset link has been sent.",error?"error":"")});
  $("account-logout").addEventListener("click",async()=>{const {error}=await db.auth.signOut();if(error){msg("account-message",error.message,"error");return}currentUser=null;currentProfile=null;await refreshAccountPage();msg("account-message","You have been logged out.")});
  $("orders-refresh").addEventListener("click",loadPlayerOrders);
  db.auth.getUser().then(async({data})=>{if(data.user){await refreshAccountPage()}});
}

db.auth.getSession().then(async({data})=>{if(data.session){try{await loadCurrentProfile(data.session.user)}catch(e){console.error("Player profile load failed",e)}}});
loadProducts();