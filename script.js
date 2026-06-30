// ====== SUPABASE CONFIG ======
  // Paste your Project URL and Publishable key below
  const SUPABASE_URL = "https://zeleabxbhivnbxmeatyf.supabase.co";
  const SUPABASE_KEY = "sb_publishable_6CfxoshW1C81ySkxx6AlYw_26vS5IqG";
  const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

  const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2MB limit

  const CATEGORIES = [
    { id: "food", label: "Food", emoji: "🍱", bg: "#EAF3DE", text: "#27500A" },
    { id: "fashion", label: "Fashion", emoji: "👗", bg: "#FBEAF0", text: "#72243E" },
    { id: "tech", label: "Tech", emoji: "💻", bg: "#E6F1FB", text: "#0C447C" },
    { id: "art", label: "Art", emoji: "🎨", bg: "#FAEEDA", text: "#633806" },
  ];

  let listings = [];
  let activeFilter = "all";
  let selectedFile = null;

  // ====== OWNER TRACKING (lets this device delete its own listings, no login needed) ======
  function getMyListingIds() {
    try {
      return JSON.parse(localStorage.getItem("myListingIds") || "[]");
    } catch {
      return [];
    }
  }

  function rememberMyListing(id) {
    const ids = getMyListingIds();
    ids.push(id);
    localStorage.setItem("myListingIds", JSON.stringify(ids));
  }

  function forgetMyListing(id) {
    const ids = getMyListingIds().filter(x => x !== id);
    localStorage.setItem("myListingIds", JSON.stringify(ids));
  }

  function categoryMeta(id) {
    return CATEGORIES.find(c => c.id === id) || CATEGORIES[0];
  }

  function showToast(msg) {
    const t = document.getElementById("toast");
    t.textContent = msg;
    t.classList.remove("hidden");
    setTimeout(() => t.classList.add("hidden"), 2500);
  }

  function switchTab(tab) {
    document.getElementById("browseTab").classList.toggle("hidden", tab !== "browse");
    document.getElementById("sellTab").classList.toggle("hidden", tab !== "sell");
    document.getElementById("tabBrowseBtn").classList.toggle("active", tab === "browse");
    document.getElementById("tabSellBtn").classList.toggle("active", tab === "sell");
  }

  function renderFilterBar() {
    const bar = document.getElementById("filterBar");
    let html = `<button class="filter-btn ${activeFilter==='all'?'active':''}" onclick="setFilter('all')">All</button>`;
    CATEGORIES.forEach(c => {
      html += `<button class="filter-btn ${activeFilter===c.id?'active':''}" onclick="setFilter('${c.id}')">${c.label}</button>`;
    });
    bar.innerHTML = html;
  }

  function setFilter(id) {
    activeFilter = id;
    renderFilterBar();
    renderListings();
  }

  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str || "";
    return div.innerHTML;
  }

  // ====== TIMESTAMP FORMATTING ======
  function timeAgo(isoString) {
    if (!isoString) return "";
    const then = new Date(isoString).getTime();
    const now = Date.now();
    const diffSec = Math.max(0, Math.floor((now - then) / 1000));

    if (diffSec < 60) return "just now";
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) return `${diffMin} min${diffMin === 1 ? "" : "s"} ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? "" : "s"} ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay} day${diffDay === 1 ? "" : "s"} ago`;
    const diffWeek = Math.floor(diffDay / 7);
    return `${diffWeek} week${diffWeek === 1 ? "" : "s"} ago`;
  }

  function renderListings() {
    const query = document.getElementById("searchInput").value.trim().toLowerCase();
    const myIds = getMyListingIds();
    const filtered = listings.filter(l => {
      const matchesCat = activeFilter === "all" || l.category === activeFilter;
      const matchesQ = !query || l.item_name.toLowerCase().includes(query) || l.seller_name.toLowerCase().includes(query);
      return matchesCat && matchesQ;
    });

    const grid = document.getElementById("listingsGrid");

    if (filtered.length === 0) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:48px 20px;color:var(--text-tertiary);font-size:13px;">No products found yet. Be the first to sell something!</div>`;
      return;
    }

    grid.innerHTML = filtered.map(l => {
      const cat = categoryMeta(l.category);
      const img = l.photo_url ? `<img src="${l.photo_url}" />` : cat.emoji;
      const mine = myIds.includes(l.id);
      return `
        <div class="product-card" onclick="openModal(${listings.indexOf(l)})">
          <div class="product-img">${img}</div>
          <div class="product-body">
            <div class="product-name">${escapeHtml(l.item_name)}</div>
            <div class="product-seller">👤 ${escapeHtml(l.seller_name)} ${mine ? '· <span style="color:var(--purple);font-weight:600;">your listing</span>' : ''}</div>
            <div class="product-footer">
              <span class="product-price">GHS ${Number(l.price).toFixed(2)}</span>
              <span class="badge" style="background:${cat.bg};color:${cat.text}">${cat.label}</span>
            </div>
            <div style="font-size:11px;color:var(--text-tertiary);margin-top:6px;">${timeAgo(l.created_at)}</div>
          </div>
        </div>
      `;
    }).join("");
  }

  function openModal(index) {
    const l = listings[index];
    const cat = categoryMeta(l.category);
    const mine = getMyListingIds().includes(l.id);

    document.getElementById("modalTitle").textContent = l.item_name;
    document.getElementById("modalImg").innerHTML = l.photo_url ? `<img src="${l.photo_url}" />` : cat.emoji;
    document.getElementById("modalPrice").textContent = `GHS ${Number(l.price).toFixed(2)}`;
    document.getElementById("modalSeller").textContent = `👤 ${l.seller_name} · ${timeAgo(l.created_at)}`;
    document.getElementById("modalDesc").textContent = l.description || "No description provided.";
    document.getElementById("modalCallBtn").href = `tel:${l.phone_number}`;

    const reportBtn = document.getElementById("modalReportBtn");
    const deleteBtn = document.getElementById("modalDeleteBtn");

    reportBtn.classList.toggle("hidden", mine);
    deleteBtn.classList.toggle("hidden", !mine);

    reportBtn.onclick = () => reportListing(l.id);
    deleteBtn.onclick = () => deleteListing(l.id);

    document.getElementById("modalOverlay").classList.remove("hidden");
  }

  function closeModal() {
    document.getElementById("modalOverlay").classList.add("hidden");
  }

  async function reportListing(listingId) {
    try {
      const { error } = await sb.from("reports").insert([{ listing_id: listingId, reason: "Reported by user" }]);
      if (error) throw error;
      showToast("Thanks, this listing has been reported.");
      closeModal();
    } catch (err) {
      console.error(err);
      showToast("Couldn't submit report: " + err.message);
    }
  }

  async function deleteListing(listingId) {
    if (!confirm("Delete this listing? This can't be undone.")) return;
    try {
      const { error } = await sb.from("listings").delete().eq("id", listingId);
      if (error) throw error;
      forgetMyListing(listingId);
      showToast("Listing deleted.");
      closeModal();
      await loadListings();
    } catch (err) {
      console.error(err);
      showToast("Couldn't delete listing: " + err.message);
    }
  }

  function handlePhotoSelect(event) {
    const file = event.target.files[0];
    if (!file) return;

    if (file.size > MAX_PHOTO_BYTES) {
      showToast("Photo is too large — please use one under 2MB.");
      event.target.value = "";
      selectedFile = null;
      return;
    }

    selectedFile = file;
    const reader = new FileReader();
    reader.onload = e => {
      document.getElementById("uploadZoneText").innerHTML = `<img src="${e.target.result}" />`;
    };
    reader.readAsDataURL(file);
  }

  async function addListing() {
    const name = document.getElementById("formName").value.trim();
    const price = document.getElementById("formPrice").value.trim();
    const category = document.getElementById("formCategory").value;
    const seller = document.getElementById("formSeller").value.trim();
    const phone = document.getElementById("formPhone").value.trim();
    const desc = document.getElementById("formDesc").value.trim();

    if (!name || !price || !seller || !phone) {
      showToast("Please fill in name, price, your name, and phone number");
      return;
    }

    const submitBtn = document.querySelector("#sellTab .btn-primary");
    submitBtn.disabled = true;
    submitBtn.textContent = "Listing...";

    let photoUrl = null;

    try {
      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
        const { error: uploadError } = await sb.storage
          .from("listing-photos")
          .upload(fileName, selectedFile);
        if (uploadError) throw uploadError;

        const { data: urlData } = sb.storage
          .from("listing-photos")
          .getPublicUrl(fileName);
        photoUrl = urlData.publicUrl;
      }

      const { data: insertedRows, error: insertError } = await sb
        .from("listings")
        .insert([{
          item_name: name,
          price: parseFloat(price),
          category: category,
          seller_name: seller,
          phone_number: phone,
          photo_url: photoUrl,
          description: desc,
        }])
        .select();
      if (insertError) throw insertError;

      if (insertedRows && insertedRows[0]) {
        rememberMyListing(insertedRows[0].id);
      }

      showToast("Item listed successfully!");
      clearForm();
      await loadListings();
      switchTab("browse");

    } catch (err) {
      console.error(err);
      showToast("Something went wrong: " + err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = "List item";
    }
  }

  function clearForm() {
    document.getElementById("formName").value = "";
    document.getElementById("formPrice").value = "";
    document.getElementById("formSeller").value = "";
    document.getElementById("formPhone").value = "";
    document.getElementById("formDesc").value = "";
    document.getElementById("uploadZoneText").innerHTML = "📷 Tap to upload a photo";
    selectedFile = null;
  }

  async function loadListings() {
    const { data, error } = await sb
      .from("listings")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      console.error(error);
      showToast("Couldn't load listings: " + error.message);
      return;
    }
    listings = data || [];
    renderListings();
  }

  renderFilterBar();
  loadListings();
