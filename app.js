// ============================================================================
// DATA DUMMY AWAL (Untuk pengujian langsung di browser sebelum koneksi database)
// ============================================================================
const DUMMY_PORTFOLIOS = [
  {
    id: "dummy-1",
    title: "Timer Fokus Mode Kokpit Sci-Fi",
    category: "Alat Bantu & Game UI",
    summary: "Timer belajar 25 menit dengan indikator progress sederhana ala antarmuka kokpit pesawat luar angkasa.",
    content:
      "Eksperimen membuat timer Pomodoro ringan tanpa distraksi. Terinspirasi dari HUD game sci-fi yang bersih dan minim teks agar mata tetap nyaman saat belajar atau ngoding di malam hari.",
    image_url: "https://placehold.co/600x400?text=Timer+Kokpit+Sci-Fi",
    created_at: "2026-12-01T10:00:00Z"
  },
  {
    id: "dummy-2",
    title: "Pemutar Suara Ambient Stasiun Orbit",
    category: "Musik & Hiburan Digital",
    summary: "Alat bantu pemutar suara latar statis dan lo-fi ringan untuk menemani pengerjaan tugas RPL.",
    content:
      "Mini-project untuk menggabungkan kontrol volume sederhana dengan daftar putar suara ambient santai. Dibuat agar bisa memecah tugas besar menjadi sesi kerja kecil tanpa terasa melelahkan.",
    image_url: "",
    created_at: "2026-12-05T14:30:00Z"
  },
  {
    id: "dummy-3",
    title: "Generator Checklist Tugas Bertahap",
    category: "Otomasi & Produktivitas",
    summary: "Catatan alat bantu untuk memecah proyek sekolah menjadi langkah kecil yang mudah dicentang.",
    content:
      "Alat bantu harian untuk menerapkan pola kerja efisien dan bertahap. Cukup ketik target utama, lalu pecah menjadi beberapa sub-tugas singkat agar progres terasa nyata dan selesai tepat waktu.",
    image_url: "https://placehold.co/600x400?text=Checklist+Bertahap",
    created_at: "2026-12-10T09:15:00Z"
  }
];

const FALLBACK_IMAGE_URL = "https://placehold.co/600x400";
const STORAGE_KEY_ITEMS = "perakit_piksel_portfolios_v1";
const STORAGE_KEY_SESSION = "perakit_piksel_dummy_session_v1";

// Kredensial simulasi login dummy (hanya untuk tahap Foundation sebelum Supabase aktif)
const DUMMY_ADMIN_EMAIL = "admin@perakitpiksel.dev";
const DUMMY_ADMIN_PASSWORD = "admin123";

// ============================================================================
// TODO: INTEGRASI SUPABASE — Isi URL & Anon Key dari Project Settings Supabase
// ============================================================================
const SUPABASE_URL = "https://qlabaebsaizxwpknathb.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_vUirzgfFZupVsHHfuudH1w_G4kAtGXj";

let memoryItems = [...DUMMY_PORTFOLIOS];
let memorySession = null;

function isSupabaseConfigured() {
  return (
    typeof window.supabase !== "undefined" &&
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_ANON_KEY) &&
    SUPABASE_URL !== "YOUR_SUPABASE_URL" &&
    SUPABASE_ANON_KEY !== "YOUR_SUPABASE_ANON_KEY"
  );
}

function getSupabaseClient() {
  if (!isSupabaseConfigured()) return null;
  if (!window.__supabaseClient) {
    window.__supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return window.__supabaseClient;
}

// Helper penyimpanan lokal untuk mode dummy agar sinkron antara index.html & admin.html
function readDummyItems() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ITEMS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(DUMMY_PORTFOLIOS));
      return [...DUMMY_PORTFOLIOS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...DUMMY_PORTFOLIOS];
  } catch (err) {
    return [...memoryItems];
  }
}

function writeDummyItems(items) {
  memoryItems = [...items];
  try {
    localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(items));
  } catch (err) {
    // Abaikan jika storage dibatasi browser
  }
}

function resolveImageUrl(url) {
  const trimmed = typeof url === "string" ? url.trim() : "";
  return trimmed.length > 0 ? trimmed : FALLBACK_IMAGE_URL;
}

function applyImageWithFallback(imgEl, url, altText) {
  imgEl.alt = altText || "Gambar sampul karya";
  imgEl.onerror = function handleImageError() {
    this.onerror = null;
    this.src = FALLBACK_IMAGE_URL;
  };
  imgEl.src = resolveImageUrl(url);
}

// ============================================================================
// FUNGSI ASYNC DATA & AUTENTIKASI (Siap dihubungkan ke Supabase)
// ============================================================================

async function fetchPortfolios() {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from("portfolios")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return data || [];
  }

  return readDummyItems();
}

async function createPortfolio(payload) {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client
      .from("portfolios")
      .insert([payload])
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const newItem = {
    id: "dummy-" + Date.now(),
    title: payload.title,
    category: payload.category,
    summary: payload.summary,
    content: payload.content,
    image_url: payload.image_url || "",
    created_at: new Date().toISOString()
  };

  const currentItems = readDummyItems();
  const updatedItems = [newItem, ...currentItems];
  writeDummyItems(updatedItems);
  return newItem;
}

