const loadingScreen = document.getElementById('loading-screen');
const barFill = document.getElementById('loader-bar-fill');
const percentText = document.getElementById('loader-percent');
const pupilLeft = document.getElementById('pupil-left');
const pupilRight = document.getElementById('pupil-right');
const lidLeft = document.getElementById('lid-left');
const lidRight = document.getElementById('lid-right');

// Durasi total loading screen (dalam milidetik)
const LOADING_DURATION = 3400;

// 1. Interaksi Mata Mengikuti Kursor / Sentuhan
function updateEyeTracking(clientX, clientY) {
  const centerX = window.innerWidth / 2;
  const centerY = window.innerHeight / 2;
  const dx = (clientX - centerX) / (window.innerWidth / 2);
  const dy = (clientY - centerY) / (window.innerHeight / 2);

  const moveX = Math.max(-5, Math.min(7, dx * 6 + 1));
  const moveY = Math.max(-4, Math.min(7, dy * 6 + 1.5));

  pupilLeft.style.transform = `translate(${moveX}px, ${moveY}px)`;
  pupilRight.style.transform = `translate(${moveX}px, ${moveY}px)`;
}

window.addEventListener('mousemove', (e) => updateEyeTracking(e.clientX, e.clientY));
window.addEventListener('touchmove', (e) => {
  if (e.touches[0]) {
    updateEyeTracking(e.touches[0].clientX, e.touches[0].clientY);
  }
}, { passive: true });

// 2. Animasi Kedipan Mata Alami
function triggerBlink() {
  lidLeft.classList.remove('blinking');
  lidRight.classList.remove('blinking');
  void lidLeft.offsetWidth;
  lidLeft.classList.add('blinking');
  lidRight.classList.add('blinking');
}

setTimeout(() => {
  triggerBlink();
  setInterval(() => {
    if (!loadingScreen.classList.contains('fade-out')) {
      triggerBlink();
    }
  }, 2600);
}, 1300);

// 3. Jalankan Progres Loading & Hilangkan Layar Setelah Selesai
const startTime = performance.now();

function animateProgress(now) {
  const elapsed = now - startTime;
  const rawProgress = Math.min(elapsed / LOADING_DURATION, 1);
  const easedProgress = 1 - Math.pow(1 - rawProgress, 2.2);
  const percent = Math.round(easedProgress * 100);

  barFill.style.width = `${percent}%`;
  percentText.textContent = `${percent}%`;

  if (rawProgress < 1) {
    requestAnimationFrame(animateProgress);
  } else {
    setTimeout(() => {
      loadingScreen.classList.add('fade-out');
    }, 300);
  }
}

requestAnimationFrame(animateProgress);
