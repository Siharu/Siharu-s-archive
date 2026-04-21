// ══════════════════════════════════════════════════════════════
// PERFORMANCE OPTIMIZATIONS
// ══════════════════════════════════════════════════════════════

/**
 * Debounce function to limit how often a function is called
 */
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

/**
 * Throttle function to ensure function is called at most once per time period
 */
function throttle(func, limit) {
  let inThrottle;
  return function(...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
}

/**
 * Optimize scroll events with throttling
 */
function optimizeScrollEvents() {
  // Throttle window resize events
  window.addEventListener('resize', throttle(() => {
    window.dispatchEvent(new CustomEvent('throttled-resize'));
  }, 250));

  // Throttle scroll events
  window.addEventListener('scroll', throttle(() => {
    window.dispatchEvent(new CustomEvent('throttled-scroll'));
  }, 150));
}

/**
 * Lazy load images that are not in viewport
 */
function setupLazyLoading() {
  if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
          }
          observer.unobserve(img);
        }
      });
    }, {
      rootMargin: '50px'
    });

    // Observe all lazy-load images
    document.querySelectorAll('img[data-src], img[loading="lazy"]').forEach(img => {
      imageObserver.observe(img);
    });
  }
}

/**
 * Reduce animation frequency when user prefers reduced motion
 */
function respectedReducedMotion() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.documentElement.style.setProperty('--animation-duration', '0.01ms');
    document.querySelectorAll('[style*="animation"]').forEach(el => {
      el.style.animationDuration = '0.01ms';
    });
    console.log('[Performance] Respecting prefers-reduced-motion');
  }
}

/**
 * Defer non-critical script execution
 */
function deferNonCriticalScripts() {
  // Scripts with async loading will not block DOM parsing
  // This is already handled by adding async/defer attributes in HTML
}

/**
 * Implement request idle callback for non-urgent tasks
 */
function scheduleIdleTask(callback) {
  if ('requestIdleCallback' in window) {
    requestIdleCallback(callback, { timeout: 2000 });
  } else {
    setTimeout(callback, 1);
  }
}

/**
 * Reduce reflows by batching DOM changes
 */
function batchDOMMutations(mutations) {
  requestAnimationFrame(() => {
    mutations.forEach(mutation => mutation());
  });
}

/**
 * Optimize ticker/animation loops - reduce update frequency for off-screen content
 */
function optimizeAnimationLoops() {
  // Mark animations as lower priority if they're not visible
  const animatedElements = document.querySelectorAll('[style*="animation"]');
  
  if ('IntersectionObserver' in window) {
    const animationObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.animationPlayState = 'running';
        } else {
          entry.target.style.animationPlayState = 'paused';
        }
      });
    });

    animatedElements.forEach(el => animationObserver.observe(el));
  }
}

/**
 * Cache DOM queries to avoid repeated lookups
 */
const domCache = {};
function queryCached(selector) {
  if (!domCache[selector]) {
    domCache[selector] = document.querySelector(selector);
  }
  return domCache[selector];
}

function querySelectorAllCached(selector) {
  if (!domCache[selector]) {
    domCache[selector] = Array.from(document.querySelectorAll(selector));
  }
  return domCache[selector];
}

/**
 * Clear DOM cache when it might be outdated
 */
function clearDOMCache() {
  Object.keys(domCache).forEach(key => delete domCache[key]);
}

// Initialize performance optimizations on page load
document.addEventListener('DOMContentLoaded', () => {
  optimizeScrollEvents();
  setupLazyLoading();
  respectedReducedMotion();
  optimizeAnimationLoops();
  
  // Watch for dynamic content changes — debounced, element-only (avoids firing on ticker text updates)
  const debouncedRefresh = debounce(() => {
    setupLazyLoading();
    clearDOMCache();
  }, 1000);

  const observer = new MutationObserver((mutations) => {
    const hasNewElements = mutations.some(m =>
      Array.from(m.addedNodes).some(n => n.nodeType === 1)
    );
    if (hasNewElements) debouncedRefresh();
  });

  observer.observe(document.body, {
    childList: true,
    subtree: false,
    attributes: false,
    characterData: false
  });

  console.log('[Performance] Optimizations initialized');
});

// Make utilities available globally
window.debounce = debounce;
window.throttle = throttle;
window.scheduleIdleTask = scheduleIdleTask;
window.batchDOMMutations = batchDOMMutations;
window.queryCached = queryCached;
window.querySelectorAllCached = querySelectorAllCached;