async function deletePortfolio(id) {
  const client = getSupabaseClient();
  if (client) {
    const { error } = await client.from("portfolios").delete().eq("id", id);
    if (error) throw error;
    return true;
  }

  const currentItems = readDummyItems();
  const updatedItems = currentItems.filter((item) => item.id !== id);
  writeDummyItems(updatedItems);
  return true;
}

async function checkAdminSession() {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    return data.session;
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return memorySession;
  }
}

async function loginAdmin(email, password) {
  const client = getSupabaseClient();
  if (client) {
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error) throw error;
    return data.session;
  }

  if (email.trim() === DUMMY_ADMIN_EMAIL && password === DUMMY_ADMIN_PASSWORD) {
    const session = { user: { email: email.trim() } };
    memorySession = session;
    try {
      localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(session));
    } catch (err) {
      // Abaikan jika storage dibatasi
    }
    return session;
  }

  throw new Error("Email atau password salah. (Mode dummy: admin@perakitpiksel.dev / admin123)");
}

async function logoutAdmin() {
  const client = getSupabaseClient();
  if (client) {
    const { error } = await client.auth.signOut();
    if (error) throw error;
    return;
  }

  memorySession = null;
  try {
    localStorage.removeItem(STORAGE_KEY_SESSION);
  } catch (err) {
    // Abaikan jika storage dibatasi
  }
}

// ============================================================================
// LOGIKA HALAMAN PUBLIK (index.html)
// ============================================================================

function openDetailModal(item) {
  const modal = document.getElementById("detail-modal");
  const modalImage = document.getElementById("modal-image");
  const modalCategory = document.getElementById("modal-category");
  const modalTitle = document.getElementById("modal-title");
  const modalContent = document.getElementById("modal-content");

  if (!modal || !modalImage || !modalCategory || !modalTitle || !modalContent) return;

  applyImageWithFallback(modalImage, item.image_url, item.title);
  modalCategory.textContent = item.category || "Eksperimen";
  modalTitle.textContent = item.title || "Tanpa Judul";
  modalContent.textContent = item.content || item.summary || "";

  modal.classList.remove("hidden");
}

function closeDetailModal() {
  const modal = document.getElementById("detail-modal");
  if (modal) {
    modal.classList.add("hidden");
  }
}

function renderPortfolioGrid(items) {
  const gridEl = document.getElementById("portfolio-grid");
  const emptyStateEl = document.getElementById("portfolio-empty-state");
  if (!gridEl) return;

  gridEl.innerHTML = "";

  if (!items || items.length === 0) {
    if (emptyStateEl) emptyStateEl.classList.remove("hidden");
    return;
  }

  if (emptyStateEl) emptyStateEl.classList.add("hidden");

  items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "card portfolio-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `Buka detail ${item.title}`);

    const img = document.createElement("img");
    img.className = "portfolio-card-image";
    applyImageWithFallback(img, item.image_url, item.title);

    const body = document.createElement("div");
    body.className = "portfolio-card-body";

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = item.category || "Eksperimen";

    const title = document.createElement("h3");
    title.textContent = item.title || "Tanpa Judul";

    const summary = document.createElement("p");
    summary.className = "muted";
    summary.textContent = item.summary || "";

    body.appendChild(badge);
    body.appendChild(title);
    body.appendChild(summary);
    card.appendChild(img);
    card.appendChild(body);

    card.addEventListener("click", () => openDetailModal(item));
    card.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openDetailModal(item);
      }
    });

    gridEl.appendChild(card);
  });
}

async function initPublicPage() {
  const gridEl = document.getElementById("portfolio-grid");
  if (!gridEl) return;

  const navToggle = document.getElementById("mobile-nav-toggle");
  const mainNav = document.getElementById("main-nav");

  if (navToggle && mainNav) {
    const closeMobileNav = () => {
      mainNav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    };

    navToggle.addEventListener("click", () => {
      const isOpen = mainNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });

    mainNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileNav);
    });
  }

  const modalCloseBtn = document.getElementById("modal-close-btn");
  const modalBackdrop = document.getElementById("modal-backdrop");

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener("click", closeDetailModal);
  }
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", closeDetailModal);
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeDetailModal();
      if (navToggle && mainNav && mainNav.classList.contains("is-open")) {
        mainNav.classList.remove("is-open");
        navToggle.setAttribute("aria-expanded", "false");
      }
    }
  });

  try {
    const items = await fetchPortfolios();
    renderPortfolioGrid(items);
  } catch (err) {
    console.error("Gagal memuat portofolio:", err);
  }
}

// ============================================================================
// LOGIKA HALAMAN ADMIN MINI CMS (admin.html)
// ============================================================================

