/* -------------------------------------------------------------
   HOME / DASHBOARD SPECIFIC INTERACTIVE SCRIPTS (Tharun R Portfolio)
   Maintains role carousels, stat counters, and dynamic live activity updates
   ------------------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Role Carousel Typing/Rotation Animation
  const roleItems = document.querySelectorAll('.role-item');
  const carousel = document.querySelector('.role-carousel');
  let currentRoleIdx = 1; // Start at 1 since index 0 is active in HTML
  
  if (roleItems.length > 0 && carousel) {
    const rotateRoles = () => {
      // Toggle active states
      roleItems.forEach((item, idx) => {
        if (idx === currentRoleIdx) {
          item.classList.add('active');
        } else {
          item.classList.remove('active');
        }
      });
      
      // Rotate index
      currentRoleIdx = (currentRoleIdx + 1) % roleItems.length;
    };
    
    // Rotate every 3 seconds
    setInterval(rotateRoles, 3000);
  }

  // 2. Stat Counter Animation
  const statNumbers = document.querySelectorAll('.stat-num');
  
  const animateStats = () => {
    statNumbers.forEach(stat => {
      const target = parseInt(stat.getAttribute('data-target'), 10);
      const duration = 2000; // 2 seconds animation
      const startTime = performance.now();
      
      const updateCount = (currentTime) => {
        const elapsedTime = currentTime - startTime;
        const progress = Math.min(elapsedTime / duration, 1);
        
        // Easing function (easeOutQuad)
        const easeProgress = progress * (2 - progress);
        const currentValue = Math.floor(easeProgress * target);
        
        stat.innerText = currentValue;
        
        if (progress < 1) {
          requestAnimationFrame(updateCount);
        } else {
          stat.innerText = target;
        }
      };
      
      requestAnimationFrame(updateCount);
    });
  };

  // Trigger counters when stats enter view
  const statsSection = document.querySelector('.hero-stats');
  if (statsSection) {
    const statsObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          animateStats();
          statsObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });
    
    statsObserver.observe(statsSection);
  }
});
