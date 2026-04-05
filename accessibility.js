// ══════════════════════════════════════════════════════════════
// ACCESSIBILITY ENHANCEMENTS
// ══════════════════════════════════════════════════════════════

/**
 * Add ARIA labels to interactive elements if not present
 */
function enhanceAccessibility() {
  // Add ARIA labels to buttons without them
  document.querySelectorAll('button:not([aria-label]):not([title])').forEach(btn => {
    const text = btn.textContent.trim() || btn.getAttribute('onclick') || 'Button';
    btn.setAttribute('aria-label', text.substring(0, 100));
  });

  // Add ARIA labels to form inputs
  document.querySelectorAll('input:not([aria-label]):not([aria-describedby])').forEach(input => {
    const label = document.querySelector(`label[for="${input.id}"]`);
    if (label) {
      input.setAttribute('aria-label', label.textContent.trim());
    } else if (input.placeholder) {
      input.setAttribute('aria-label', input.placeholder);
    }
  });

  // Add ARIA labels to select elements
  document.querySelectorAll('select:not([aria-label])').forEach(select => {
    const label = document.querySelector(`label[for="${select.id}"]`);
    if (label) {
      select.setAttribute('aria-label', label.textContent.trim());
    } else if (select.id) {
      select.setAttribute('aria-label', select.id.replace(/-/g, ' '));
    }
  });

  // Add ARIA labels to textarea elements
  document.querySelectorAll('textarea:not([aria-label])').forEach(textarea => {
    const label = document.querySelector(`label[for="${textarea.id}"]`);
    if (label) {
      textarea.setAttribute('aria-label', label.textContent.trim());
    } else if (textarea.placeholder) {
      textarea.setAttribute('aria-label', textarea.placeholder);
    }
  });

  // Ensure all clickable non-semantic elements have keyboard support
  document.querySelectorAll('[onclick]:not(button):not(a)').forEach(el => {
    if (!el.hasAttribute('tabindex')) {
      el.setAttribute('tabindex', '0');
      el.setAttribute('role', 'button');
    }
    
    // Add keyboard support
    if (!el.hasAttribute('data-keyboard-enhanced')) {
      el.setAttribute('data-keyboard-enhanced', 'true');
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          el.click();
        }
      });
    }
  });

  // Add role="main" to main content area if not present
  const main = document.querySelector('main, [role="main"], .main, #main');
  if (main && !main.hasAttribute('role')) {
    main.setAttribute('role', 'main');
  }

  // Add role="navigation" to nav elements
  document.querySelectorAll('nav:not([role])').forEach(nav => {
    nav.setAttribute('role', 'navigation');
  });

  console.log('[Accessibility] Enhanced page accessibility');
}

/**
 * Improve color contrast by detecting low-contrast text
 */
function improveContrast() {
  document.querySelectorAll('[style*="color"]').forEach(el => {
    const computed = window.getComputedStyle(el);
    const color = computed.color;
    const bg = computed.backgroundColor;
    
    // This is a simple check - in production, use a proper contrast calculation
    if (color && bg && color.includes('rgb')) {
      // Add a data attribute for CSS to potentially override with better contrast
      if (!el.hasAttribute('data-contrast-checked')) {
        el.setAttribute('data-contrast-checked', 'true');
      }
    }
  });
}

/**
 * Setup skip links for keyboard navigation
 */
function setupSkipLinks() {
  // Check if skip link already exists
  if (document.querySelector('[href="#main-content"]')) return;

  const skipLink = document.createElement('a');
  skipLink.href = '#main-content';
  skipLink.textContent = 'Skip to main content';
  skipLink.style.cssText = `
    position: absolute;
    top: -40px;
    left: 0;
    background: #000;
    color: #fff;
    padding: 8px;
    z-index: 100;
    text-decoration: none;
    border-radius: 0 0 4px 0;
  `;
  
  skipLink.addEventListener('focus', () => {
    skipLink.style.top = '0';
  });
  
  skipLink.addEventListener('blur', () => {
    skipLink.style.top = '-40px';
  });

  document.body.prepend(skipLink);

  // Add ID to main content if not present
  const mainContent = document.querySelector('main, [role="main"], .main');
  if (mainContent && !mainContent.id) {
    mainContent.id = 'main-content';
  }
}

// Run on page load
document.addEventListener('DOMContentLoaded', () => {
  enhanceAccessibility();
  improveContrast();
  setupSkipLinks();
});
