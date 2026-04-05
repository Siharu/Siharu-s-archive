// ══════════════════════════════════════════════════════════════
// GALLERY SYNC — Dynamic gallery loading from Supabase
// ══════════════════════════════════════════════════════════════

/**
 * Load gallery images from Supabase gallery table
 */
async function loadGalleryDynamic() {
  try {
    if (!window.supabase) {
      console.warn('[GallerySync] Supabase not loaded yet');
      return;
    }

    const url = window.SUPABASE_URL || window.SB_URL;
    const key = window.SUPABASE_ANON || window.SB_KEY;
    if (!url || !key) {
      console.warn('[GallerySync] Supabase config not available');
      return;
    }

    const sb = window.supabase.createClient(url, key);
    const { data, error } = await sb.from('gallery').select('*').order('created_at', { ascending: true });

    if (error) {
      console.warn('[GallerySync] Error loading gallery:', error.message);
      return;
    }

    if (!data || data.length === 0) {
      console.log('[GallerySync] No gallery items in database');
      renderStaticGallery();
      return;
    }

    renderDynamicGallery(data);
  } catch (e) {
    console.error('[GallerySync] Error:', e.message);
    renderStaticGallery();
  }
}

/**
 * Render gallery from Supabase data
 */
function renderDynamicGallery(galleryItems) {
  const grid = document.querySelector('.masonry-grid');
  if (!grid) return;

  grid.innerHTML = galleryItems.map(item => `
    <div class="art-card" data-id="${item.id}">
      <img src="${item.path}" alt="${item.title}" loading="lazy" onerror="this.style.display='none'"/>
      <span>${item.title}</span>
    </div>
  `).join('');

  // Reattach fullscreen viewer listeners
  setupGalleryViewers();
}

/**
 * Fallback to static gallery if Supabase fails
 */
function renderStaticGallery() {
  console.log('[GallerySync] Using fallback static gallery');
  // Gallery is already static in HTML, no action needed
}

/**
 * Setup fullscreen viewer for gallery cards
 */
function setupGalleryViewers() {
  document.querySelectorAll('.art-card').forEach(card => {
    card.style.cursor = 'pointer';
    card.addEventListener('click', () => {
      const img = card.querySelector('img');
      if (img && img.src) {
        const viewer = document.getElementById('fullscreen-viewer');
        if (viewer) {
          const viewerImg = viewer.querySelector('img');
          if (viewerImg) {
            viewerImg.src = img.src;
            viewerImg.alt = img.alt;
            viewer.style.display = 'flex';
          }
        }
      }
    });
  });

  // Close fullscreen viewer
  const closeBtn = document.querySelector('.close-viewer');
  const viewer = document.getElementById('fullscreen-viewer');
  if (closeBtn && viewer) {
    closeBtn.addEventListener('click', () => {
      viewer.style.display = 'none';
    });
    viewer.addEventListener('click', (e) => {
      if (e.target === viewer) viewer.style.display = 'none';
    });
  }
}

// Load gallery on page load
document.addEventListener('DOMContentLoaded', () => {
  loadGalleryDynamic();
});

// Also load when Supabase config is ready
if (typeof window !== 'undefined') {
  window.addEventListener('supabase-config-ready', loadGalleryDynamic);
}
