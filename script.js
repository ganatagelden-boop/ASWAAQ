// ====== المنتجات بتتحمل من السيرفر (/api/products) ======
// الأرز والسكر والمكرونة من متوسطات السوق المصري المنشورة (نوفمبر 2026).
// باقي الأصناف (بهارات، ألبان، مجمدات، منظفات...) أسعار تقديرية - راجعها بأسعار فرعك.
// لو عندك صورة للمنتج حط مسارها في image (مثال: "images/tomato.jpg")،
// ولو سيبته فاضي هيظهر الإيموجي.
let WHATSAPP_NUMBER = "201006561577";
let PRODUCTS = [];

// ====== الحالة ======
let cart = JSON.parse(localStorage.getItem("cart") || "{}");
let activeCat = "الكل";
let query = "";

const $ = (s) => document.querySelector(s);
const money = (n) => `${n.toLocaleString("ar-EG")} جنيه`;

// ====== العرض ======
function renderChips() {
  const cats = ["الكل", ...new Set(PRODUCTS.map(p => p.cat))];
  $("#chips").innerHTML = cats.map(c =>
    `<button class="chip ${c === activeCat ? "active" : ""}" data-cat="${c}">${c}</button>`
  ).join("");
}

function thumb(p) {
  if (!p.image) return p.emoji;
  return `<img src="${p.image}" alt="${p.name}" loading="lazy"
    onerror="this.parentNode.textContent='${p.emoji}'">`;
}

function renderGrid() {
  const list = PRODUCTS.filter(p =>
    (activeCat === "الكل" || p.cat === activeCat) && p.name.includes(query.trim())
  );
  $("#grid").innerHTML = list.length ? list.map(p => `
    <article class="card">
      <div class="thumb">${thumb(p)}</div>
      <div class="card-body">
        <h3>${p.name}</h3>
        <span class="unit">${p.cat} • ${p.unit}</span>
        <span class="price">${money(p.price)}</span>
        <button class="add" data-id="${p.id}">أضف للسلة</button>
      </div>
    </article>`).join("") : `<p class="empty">مفيش منتجات مطابقة.</p>`;
}

function renderCart() {
  const items = Object.entries(cart).map(([id, q]) => ({ p: PRODUCTS.find(x => x.id == id), q }));
  const count = items.reduce((s, i) => s + i.q, 0);
  const total = items.reduce((s, i) => s + i.q * i.p.price, 0);
  $("#cartCount").textContent = count;
  $("#cartTotal").textContent = money(total);
  $("#cartItems").innerHTML = items.length ? items.map(({ p, q }) => `
    <div class="line">
      <div class="name">${p.emoji} ${p.name}<div class="sub">${money(p.price)} / ${p.unit}</div></div>
      <div class="qty">
        <button data-dec="${p.id}">−</button><span>${q}</span><button data-inc="${p.id}">+</button>
      </div>
    </div>`).join("") : `<p class="empty">السلة فاضية.</p>`;
  localStorage.setItem("cart", JSON.stringify(cart));
}

function change(id, d) {
  cart[id] = (cart[id] || 0) + d;
  if (cart[id] <= 0) delete cart[id];
  renderCart();
}

function toggleDrawer(open) {
  $("#drawer").classList.toggle("open", open);
  $("#overlay").classList.toggle("show", open);
}

// ====== الأحداث ======
$("#chips").addEventListener("click", e => {
  const c = e.target.dataset.cat;
  if (!c) return;
  activeCat = c; renderChips(); renderGrid();
});
$("#search").addEventListener("input", e => { query = e.target.value; renderGrid(); });
$("#grid").addEventListener("click", e => {
  const id = e.target.dataset.id;
  if (id) { change(id, 1); e.target.textContent = "تمت الإضافة ✓"; setTimeout(() => e.target.textContent = "أضف للسلة", 900); }
});
$("#cartItems").addEventListener("click", e => {
  if (e.target.dataset.inc) change(e.target.dataset.inc, 1);
  if (e.target.dataset.dec) change(e.target.dataset.dec, -1);
});
$("#openCart").onclick = () => toggleDrawer(true);
$("#closeCart").onclick = $("#overlay").onclick = () => toggleDrawer(false);

$("#checkout").onclick = async () => {
  const items = Object.entries(cart).map(([id, qty]) => ({ id: +id, qty }));
  if (!items.length) return alert("السلة فاضية");
  const name = $("#cName").value.trim(), phone = $("#cPhone").value.trim(), address = $("#cAddress").value.trim();
  if (!name || phone.length < 10 || !address) return alert("من فضلك اكتب الاسم ورقم الموبايل والعنوان");
  const btn = $("#checkout"); btn.disabled = true; btn.textContent = "جاري إرسال الطلب...";
  try {
    const r = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, address, note: $("#cNote").value.trim(), items }) });
    const o = await r.json();
    if (!r.ok) throw new Error(o.error || "حصلت مشكلة");
    const lines = o.items.map(i => `• ${i.name} × ${i.qty} = ${i.qty * i.price} جنيه`);
    const msg = `طلب جديد رقم #${o.id} من موقع أسواق المصري:\n${lines.join("\n")}\nالإجمالي: ${o.total} جنيه\nالاسم: ${name}\nالعنوان: ${address}\nموبايل: ${phone}`;
    cart = {}; renderCart(); toggleDrawer(false);
    alert(`تم استلام طلبك رقم #${o.id} ✓ هنتواصل معاك قريب.`);
    window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
  } catch (e) { alert(e.message); }
  btn.disabled = false; btn.textContent = "تأكيد الطلب";
};

async function init() {
  try {
    const r = await fetch("/api/products"); const d = await r.json();
    PRODUCTS = d.products; if (d.whatsapp) WHATSAPP_NUMBER = d.whatsapp;
  } catch (e) { $("#grid").innerHTML = '<p class="empty">تعذّر تحميل المنتجات، حدّث الصفحة.</p>'; return; }
  for (const id of Object.keys(cart)) if (!PRODUCTS.find(p => p.id == id)) delete cart[id];
  renderChips(); renderGrid(); renderCart();
}
$("#year").textContent = new Date().getFullYear();

init();