function toggleAdminView(session) {
  const loginSection = document.getElementById("login-section");
  const cmsDashboard = document.getElementById("cms-dashboard");
  const dashboardUser = document.getElementById("dashboard-user");

  if (!loginSection || !cmsDashboard) return;

  if (session) {
    loginSection.classList.add("hidden");
    cmsDashboard.classList.remove("hidden");
    if (dashboardUser) {
      const email = session.user && session.user.email ? session.user.email : "Admin";
      dashboardUser.textContent = `Masuk sebagai: ${email}`;
    }
  } else {
    cmsDashboard.classList.add("hidden");
    loginSection.classList.remove("hidden");
    if (dashboardUser) {
      dashboardUser.textContent = "";
    }
  }
}

function renderAdminContentList(items) {
  const listEl = document.getElementById("admin-content-list");
  if (!listEl) return;

  listEl.innerHTML = "";

  if (!items || items.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.className = "muted";
    emptyMsg.textContent = "Belum ada konten yang tersimpan.";
    listEl.appendChild(emptyMsg);
    return;
  }

  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "admin-list-item";

    const info = document.createElement("div");
    info.className = "admin-item-info";

    const badge = document.createElement("span");
    badge.className = "badge";
    badge.textContent = item.category || "Eksperimen";

    const title = document.createElement("h3");
    title.textContent = item.title || "Tanpa Judul";

    const summary = document.createElement("p");
    summary.className = "muted small-text";
    summary.textContent = item.summary || "";

    info.appendChild(badge);
    info.appendChild(title);
    info.appendChild(summary);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "btn-danger";
    deleteBtn.textContent = "Hapus";
    deleteBtn.addEventListener("click", async () => {
      try {
        await deletePortfolio(item.id);
        await refreshAdminList();
      } catch (err) {
        console.error("Gagal menghapus konten:", err);
      }
    });

    row.appendChild(info);
    row.appendChild(deleteBtn);
    listEl.appendChild(row);
  });
}

async function refreshAdminList() {
  try {
    const items = await fetchPortfolios();
    renderAdminContentList(items);
  } catch (err) {
    console.error("Gagal memuat daftar konten admin:", err);
  }
}

async function initAdminPage() {
  const loginForm = document.getElementById("login-form");
  const cmsDashboard = document.getElementById("cms-dashboard");
  if (!loginForm && !cmsDashboard) return;

  const loginError = document.getElementById("login-error");
  const loginDemoNote = document.getElementById("login-demo-note");
  const logoutBtn = document.getElementById("logout-btn");
  const addContentForm = document.getElementById("add-content-form");
  const formFeedback = document.getElementById("form-feedback");

  if (loginDemoNote && isSupabaseConfigured()) {
    loginDemoNote.classList.add("hidden");
  }

  // 1. Auth Guard saat admin.html dibuka
  try {
    const session = await checkAdminSession();
    toggleAdminView(session);
    if (session) {
      await refreshAdminList();
    }
  } catch (err) {
    toggleAdminView(null);
  }

  // 2. Event listener form login
  if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const emailInput = document.getElementById("login-email");
      const passwordInput = document.getElementById("login-password");
      if (!emailInput || !passwordInput) return;

      if (loginError) {
        loginError.textContent = "";
        loginError.classList.add("hidden");
      }

      try {
        const session = await loginAdmin(emailInput.value, passwordInput.value);
        loginForm.reset();
        toggleAdminView(session);
        await refreshAdminList();
      } catch (err) {
        if (loginError) {
          loginError.textContent = err.message || "Gagal login.";
          loginError.classList.remove("hidden");
        }
      }
    });
  }

  // 3. Event listener tombol logout
  if (logoutBtn) {
    logoutBtn.addEventListener("click", async () => {
      try {
        await logoutAdmin();
        toggleAdminView(null);
      } catch (err) {
        console.error("Gagal logout:", err);
      }
    });
  }

  // 4. Event listener form tambah konten
  if (addContentForm) {
    addContentForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const titleInput = document.getElementById("content-title");
      const categoryInput = document.getElementById("content-category");
      const imageUrlInput = document.getElementById("content-image-url");
      const summaryInput = document.getElementById("content-summary");
      const bodyInput = document.getElementById("content-body");

      if (!titleInput || !categoryInput || !imageUrlInput || !summaryInput || !bodyInput) return;

      try {
        await createPortfolio({
          title: titleInput.value.trim(),
          category: categoryInput.value.trim(),
          image_url: imageUrlInput.value.trim(),
          summary: summaryInput.value.trim(),
          content: bodyInput.value.trim()
        });

        addContentForm.reset();
        if (formFeedback) {
          formFeedback.className = "feedback-text";
          formFeedback.textContent = "Konten berhasil disimpan.";
          formFeedback.classList.remove("hidden");
        }
        await refreshAdminList();
      } catch (err) {
        console.error("Gagal menyimpan konten:", err);
        if (formFeedback) {
          formFeedback.className = "error-text";
          formFeedback.textContent = err.message || "Gagal menyimpan konten.";
          formFeedback.classList.remove("hidden");
        }
      }
    });
  }
}

// ============================================================================
// INISIALISASI APLIKASI
// ============================================================================
document.addEventListener("DOMContentLoaded", () => {
  initPublicPage();
  initAdminPage();
});
