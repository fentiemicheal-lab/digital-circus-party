// =============================================================================
// 1. AUDIO ENGINE (Cheerful Web Audio Synthesizer - zero external audio files!)
// =============================================================================
const Sound = (() => {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur = 0.14, type = 'triangle', vol = 0.14, delay = 0, slideTo = null) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    isEnabled: () => enabled,
    toggle: () => {
      enabled = !enabled;
      if (enabled) { ensure(); tone(523.25, 0.09, 'sine', 0.1); tone(659.25, 0.11, 'sine', 0.1, 0.07); }
      return enabled;
    },
    click: () => tone(480, 0.06, 'triangle', 0.08, 0, 560),
    pop: (pitch = 1) => {
      tone(320 * pitch, 0.07, 'sine', 0.14, 0, 740 * pitch);
      tone(580 * pitch, 0.06, 'triangle', 0.07, 0.02, 920 * pitch);
    },
    goldPop: () => {
      tone(659.25, 0.1, 'triangle', 0.14, 0);
      tone(880, 0.12, 'triangle', 0.14, 0.06);
      tone(1174.66, 0.2, 'sine', 0.14, 0.12);
    },
    boing: () => {
      tone(220, 0.16, 'sine', 0.12, 0, 145);
      tone(185, 0.18, 'triangle', 0.08, 0.06, 260);
    },
    honk: () => {
      // Friendly silly squeak (never harsh!)
      tone(390, 0.11, 'triangle', 0.11, 0, 310);
      tone(310, 0.15, 'sine', 0.09, 0.09, 240);
    },
    tick: () => tone(860, 0.035, 'triangle', 0.06, 0, 620),
    toss: () => tone(260, 0.15, 'sine', 0.1, 0, 520),
    ringScore: (streak = 1) => {
      const base = 523.25 * Math.pow(1.06, Math.min(streak - 1, 6));
      tone(base, 0.12, 'triangle', 0.15, 0);
      tone(base * 1.25, 0.14, 'triangle', 0.15, 0.07);
      tone(base * 1.5, 0.22, 'sine', 0.14, 0.14);
    },
    bell: (idx) => {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      const types = ['triangle', 'sine', 'triangle', 'sine'];
      const f = notes[idx % 4];
      tone(f, 0.28, types[idx % 4], 0.16, 0);
      tone(f * 2, 0.12, 'sine', 0.04, 0);
    },
    fanfare: () => {
      [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5].forEach((n, i) => {
        const d = [0, 0.1, 0.2, 0.3, 0.45, 0.56][i];
        const l = i === 5 ? 0.38 : 0.12;
        tone(n, l, 'triangle', 0.14, d);
      });
    },
    wheelTick: () => tone(740, 0.03, 'square', 0.035, 0, 500)
  };
})();

// =============================================================================
// 2. CONFETTI CELEBRATION OVERLAY
// =============================================================================
const Confetti = (() => {
  const canvas = document.getElementById('confetti-canvas');
  const ctx = canvas.getContext('2d');
  let particles = [];
  let rafId = null;
  const COLORS = ['#E03A52', '#FFD34D', '#2EC4AC', '#3DA8E8', '#F28FB8', '#9B82F3', '#FF914D'];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  function burst(count = 65, originY = 0.32, spread = 0.9) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.random() * Math.PI * spread) + (Math.PI * (0.5 - spread / 2)) - Math.PI / 2;
      const speed = 5 + Math.random() * 9;
      particles.push({
        x: window.innerWidth * (0.2 + Math.random() * 0.6),
        y: window.innerHeight * originY,
        vx: Math.cos(angle) * speed * (Math.random() < 0.5 ? -1 : 1) + (Math.random() - 0.5) * 6,
        vy: -Math.abs(Math.sin(angle) * speed) - 2 - Math.random() * 4,
        w: 6 + Math.random() * 7,
        h: 4 + Math.random() * 5,
        color: COLORS[Math.floor(Math.random() * COLORS.length)],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.25,
        life: 1,
        shape: Math.random() < 0.25 ? 'circle' : 'rect'
      });
    }
    if (!rafId) loop();
  }

  function loop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles = particles.filter(p => p.life > 0.02 && p.y < canvas.height + 40);
    for (const p of particles) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.24;
      p.vx *= 0.985;
      p.rot += p.vrot;
      p.life -= 0.008;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life));
      ctx.fillStyle = p.color;
      if (p.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(0, 0, p.w * 0.45, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      }
      ctx.restore();
    }
    if (particles.length > 0) {
      rafId = requestAnimationFrame(loop);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      rafId = null;
    }
  }

  return { burst };
})();

// =============================================================================
// 3. CUSTOM WHOLESOME TADC-INSPIRED CHARACTER SVGS (100% Friendly Sticker Art)
// =============================================================================
const CHARACTERS = [
  {
    id: 'pomni',
    name: 'Pomni',
    tagline: 'Cheerful Jester',
    color: '#E03A52',
    accent: '#2D7DD2',
    bg: '#FFE8EC',
    svg: `
      <svg viewBox="0 0 100 100" class="w-full h-full">
        <circle cx="50" cy="50" r="46" fill="#FFE8EC" stroke="#E03A52" stroke-width="3.5"/>
        <!-- Jester hat left (blue) & right (red) -->
        <path d="M50 32 C34 12, 16 18, 17 42 C24 34, 34 32, 46 38 Z" fill="#2D7DD2" stroke="#1B3B6F" stroke-width="2.5" stroke-linejoin="round"/>
        <path d="M50 32 C66 12, 84 18, 83 42 C76 34, 66 32, 54 38 Z" fill="#E03A52" stroke="#7A1627" stroke-width="2.5" stroke-linejoin="round"/>
        <!-- Golden bells -->
        <circle cx="17" cy="43" r="6" fill="#FFD34D" stroke="#A67400" stroke-width="2"/>
        <circle cx="83" cy="43" r="6" fill="#FFD34D" stroke="#A67400" stroke-width="2"/>
        <!-- Collar ruffle -->
        <path d="M28 78 Q38 72 50 78 Q62 72 72 78 Q68 90 50 90 Q32 90 28 78Z" fill="#FFFFFF" stroke="#2D7DD2" stroke-width="2.2"/>
        <circle cx="39" cy="84" r="3" fill="#E03A52"/>
        <circle cx="50" cy="86" r="3" fill="#FFD34D"/>
        <circle cx="61" cy="84" r="3" fill="#2D7DD2"/>
        <!-- Face -->
        <circle cx="50" cy="55" r="24" fill="#FFF8F0" stroke="#3B2322" stroke-width="2.6"/>
        <!-- Hair bangs -->
        <path d="M27 50 Q33 34 50 33 Q67 34 73 50 Q65 40 50 43 Q35 40 27 50Z" fill="#4B3028"/>
        <!-- Rosy cheeks -->
        <circle cx="35" cy="60" r="4.5" fill="#FF8FA3" opacity="0.7"/>
        <circle cx="65" cy="60" r="4.5" fill="#FF8FA3" opacity="0.7"/>
        <!-- Big joyful eyes -->
        <circle cx="40.5" cy="53.5" r="5.5" fill="#FFFFFF" stroke="#2C2222" stroke-width="2"/>
        <circle cx="59.5" cy="53.5" r="5.5" fill="#FFFFFF" stroke="#2C2222" stroke-width="2"/>
        <circle cx="41" cy="53.5" r="3" fill="#2D7DD2"/>
        <circle cx="59" cy="53.5" r="3" fill="#E03A52"/>
        <circle cx="42.2" cy="52" r="1.2" fill="#FFFFFF"/>
        <circle cx="60.2" cy="52" r="1.2" fill="#FFFFFF"/>
        <!-- Sweet smile -->
        <path d="M42 63 Q50 71 58 63" fill="none" stroke="#3B2322" stroke-width="2.5" stroke-linecap="round"/>
      </svg>`
  },
  {
    id: 'ragatha',
    name: 'Ragatha',
    tagline: 'Cozy Ragdoll',
    color: '#2596D8',
    accent: '#E0603A',
    bg: '#E6F4FD',
    svg: `
      <svg viewBox="0 0 100 100" class="w-full h-full">
        <circle cx="50" cy="50" r="46" fill="#E6F4FD" stroke="#2596D8" stroke-width="3.5"/>
        <!-- Yarn curls behind -->
        <circle cx="28" cy="48" r="12" fill="#D95333" stroke="#7A2411" stroke-width="2"/>
        <circle cx="72" cy="48" r="12" fill="#D95333" stroke="#7A2411" stroke-width="2"/>
        <circle cx="25" cy="64" r="10" fill="#E86442" stroke="#7A2411" stroke-width="2"/>
        <circle cx="75" cy="64" r="10" fill="#E86442" stroke="#7A2411" stroke-width="2"/>
        <!-- Dress collar -->
        <path d="M30 82 Q50 73 70 82 Q66 92 50 92 Q34 92 30 82Z" fill="#2596D8" stroke="#155A8A" stroke-width="2.2"/>
        <!-- Face -->
        <circle cx="50" cy="56" r="23" fill="#FFF0E2" stroke="#5A372B" stroke-width="2.5"/>
        <!-- Hair top -->
        <path d="M27 51 Q30 30 50 30 Q70 30 73 51 Q62 39 50 42 Q38 39 27 51Z" fill="#E05A3A" stroke="#7A2411" stroke-width="2"/>
        <!-- Big cheerful blue bow -->
        <path d="M50 28 C38 14, 24 22, 33 34 Z" fill="#3DA8E8" stroke="#155A8A" stroke-width="2"/>
        <path d="M50 28 C62 14, 76 22, 67 34 Z" fill="#3DA8E8" stroke="#155A8A" stroke-width="2"/>
        <circle cx="50" cy="29" r="5" fill="#2596D8" stroke="#155A8A" stroke-width="2"/>
        <!-- Left eye & cute stitched button right eye -->
        <circle cx="40.5" cy="54" r="4.5" fill="#2D2220"/>
        <circle cx="42" cy="52.5" r="1.6" fill="#FFFFFF"/>
        <circle cx="59.5" cy="54" r="6" fill="#2C5E8A" stroke="#153552" stroke-width="2"/>
        <path d="M57 51.5 L62 56.5 M62 51.5 L57 56.5" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
        <!-- Freckles & blush -->
        <circle cx="34" cy="61" r="4" fill="#FFA3A3" opacity="0.65"/>
        <circle cx="66" cy="61" r="4" fill="#FFA3A3" opacity="0.65"/>
        <path d="M41 64 Q50 72 59 64" fill="none" stroke="#5A372B" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`
  },
  {
    id: 'jax',
    name: 'Jax',
    tagline: 'Playful Bunny',
    color: '#7C65E8',
    accent: '#FFD34D',
    bg: '#F1EDFF',
    svg: `
      <svg viewBox="0 0 100 100" class="w-full h-full">
        <circle cx="50" cy="50" r="46" fill="#F1EDFF" stroke="#7C65E8" stroke-width="3.5"/>
        <!-- Tall friendly bunny ears -->
        <ellipse cx="37" cy="26" rx="8.5" ry="20" transform="rotate(-10 37 26)" fill="#A98FF5" stroke="#48319D" stroke-width="2.5"/>
        <ellipse cx="37" cy="27" rx="4.2" ry="13" transform="rotate(-10 37 27)" fill="#F7C2DA"/>
        <ellipse cx="63" cy="26" rx="8.5" ry="20" transform="rotate(10 63 26)" fill="#A98FF5" stroke="#48319D" stroke-width="2.5"/>
        <ellipse cx="63" cy="27" rx="4.2" ry="13" transform="rotate(10 63 27)" fill="#F7C2DA"/>
        <!-- Pink overalls peek -->
        <path d="M31 80 Q50 74 69 80 L66 91 Q50 94 34 91 Z" fill="#E86CA0" stroke="#8C2F59" stroke-width="2.2"/>
        <circle cx="39" cy="83" r="3" fill="#FFD34D" stroke="#A67400" stroke-width="1.3"/>
        <circle cx="61" cy="83" r="3" fill="#FFD34D" stroke="#A67400" stroke-width="1.3"/>
        <!-- Head -->
        <ellipse cx="50" cy="58" rx="23" ry="20" fill="#A98FF5" stroke="#48319D" stroke-width="2.6"/>
        <!-- Sunny yellow eyes (happy & goofy!) -->
        <ellipse cx="40.5" cy="52" rx="6.2" ry="7.2" fill="#FFF08A" stroke="#48319D" stroke-width="2"/>
        <ellipse cx="59.5" cy="52" rx="6.2" ry="7.2" fill="#FFF08A" stroke="#48319D" stroke-width="2"/>
        <rect x="38.5" y="49.5" width="4" height="5.5" rx="2" fill="#2A1E5C"/>
        <rect x="57.5" y="49.5" width="4" height="5.5" rx="2" fill="#2A1E5C"/>
        <!-- Friendly wide toothy smile -->
        <path d="M35 64 Q50 76 65 64 Q61 61 50 62 Q39 61 35 64Z" fill="#FFF6BF" stroke="#48319D" stroke-width="2" stroke-linejoin="round"/>
        <path d="M44 63 L44 69 M50 62.5 L50 70 M56 63 L56 69" stroke="#C9A800" stroke-width="1.4"/>
      </svg>`
  },
  {
    id: 'gangle',
    name: 'Gangle',
    tagline: 'Ribbon Dancer',
    color: '#D93B58',
    accent: '#FF8599',
    bg: '#FFF0F3',
    svg: `
      <svg viewBox="0 0 100 100" class="w-full h-full">
        <circle cx="50" cy="50" r="46" fill="#FFF0F3" stroke="#D93B58" stroke-width="3.5"/>
        <!-- Twirling joyful red ribbons -->
        <path d="M22 72 C14 56, 30 56, 32 70 C34 86, 56 88, 66 72 C74 58, 86 60, 80 76" fill="none" stroke="#E03A52" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M28 84 Q50 93 72 82" fill="none" stroke="#FF6B81" stroke-width="4" stroke-linecap="round"/>
        <!-- Floating sparkle stars -->
        <path d="M23 30 L25 35 L30 37 L25 39 L23 44 L21 39 L16 37 L21 35 Z" fill="#FFD34D"/>
        <path d="M77 28 L78.5 32 L82.5 33.5 L78.5 35 L77 39 L75.5 35 L71.5 33.5 L75.5 32 Z" fill="#FFD34D"/>
        <!-- Smiling Comedy Mask -->
        <path d="M26 42 Q26 23 50 23 Q74 23 74 42 Q74 66 50 71 Q26 66 26 42 Z" fill="#FFFFFF" stroke="#B83047" stroke-width="2.6"/>
        <!-- Soft rosy blush -->
        <ellipse cx="36" cy="52" rx="5.5" ry="3.2" fill="#FF99AC" opacity="0.65"/>
        <ellipse cx="64" cy="52" rx="5.5" ry="3.2" fill="#FF99AC" opacity="0.65"/>
        <!-- Joyful curved happy eyes -->
        <path d="M34 45 Q40 37 46 45" fill="none" stroke="#2D2228" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M54 45 Q60 37 66 45" fill="none" stroke="#2D2228" stroke-width="3.2" stroke-linecap="round"/>
        <!-- Big joyful open smile -->
        <path d="M37 54 Q50 67 63 54 Z" fill="#E03A52" stroke="#2D2228" stroke-width="2" stroke-linejoin="round"/>
        <path d="M43 58 Q50 62 57 58" fill="none" stroke="#FF99AC" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`
  },
  {
    id: 'kinger',
    name: 'Kinger',
    tagline: 'Goofy Chess King',
    color: '#9B4FB5',
    accent: '#FFD34D',
    bg: '#F7EEFA',
    svg: `
      <svg viewBox="0 0 100 100" class="w-full h-full">
        <circle cx="50" cy="50" r="46" fill="#F7EEFA" stroke="#9B4FB5" stroke-width="3.5"/>
        <!-- Cozy royal robe -->
        <path d="M24 90 Q28 66 50 64 Q72 66 76 90 Z" fill="#8E44AD" stroke="#4F2163" stroke-width="2.5"/>
        <!-- Gold trim & buttons -->
        <path d="M31 71 Q50 66 69 71" fill="none" stroke="#FFD34D" stroke-width="5" stroke-linecap="round"/>
        <path d="M31 71 Q50 66 69 71" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="3 5" stroke-linecap="round"/>
        <!-- Carved wood chess king head -->
        <path d="M36 66 L33 34 Q50 28 67 34 L64 66 Z" fill="#F4DFC0" stroke="#7A5630" stroke-width="2.5" stroke-linejoin="round"/>
        <ellipse cx="50" cy="34" rx="19" ry="6" fill="#EAD0A8" stroke="#7A5630" stroke-width="2.2"/>
        <!-- Crown cross top -->
        <rect x="46" y="13" width="8" height="18" rx="2.5" fill="#F4DFC0" stroke="#7A5630" stroke-width="2.2"/>
        <rect x="39" y="18" width="22" height="7" rx="2.5" fill="#F4DFC0" stroke="#7A5630" stroke-width="2.2"/>
        <!-- Big charming mismatched googly eyes! -->
        <circle cx="40" cy="48" r="7.5" fill="#FFFFFF" stroke="#2D2220" stroke-width="2.2"/>
        <circle cx="41.5" cy="46.5" r="3" fill="#2D2220"/>
        <circle cx="60" cy="50" r="6.8" fill="#FFFFFF" stroke="#2D2220" stroke-width="2.2"/>
        <circle cx="58.5" cy="51.5" r="2.8" fill="#2D2220"/>
        <!-- Cute sparkles -->
        <circle cx="23" cy="40" r="3" fill="#FFD34D"/>
        <circle cx="78" cy="46" r="2.5" fill="#2EC4AC"/>
      </svg>`
  },
  {
    id: 'zooble',
    name: 'Zooble',
    tagline: 'Mix & Match Pal',
    color: '#21B59B',
    accent: '#E86CA0',
    bg: '#E8FAF6',
    svg: `
      <svg viewBox="0 0 100 100" class="w-full h-full">
        <circle cx="50" cy="50" r="46" fill="#E8FAF6" stroke="#21B59B" stroke-width="3.5"/>
        <!-- Playful antennae -->
        <path d="M35 30 L24 18" stroke="#2C2C38" stroke-width="3" stroke-linecap="round"/>
        <circle cx="22" cy="17" r="6" fill="#FFD34D" stroke="#A67400" stroke-width="2"/>
        <path d="M62 28 C70 15, 80 18, 76 28" fill="none" stroke="#21B59B" stroke-width="4" stroke-linecap="round"/>
        <rect x="70" y="25" width="11" height="11" rx="3" transform="rotate(20 75 30)" fill="#3DA8E8" stroke="#155A8A" stroke-width="2"/>
        <!-- Fun geometric neck & shoulder pieces -->
        <rect x="44" y="68" width="12" height="16" rx="4" fill="#FFD34D" stroke="#A67400" stroke-width="2"/>
        <path d="M24 88 L46 78 L46 92 Z" fill="#21B59B" stroke="#0F7666" stroke-width="2"/>
        <circle cx="64" cy="84" r="9" fill="#E86CA0" stroke="#8C2F59" stroke-width="2"/>
        <!-- Quirky rounded triangle head -->
        <path d="M23 36 Q50 22 77 38 Q78 66 49 72 Q22 65 23 36 Z" fill="#F285B5" stroke="#7A244A" stroke-width="2.6" stroke-linejoin="round"/>
        <!-- Mismatched friendly eyes -->
        <circle cx="38" cy="48" r="7" fill="#FFFFFF" stroke="#2C2C38" stroke-width="2.2"/>
        <circle cx="39" cy="48" r="3.2" fill="#21B59B"/>
        <path d="M55 46 L67 43 L64 56 Z" fill="#FFFFFF" stroke="#2C2C38" stroke-width="2.2" stroke-linejoin="round"/>
        <circle cx="62" cy="49" r="2.6" fill="#3DA8E8"/>
        <!-- Sweet cheerful grin -->
        <path d="M40 61 Q50 67 60 60" fill="none" stroke="#2C2C38" stroke-width="2.6" stroke-linecap="round"/>
      </svg>`
  }
];

const CAINE_SVG = `
  <svg viewBox="0 0 100 100" class="w-full h-full">
    <circle cx="50" cy="52" r="44" fill="#FFF4D8" stroke="#E03A52" stroke-width="3.5"/>
    <!-- Top hat -->
    <rect x="33" y="10" width="34" height="24" rx="5" fill="#2B2735" stroke="#15121B" stroke-width="2.2"/>
    <rect x="33" y="25" width="34" height="6" fill="#E03A52"/>
    <rect x="24" y="31" width="52" height="7" rx="3.5" fill="#2B2735" stroke="#15121B" stroke-width="2"/>
    <!-- Joyful white ringmaster grin frame -->
    <path d="M22 50 Q50 38 78 50 Q78 72 50 74 Q22 72 22 50Z" fill="#E03A52" stroke="#8C1829" stroke-width="2.5"/>
    <!-- Top & bottom friendly pearly teeth -->
    <path d="M26 51 Q50 42 74 51 L72 58 Q50 53 28 58 Z" fill="#FFFFFF" stroke="#D1C7BE" stroke-width="1"/>
    <path d="M28 63 Q50 69 72 63 L70 70 Q50 73 30 70 Z" fill="#FFFFFF" stroke="#D1C7BE" stroke-width="1"/>
    <!-- Two joyful floating eyes inside! -->
    <circle cx="39" cy="58" r="6" fill="#FFFFFF" stroke="#2B2735" stroke-width="1.8"/>
    <circle cx="39.5" cy="58" r="3" fill="#2596D8"/>
    <circle cx="40.5" cy="56.8" r="1.1" fill="#FFFFFF"/>
    <circle cx="61" cy="58" r="6" fill="#FFFFFF" stroke="#2B2735" stroke-width="1.8"/>
    <circle cx="60.5" cy="58" r="3" fill="#21B59B"/>
    <circle cx="61.5" cy="56.8" r="1.1" fill="#FFFFFF"/>
    <!-- Snappy bowtie -->
    <path d="M50 81 L36 75 L36 89 Z" fill="#E03A52" stroke="#8C1829" stroke-width="1.8"/>
    <path d="M50 81 L64 75 L64 89 Z" fill="#E03A52" stroke="#8C1829" stroke-width="1.8"/>
    <circle cx="50" cy="82" r="4.5" fill="#FFD34D" stroke="#A67400" stroke-width="1.6"/>
  </svg>
`;

const BUBBLE_SVG = `
  <svg viewBox="0 0 100 100" class="w-full h-full">
    <defs>
      <radialGradient id="bubGrad" cx="35%" cy="30%" r="65%">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/>
        <stop offset="55%" stop-color="#DDF4FF" stop-opacity="0.88"/>
        <stop offset="100%" stop-color="#F7C9EA" stop-opacity="0.9"/>
      </radialGradient>
    </defs>
    <circle cx="50" cy="50" r="42" fill="url(#bubGrad)" stroke="#5EC1E8" stroke-width="3.5"/>
    <ellipse cx="34" cy="30" rx="11" ry="6" transform="rotate(-30 34 30)" fill="#FFFFFF" opacity="0.9"/>
    <circle cx="24" cy="42" r="3.5" fill="#FFFFFF" opacity="0.85"/>
    <!-- Goofy cute happy eyes & grin -->
    <ellipse cx="39" cy="48" rx="4.2" ry="6" fill="#2C3E50"/>
    <ellipse cx="61" cy="48" rx="4.2" ry="6" fill="#2C3E50"/>
    <circle cx="40.2" cy="45.8" r="1.6" fill="#FFFFFF"/>
    <circle cx="62.2" cy="45.8" r="1.6" fill="#FFFFFF"/>
    <path d="M35 61 Q50 75 65 61" fill="#FFFFFF" stroke="#2C3E50" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="84" cy="22" r="6" fill="#E6F7FF" stroke="#5EC1E8" stroke-width="2"/>
    <circle cx="15" cy="78" r="4.5" fill="#FFEAF8" stroke="#E69AD0" stroke-width="1.8"/>
  </svg>
`;

function getChar(id) {
  return CHARACTERS.find(c => c.id === id) || CHARACTERS[0];
}

// =============================================================================
// 4. GAMES CATALOG & WHOLESOME PROMPT BANKS
// =============================================================================
const MINIGAMES = [
  {
    id: 'balloon',
    title: "Bubble's Balloon Pop",
    shortTitle: 'Balloon Pop',
    emoji: '🎈',
    color: '#E03A52',
    desc: 'Pop floating circus balloons in 12 seconds! Gold stars are +3, piñatas need 3 taps (+5), and sleepy pillows give a gentle -1 boing.',
    caineTip: "Tap fast, pop happy, and watch out for Bubble's sneaky sneeze balloons!",
    awardLabel: 'Popping Pro'
  },
  {
    id: 'ringtoss',
    title: 'Ring Toss Rally',
    shortTitle: 'Ring Toss',
    emoji: '🎯',
    color: '#21B59B',
    desc: 'Toss 5 friendly circus rings onto smiling moving pegs! Hit consecutive streaks for extra cheer bonus points.',
    caineTip: "Drag or tap where you want your ring to land — lead those moving pegs!",
    awardLabel: 'Ringmaster Ace'
  },
  {
    id: 'memory',
    title: "Caine's Musical Bells",
    shortTitle: 'Musical Bells',
    emoji: '🔔',
    color: '#F2A900',
    desc: 'Listen to Caine play a cheerful melody on 4 colorful bells, then repeat it back as it grows longer and faster!',
    caineTip: "Tap the pads or press keys 1–4. One silly squeak turns it into a jazzy remix!",
    awardLabel: 'Melody Maestro'
  },
  {
    id: 'vibe',
    title: 'Guess the Circus Vibe',
    shortTitle: 'Circus Vibe',
    emoji: '💖',
    color: '#E86CA0',
    desc: 'One friend secretly picks their favorite answer to a silly circus question. Everyone else guesses to earn friendship Stars!',
    caineTip: "Think like your friend! Every match gives +2 Stars to the guesser and +1 to the star!",
    awardLabel: 'Mind Reader'
  },
  {
    id: 'charades',
    title: 'Silly Circus Charades',
    shortTitle: 'Charades',
    emoji: '🎭',
    color: '#7C65E8',
    desc: 'Act out a wholesome circus prompt while your friends shout guesses before the 30-second tent timer runs out!',
    caineTip: "No talking, all silliness! Tap who guessed right so BOTH friends win +2 Stars!",
    awardLabel: 'Top Giggle Maker'
  }
];

const VIBE_PROMPTS = [
  { q: "Which circus snack would {name} sneak before the big show?", opts: ["Giant digital pancake stack", "Rainbow cotton candy cloud", "Warm cinnamon pretzel", "Bucket of starry popcorn"] },
  { q: "What would {name}'s dream tent bedroom look like?", opts: ["Cozy pillow fort castle", "Bouncy trampoline floor", "Sunny flower greenhouse", "Glow-in-the-dark arcade"] },
  { q: "Which Caine surprise adventure would {name} vote for?", opts: ["Rubber duckie boat race", "Pajama movie marathon", "Silly cupcake bake-off", "Cloud-hopping treasure hunt"] },
  { q: "If Bubble gave {name} a goofy superpower, what would they pick?", opts: ["Summon warm cookies anytime", "Super-duper bouncy jumps", "Talk to friendly animals", "Teleport into blankets"] },
  { q: "What's the FIRST thing {name} does entering the Big Top?", opts: ["Tries the biggest slide", "Says hi to every mascot", "Grabs front-row snacks", "Finds the coziest chair"] },
  { q: "Which circus role fits {name} best?", opts: ["Cheerful Ringmaster", "Sneaky Joke Writer", "Champion Juggler", "Grand Confetti DJ"] },
  { q: "What prize would {name} trade 100 Circus Stars for?", opts: ["A giant plush rubber duck", "Lifetime free ice cream", "A flying mini carousel", "Matching friend hoodies"] },
  { q: "Which silly costume hat would {name} proudly wear all day?", opts: ["Classic jester bells hat", "Tall sparkly top hat", "Floppy bunny ears cap", "Oversized royal crown"] },
  { q: "How would {name} celebrate winning a minigame?", opts: ["Happy victory wiggle dance", "Dramatic bow to the crowd", "High-fiving every friend", "Making goofy victory noises"] },
  { q: "Which music vibe plays during {name}'s theme song?", opts: ["Upbeat bouncy chiptune", "Cozy lo-fi piano", "Big brass circus parade", "Catchy pop sing-along"] },
  { q: "What wholesome pet would {name} adopt at the Circus?", opts: ["A giggling soap bubble", "A tiny dancing frog", "A sleepy plush puppy", "A sparkly goldfish"] },
  { q: "If {name} hosted brunch for the cast, what's on the menu?", opts: ["Fluffy waffle bar", "Fresh fruit smoothies", "Breakfast burritos", "Mini doughnut tower"] }
];

const CHARADES_PROMPTS = [
  "Pomni trying to balance on a giant bouncy ball",
  "Kinger hiding inside a giant pillow fort",
  "Jax trying to juggle three giant birthday pies",
  "Bubble sneezing out way too many rainbow bubbles",
  "Ragatha pouring tea at an extra-fancy tea party",
  "Gangle doing a super happy ribbon twirl dance",
  "Zooble searching everywhere for one missing sneaker",
  "Caine announcing a surprise pancake parade",
  "Riding a tiny squeaky circus tricycle",
  "Walking on an invisible tightrope over confetti",
  "Eating an enormous ice cream cone before it melts",
  "Trying to pop one stubborn floating balloon",
  "Giving a giant dramatic group hug to a teddy bear",
  "Sneaking silently past a sleeping rubber duck",
  "Opening a giant confetti gift box in slow motion",
  "Conducting an enthusiastic kazoo orchestra",
  "Winning a super dramatic rock-paper-scissors match",
  "Trying to catch falling pancakes on a plate",
  "Bouncing happily on a giant imaginary trampoline",
  "Doing a magical bunny-out-of-a-top-hat trick"
];

const BOT_NAMES = ['Pip', 'Biscuit', 'Confetti', 'Waffles', 'Buttons', 'Marigold'];

// =============================================================================
// 5. MAIN APPLICATION STATE & CONTROLLER
// =============================================================================
const app = (() => {
  const root = document.getElementById('app');
  const headerMid = document.getElementById('header-mid');
  const btnScoreboard = document.getElementById('btn-scoreboard');

  let state = {
    screen: 'setup', // setup | round_intro | pass | game_balloon | game_ringtoss | game_memory | game_vibe | game_charades | round_results | finale
    totalRounds: 3,
    currentRound: 0,
    roundOrder: [],
    currentGameId: null,
    players: [],
    // Game-specific transient data
    turnIndex: 0,
    roundScores: [], // [{ playerId, raw, starsEarned, note }]
    lastUsedVibes: [],
    lastUsedCharades: [],
    vibe: null,
    charades: null,
    passCallback: null,
    passTarget: null,
    passSubtitle: '',
    wheelSpinning: false,
    freePlayMode: false,
    // Saved stats for wholesome finale superlatives
    statWins: {}
  };

  let activeTimers = [];
  let activeRaf = null;
  let canvasThemeCleanup = null;

  function clearAllLoops() {
    activeTimers.forEach(t => { clearTimeout(t); clearInterval(t); });
    activeTimers = [];
    if (activeRaf) { cancelAnimationFrame(activeRaf); activeRaf = null; }
    if (canvasThemeCleanup) { canvasThemeCleanup(); canvasThemeCleanup = null; }
  }

  function addTimeout(fn, ms) {
    const id = setTimeout(fn, ms);
    activeTimers.push(id);
    return id;
  }

  function addInterval(fn, ms) {
    const id = setInterval(fn, ms);
    activeTimers.push(id);
    return id;
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (toastTimer) clearTimeout(toastTimer);
    el.textContent = msg;
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%, 0)';
    toastTimer = setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translate(-50%, 8px)';
      toastTimer = null;
    }, 1800);
  }

  function initDefaultPlayers() {
    try {
      const saved = localStorage.getItem('tadc_party_players_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length >= 2 && parsed.length <= 6) {
          state.players = parsed.map((p, i) => ({
            id: 'p' + i,
            name: String(p.name || `Friend ${i + 1}`).slice(0, 14),
            charId: CHARACTERS.some(c => c.id === p.charId) ? p.charId : CHARACTERS[i % CHARACTERS.length].id,
            isBot: !!p.isBot,
            stars: 0,
            rawTotal: 0
          }));
          return;
        }
      }
    } catch (_) {}

    state.players = [
      { id: 'p0', name: 'Player 1', charId: 'pomni', isBot: false, stars: 0, rawTotal: 0 },
      { id: 'p1', name: 'Player 2', charId: 'ragatha', isBot: false, stars: 0, rawTotal: 0 },
      { id: 'p2', name: 'Player 3', charId: 'jax', isBot: false, stars: 0, rawTotal: 0 }
    ];
  }

  function savePlayers() {
    try {
      localStorage.setItem('tadc_party_players_v1', JSON.stringify(
        state.players.map(p => ({ name: p.name, charId: p.charId, isBot: p.isBot }))
      ));
    } catch (_) {}
  }

  function toggleSound() {
    const on = Sound.toggle();
    document.getElementById('sound-icon').textContent = on ? '🔊' : '🔇';
    document.getElementById('sound-label').textContent = on ? 'Sound On' : 'Muted';
    showToast(on ? 'Circus sounds on!' : 'Sounds muted');
  }

  function toggleScoreDrawer(show) {
    const modal = document.getElementById('score-modal');
    if (show) {
      Sound.click();
      const sorted = [...state.players].sort((a, b) => b.stars - a.stars || b.rawTotal - a.rawTotal);
      document.getElementById('score-modal-body').innerHTML = sorted.map((p, idx) => {
        const ch = getChar(p.charId);
        const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
        return `
          <div class="flex items-center gap-3 p-2.5 rounded-2xl bg-[var(--background)] border border-[var(--border)]">
            <span class="w-7 text-center font-extrabold text-sm">${medal}</span>
            <div class="w-10 h-10 shrink-0">${ch.svg}</div>
            <div class="min-w-0 flex-1">
              <div class="font-extrabold text-sm truncate flex items-center gap-1.5">
                ${escapeHtml(p.name)}
                ${p.isBot ? '<span class="text-xs px-1.5 py-0.5 rounded-full bg-[var(--card)] border border-[var(--border)] text-[var(--muted-foreground)] font-bold">Bot</span>' : ''}
              </div>
              <div class="text-xs text-[var(--muted-foreground)]">${ch.name}</div>
            </div>
            <div class="px-3 py-1 rounded-full bg-[#FFD34D]/25 border border-[#E5A700]/50 font-extrabold text-sm tabular-nums text-[var(--foreground)]">
              ${p.stars} ⭐
            </div>
          </div>
        `;
      }).join('');
      modal.classList.remove('hidden');
      modal.classList.add('flex');
    } else {
      modal.classList.add('hidden');
      modal.classList.remove('flex');
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  function isLightTheme() {
    if (document.documentElement.classList.contains('light')) return true;
    const bg = getComputedStyle(document.documentElement).getPropertyValue('--background').trim();
    if (!bg) return true;
    // Detect dark hex/rgb quickly
    const tmp = document.createElement('div');
    tmp.style.color = bg;
    document.body.appendChild(tmp);
    const rgb = getComputedStyle(tmp).color;
    document.body.removeChild(tmp);
    const m = rgb.match(/\d+/g);
    if (!m || m.length < 3) return true;
    const lum = (0.299 * +m[0] + 0.587 * +m[1] + 0.114 * +m[2]);
    return lum > 140;
  }

  function setHeaderStatus() {
    if (state.screen === 'setup') {
      headerMid.textContent = '';
      btnScoreboard.classList.add('hidden');
    } else {
      btnScoreboard.classList.remove('hidden');
      btnScoreboard.classList.add('flex');
      if (state.freePlayMode) {
        const g = MINIGAMES.find(m => m.id === state.currentGameId);
        headerMid.textContent = g ? `Free Play • ${g.shortTitle}` : 'Free Play';
      } else if (state.screen === 'finale') {
        headerMid.textContent = 'Grand Circus Finale!';
      } else {
        headerMid.textContent = `Round ${Math.min(state.currentRound, state.totalRounds)} of ${state.totalRounds}`;
      }
    }
  }

  function renderScoreRibbon() {
    const sorted = [...state.players].sort((a, b) => b.stars - a.stars);
    return `
      <div class="flex flex-wrap items-center justify-center gap-2 mb-3">
        ${sorted.map((p, idx) => {
          const ch = getChar(p.charId);
          return `
            <div class="flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full bg-[var(--card)] border border-[var(--border)] shadow-sm text-xs font-extrabold">
              <span class="w-6 h-6 shrink-0">${ch.svg}</span>
              <span class="max-w-[118px] truncate">${escapeHtml(p.name)}</span>
              <span class="text-[#C98200] font-black tabular-nums">${idx === 0 && p.stars > 0 ? '👑 ' : ''}${p.stars}⭐</span>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function confirmHome() {
    Sound.click();
    if (state.screen === 'setup') return;
    clearAllLoops();
    state.screen = 'setup';
    state.freePlayMode = false;
    setHeaderStatus();
    renderSetup();
  }

  // ---------------------------------------------------------------------------
  // SCREEN 1: TITLE & SETUP
  // ---------------------------------------------------------------------------
  function renderSetup() {
    clearAllLoops();
    state.screen = 'setup';
    setHeaderStatus();

    const takenChars = new Set(state.players.map(p => p.charId));
    const humanCount = state.players.filter(p => !p.isBot).length;

    root.innerHTML = `
      <div class="space-y-5 anim-pop">
        <!-- Hero Circus Marquee Card -->
        <section class="relative overflow-hidden rounded-3xl bg-[var(--card)] border-2 border-[var(--border)] shadow-lg p-5 sm:p-7">
          <div class="flex flex-col sm:flex-row items-center gap-4 sm:gap-6">
            <div class="flex items-center -space-x-4 shrink-0 anim-float">
              <div class="w-20 h-20 sm:w-24 sm:h-24 drop-shadow-md">${CAINE_SVG}</div>
              <div class="w-14 h-14 sm:w-16 sm:h-16 mt-6 drop-shadow-md">${BUBBLE_SVG}</div>
            </div>
            <div class="text-center sm:text-left min-w-0 flex-1">
              <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFD34D]/25 border border-[#E5A700]/40 text-xs font-extrabold text-[var(--foreground)] mb-2">
                <span>🎪</span> Friendly Pass &amp; Play Party Game
              </div>
              <h1 class="text-2xl sm:text-4xl font-black tracking-tight leading-tight text-[var(--foreground)]">
                Digital Circus: <span style="color:#E03A52;">Star Showdown!</span>
              </h1>
              <p class="mt-2 text-sm text-[var(--muted-foreground)] max-w-xl">
                "WELCOME, FRIENDS! No spooky glitches today — just balloons, music bells, silly charades, and loads of Circus Stars!"
              </p>
            </div>
          </div>
        </section>

        <!-- Player Setup Panel -->
        <section class="rounded-3xl bg-[var(--card)] border border-[var(--border)] p-4 sm:p-6 shadow-sm space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 class="text-base sm:text-lg font-extrabold text-[var(--foreground)]">1. Choose Your Circus Crew</h2>
              <p class="text-xs text-[var(--muted-foreground)]">Tap a face to swap mascots, or tap Friend/Bot to add cheerful computer buddies.</p>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button onclick="app.applySoloBotsPreset()" class="btn-circus px-3 py-1.5 rounded-full text-xs font-extrabold border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] hover:border-[#21B59B]">
                🤖 Solo + Bots
              </button>
              <div class="flex items-center gap-1 bg-[var(--background)] border border-[var(--border)] rounded-full p-1">
                ${[2, 3, 4, 5, 6].map(n => `
                  <button onclick="app.setPlayerCount(${n})" class="btn-circus w-7 h-7 rounded-full text-xs font-extrabold ${state.players.length === n ? 'bg-[#E03A52] text-white shadow' : 'text-[var(--foreground)] hover:bg-[var(--card)]'}">${n}</button>
                `).join('')}
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            ${state.players.map((p, idx) => {
              const ch = getChar(p.charId);
              return `
                <div class="rounded-2xl p-3 bg-[var(--background)] border-2 transition-colors flex items-center gap-3" style="border-color:${ch.color}55;">
                  <button onclick="app.cycleCharacter(${idx})" class="btn-circus relative w-14 h-14 shrink-0 group" title="Tap to change character">
                    ${ch.svg}
                    <span class="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-[var(--card)] border border-[var(--border)] flex items-center justify-center text-xs shadow">↻</span>
                  </button>
                  <div class="min-w-0 flex-1 space-y-1.5">
                    <input type="text" maxlength="14" value="${escapeHtml(p.name)}"
                      oninput="app.renamePlayer(${idx}, this.value)"
                      aria-label="Player ${idx + 1} name"
                      class="w-full px-2.5 py-1 rounded-xl bg-[var(--card)] border border-[var(--border)] text-sm font-extrabold text-[var(--foreground)] focus:outline-none focus:ring-2 focus:ring-[#FFD34D]" />
                    <div class="flex items-center justify-between gap-1.5">
                      <span class="text-xs font-bold truncate" style="color:${ch.color};">${ch.name}</span>
                      <button onclick="app.toggleBot(${idx})" class="btn-circus px-2 py-0.5 rounded-full text-xs font-extrabold border ${p.isBot ? 'bg-[#7C65E8]/15 border-[#7C65E8]/50 text-[#7C65E8]' : 'bg-[#21B59B]/15 border-[#21B59B]/50 text-[#199E89]'}">
                        ${p.isBot ? '🤖 Bot' : '👤 Friend'}
                      </button>
                    </div>
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <!-- Show Length & Start -->
          <div class="pt-3 border-t border-[var(--border)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="text-xs font-extrabold text-[var(--muted-foreground)] mr-1">Show Length:</span>
              ${[
                { n: 3, label: 'Quick (3 Rounds)' },
                { n: 5, label: 'Full Show (5)' }
              ].map(opt => `
                <button onclick="app.setRounds(${opt.n})" class="btn-circus px-3.5 py-2 rounded-2xl text-xs font-extrabold border-2 ${state.totalRounds === opt.n ? 'bg-[#FFD34D]/25 border-[#E5A700] text-[var(--foreground)]' : 'bg-[var(--background)] border-[var(--border)] text-[var(--muted-foreground)]'}">
                  ${opt.label}
                </button>
              `).join('')}
            </div>

            <button onclick="app.startTournament()" class="btn-circus btn-red px-7 py-3.5 rounded-2xl text-base font-black tracking-wide flex items-center justify-center gap-2">
              <span>🎉</span> Start the Show!
            </button>
          </div>
          ${humanCount === 0 ? `<p class="text-xs text-center text-[#E03A52] font-bold">Tip: Turn at least one player into a Friend so you can play!</p>` : ''}
        </section>

        <!-- Direct Minigame Arcade Strip -->
        <section class="rounded-3xl bg-[var(--card)] border border-[var(--border)] p-4 sm:p-5 shadow-sm">
          <div class="flex items-center justify-between gap-2 mb-3">
            <h2 class="text-sm sm:text-base font-extrabold text-[var(--foreground)]">2. Or Jump Straight Into Any Minigame</h2>
            <span class="text-xs text-[var(--muted-foreground)] font-bold">Free Play</span>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            ${MINIGAMES.map(g => `
              <button onclick="app.startSingleGame('${g.id}')" class="btn-circus text-left p-3 rounded-2xl bg-[var(--background)] border-2 border-[var(--border)] hover:border-[#FFD34D] flex flex-col gap-1.5">
                <span class="text-2xl">${g.emoji}</span>
                <span class="text-xs font-extrabold leading-tight text-[var(--foreground)]">${g.shortTitle}</span>
              </button>
            `).join('')}
          </div>
        </section>
      </div>
    `;
  }

  function setPlayerCount(n) {
    Sound.click();
    while (state.players.length < n) {
      const idx = state.players.length;
      const used = new Set(state.players.map(p => p.charId));
      const freeChar = CHARACTERS.find(c => !used.has(c.id)) || CHARACTERS[idx % CHARACTERS.length];
      state.players.push({
        id: 'p' + Date.now() + idx,
        name: `Player ${idx + 1}`,
        charId: freeChar.id,
        isBot: false,
        stars: 0,
        rawTotal: 0
      });
    }
    if (state.players.length > n) state.players.length = n;
    savePlayers();
    renderSetup();
  }

  function applySoloBotsPreset() {
    Sound.click();
    const myName = (state.players[0] && !state.players[0].isBot) ? state.players[0].name : 'You';
    const myChar = state.players[0] ? state.players[0].charId : 'pomni';
    const others = CHARACTERS.filter(c => c.id !== myChar);
    state.players = [
      { id: 'p0', name: myName === 'Player 1' ? 'You' : myName, charId: myChar, isBot: false, stars: 0, rawTotal: 0 },
      { id: 'p1', name: others[0].name + ' Bot', charId: others[0].id, isBot: true, stars: 0, rawTotal: 0 },
      { id: 'p2', name: others[1].name + ' Bot', charId: others[1].id, isBot: true, stars: 0, rawTotal: 0 }
    ];
    savePlayers();
    showToast('Solo + 2 Friendly Bots ready!');
    renderSetup();
  }

  function cycleCharacter(idx) {
    Sound.pop(1.1);
    const p = state.players[idx];
    const usedByOthers = new Set(state.players.filter((_, i) => i !== idx).map(x => x.charId));
    let curIdx = CHARACTERS.findIndex(c => c.id === p.charId);
    for (let step = 1; step <= CHARACTERS.length; step++) {
      const next = CHARACTERS[(curIdx + step) % CHARACTERS.length];
      if (!usedByOthers.has(next.id) || step === CHARACTERS.length) {
        p.charId = next.id;
        break;
      }
    }
    savePlayers();
    renderSetup();
  }

  function renamePlayer(idx, val) {
    state.players[idx].name = val.slice(0, 14);
    savePlayers();
  }

  function toggleBot(idx) {
    Sound.click();
    const p = state.players[idx];
    p.isBot = !p.isBot;
    if (p.isBot && /^Player \d+$/.test(p.name)) {
      p.name = BOT_NAMES[idx % BOT_NAMES.length];
    } else if (!p.isBot && BOT_NAMES.includes(p.name)) {
      p.name = `Player ${idx + 1}`;
    }
    savePlayers();
    renderSetup();
  }

  function setRounds(n) {
    Sound.click();
    state.totalRounds = n;
    renderSetup();
  }

  function ensureNamesAndResetScores() {
    state.players.forEach((p, i) => {
      if (!p.name || !p.name.trim()) p.name = `Friend ${i + 1}`;
      p.stars = 0;
      p.rawTotal = 0;
    });
    state.statWins = {};
    state.players.forEach(p => { state.statWins[p.id] = []; });
    state.lastUsedVibes = [];
    state.lastUsedCharades = [];
  }

  function shuffle(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function startTournament() {
    if (state.players.every(p => p.isBot)) {
      state.players[0].isBot = false;
    }
    savePlayers();
    Sound.fanfare();
    ensureNamesAndResetScores();
    state.freePlayMode = false;
    state.currentRound = 1;
    // Shuffle all 5 games so every round feels fresh!
    state.roundOrder = shuffle(MINIGAMES.map(g => g.id)).slice(0, state.totalRounds);
    renderRoundIntro(false);
  }

  function startSingleGame(gameId) {
    if (state.players.every(p => p.isBot)) {
      state.players[0].isBot = false;
    }
    savePlayers();
    Sound.click();
    ensureNamesAndResetScores();
    state.freePlayMode = true;
    state.totalRounds = 1;
    state.currentRound = 1;
    state.roundOrder = [gameId];
    state.currentGameId = gameId;
    renderRoundIntro(true);
  }

  // ---------------------------------------------------------------------------
  // SCREEN 2: ROUND INTRO + FRIENDLY CIRCUS WHEEL
  // ---------------------------------------------------------------------------
  function renderRoundIntro(skipSpin = false) {
    clearAllLoops();
    state.screen = 'round_intro';
    state.currentGameId = state.roundOrder[state.currentRound - 1];
    state.wheelSpinning = false;
    setHeaderStatus();

    const g = MINIGAMES.find(m => m.id === state.currentGameId);

    root.innerHTML = `
      <div class="space-y-4 anim-pop">
        ${state.freePlayMode ? '' : renderScoreRibbon()}

        <section class="rounded-3xl bg-[var(--card)] border-2 border-[var(--border)] p-5 sm:p-6 shadow-lg text-center space-y-4">
          <div class="flex items-center justify-center gap-2">
            <span class="px-3 py-1 rounded-full bg-[#E03A52]/15 border border-[#E03A52]/40 text-xs font-extrabold text-[#E03A52]">
              ${state.freePlayMode ? 'FREE PLAY SHOWCASE' : `ROUND ${state.currentRound} OF ${state.totalRounds}`}
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-[240px_1fr] gap-5 items-center max-w-2xl mx-auto">
            <!-- Spinning Circus Wheel -->
            <div class="relative mx-auto w-[220px] h-[220px] flex items-center justify-center">
              <div class="absolute -top-2 left-1/2 -translate-x-1/2 z-10 text-2xl drop-shadow">🔻</div>
              <canvas id="wheel-canvas" width="220" height="220" class="w-[220px] h-[220px]"></canvas>
            </div>

            <!-- Selected Game Info -->
            <div class="text-center md:text-left space-y-3">
              <div id="intro-game-badge" class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl text-white font-extrabold text-sm shadow" style="background:${g.color};">
                <span class="text-lg">${g.emoji}</span>
                <span id="intro-game-title">${g.title}</span>
              </div>
              <p id="intro-game-desc" class="text-sm text-[var(--foreground)] leading-relaxed">${g.desc}</p>
              <div class="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--background)] border border-[var(--border)] text-left">
                <div class="w-10 h-10 shrink-0">${CAINE_SVG}</div>
                <div class="text-xs text-[var(--muted-foreground)] leading-snug pt-0.5">
                  <strong class="text-[var(--foreground)]">Caine says:</strong>
                  <span id="intro-caine-tip">"${g.caineTip}"</span>
                </div>
              </div>
              <div class="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-1">
                <button id="btn-launch-game" onclick="app.launchCurrentGame()" class="btn-circus btn-gold px-6 py-3 rounded-2xl font-black text-sm flex items-center gap-2">
                  <span>✨</span> Let's Play!
                </button>
                <button id="btn-spin-wheel" onclick="app.spinWheelToRandom()" class="btn-circus px-4 py-3 rounded-2xl font-extrabold text-xs bg-[var(--background)] border-2 border-[var(--border)] text-[var(--foreground)]">
                  🎡 Spin Another!
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    `;

    drawWheel(getWheelAngleFor(state.currentGameId));
    if (!skipSpin && !state.freePlayMode) {
      // Gentle celebratory landing tick on entry
      spinWheelTo(state.currentGameId, 950);
    }
  }

  function getWheelAngleFor(gameId) {
    const idx = MINIGAMES.findIndex(g => g.id === gameId);
    const slice = (Math.PI * 2) / MINIGAMES.length;
    // Pointer is at top (-PI/2)
    return -Math.PI / 2 - (idx + 0.5) * slice;
  }

  function drawWheel(angle) {
    const canvas = document.getElementById('wheel-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cx = 110, cy = 110, r = 98;
    ctx.clearRect(0, 0, 220, 220);

    // Outer rim
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD34D';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#B87200';
    ctx.stroke();

    const slice = (Math.PI * 2) / MINIGAMES.length;
    MINIGAMES.forEach((g, i) => {
      const a0 = angle + i * slice;
      const a1 = a0 + slice;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, a0, a1);
      ctx.closePath();
      ctx.fillStyle = g.color;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#FFF8E8';
      ctx.stroke();

      // Emoji icon in wedge
      const mid = (a0 + a1) / 2;
      ctx.save();
      ctx.translate(cx + Math.cos(mid) * 62, cy + Math.sin(mid) * 62);
      ctx.rotate(mid + Math.PI / 2);
      ctx.font = '26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(g.emoji, 0, 0);
      ctx.restore();
    });

    // Rim pegs
    for (let i = 0; i < MINIGAMES.length * 2; i++) {
      const a = angle + i * (slice / 2);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * (r + 1), cy + Math.sin(a) * (r + 1), 3.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
    }

    // Center hub
    ctx.beginPath();
    ctx.arc(cx, cy, 20, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF8E8';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#E03A52';
    ctx.stroke();
    ctx.font = '18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('⭐', cx, cy + 1);
  }

  function spinWheelToRandom() {
    if (state.wheelSpinning) return;
    const pool = MINIGAMES.filter(g => g.id !== state.currentGameId);
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    state.currentGameId = chosen.id;
    state.roundOrder[state.currentRound - 1] = chosen.id;
    spinWheelTo(chosen.id, 1150);
  }

  function spinWheelTo(gameId, duration = 1000) {
    state.wheelSpinning = true;
    const launchBtn = document.getElementById('btn-launch-game');
    const spinBtn = document.getElementById('btn-spin-wheel');
    if (launchBtn) launchBtn.disabled = true;
    if (spinBtn) spinBtn.disabled = true;

    const targetAngle = getWheelAngleFor(gameId) + Math.PI * 6;
    const startAngle = getWheelAngleFor(gameId);
    const tStart = performance.now();
    let lastPeg = -1;

    function tick(now) {
      const p = Math.min(1, (now - tStart) / duration);
      const ease = 1 - Math.pow(1 - p, 3.2);
      const cur = startAngle + (targetAngle - startAngle) * ease;
      drawWheel(cur);
      const peg = Math.floor((cur / (Math.PI / 5)));
      if (peg !== lastPeg) { lastPeg = peg; Sound.wheelTick(); }
      if (p < 1) {
        activeRaf = requestAnimationFrame(tick);
      } else {
        activeRaf = null;
        state.wheelSpinning = false;
        const g = MINIGAMES.find(m => m.id === gameId);
        const badge = document.getElementById('intro-game-badge');
        if (badge) {
          badge.style.background = g.color;
          badge.innerHTML = `<span class="text-lg">${g.emoji}</span><span>${g.title}</span>`;
        }
        const desc = document.getElementById('intro-game-desc');
        if (desc) desc.textContent = g.desc;
        const tip = document.getElementById('intro-caine-tip');
        if (tip) tip.textContent = `"${g.caineTip}"`;
        if (launchBtn) launchBtn.disabled = false;
        if (spinBtn) spinBtn.disabled = false;
        Sound.pop(1.25);
        setHeaderStatus();
      }
    }
    activeRaf = requestAnimationFrame(tick);
  }

  function launchCurrentGame() {
    if (state.wheelSpinning) return;
    Sound.click();
    state.turnIndex = 0;
    state.roundScores = [];
    const id = state.currentGameId;
    if (id === 'balloon') startBalloonRound();
    else if (id === 'ringtoss') startRingTossRound();
    else if (id === 'memory') startMemoryRound();
    else if (id === 'vibe') startVibeRound();
    else if (id === 'charades') startCharadesRound();
  }

  // ---------------------------------------------------------------------------
  // HELPER: PASS-THE-DEVICE PRIVACY CURTAIN
  // ---------------------------------------------------------------------------
  function showPassScreen(player, headline, subline, btnLabel, onReady) {
    clearAllLoops();
    state.screen = 'pass';
    state.passTarget = player;
    state.passCallback = onReady;
    const ch = getChar(player.charId);
    const g = MINIGAMES.find(m => m.id === state.currentGameId);

    root.innerHTML = `
      <div class="max-w-lg mx-auto pt-4 anim-pop">
        <div class="rounded-3xl bg-[var(--card)] border-2 p-7 text-center shadow-xl space-y-4" style="border-color:${ch.color}88;">
          <div class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[var(--background)] border border-[var(--border)] text-xs font-extrabold text-[var(--muted-foreground)]">
            <span>${g.emoji}</span> ${g.title}
          </div>
          <div class="w-28 h-28 mx-auto anim-float drop-shadow-md">${ch.svg}</div>
          <div>
            <h2 class="text-2xl sm:text-3xl font-black text-[var(--foreground)]">${headline}</h2>
            <p class="text-sm text-[var(--muted-foreground)] mt-1.5">${subline}</p>
          </div>
          <button onclick="app.confirmPassReady()" class="btn-circus btn-gold w-full py-3.5 rounded-2xl font-black text-base">
            ${btnLabel}
          </button>
        </div>
      </div>
    `;
  }

  function confirmPassReady() {
    Sound.pop(1.1);
    const fn = state.passCallback;
    state.passCallback = null;
    if (fn) fn();
  }

  function awardStandardPlacementStars(gameId) {
    const sorted = [...state.roundScores].sort((a, b) => b.raw - a.raw);
    const n = sorted.length;
    sorted.forEach((entry, i) => {
      // Tie friendly: match stars if raw score equals previous rank!
      let rank = i;
      while (rank > 0 && sorted[rank - 1].raw === entry.raw) rank--;
      let stars = 1;
      if (rank === 0) stars = n >= 3 ? 3 : 2;
      else if (rank === 1 && n >= 3) stars = 2;
      else stars = 1; // Always +1 friendly participation star!
      entry.starsEarned = stars;
      entry.isWinner = rank === 0;
      const p = state.players.find(x => x.id === entry.playerId);
      if (p) {
        p.stars += stars;
        p.rawTotal += Math.max(0, entry.raw);
        if (entry.isWinner) state.statWins[p.id].push(gameId);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // MINIGAME 1: BUBBLE'S BALLOON POP (Canvas)
  // ---------------------------------------------------------------------------
  function startBalloonRound() {
    if (state.turnIndex >= state.players.length) {
      awardStandardPlacementStars('balloon');
      renderRoundResults('🎈', "Bubble's Balloon Pop");
      return;
    }
    const player = state.players[state.turnIndex];
    if (player.isBot) {
      runBotBalloonTurn(player);
      return;
    }
    showPassScreen(
      player,
      `${escapeHtml(player.name)}'s Turn!`,
      `Pop as many friendly balloons as you can in 12 seconds! 🎈⭐`,
      `I'm Ready — Pop!`,
      () => playBalloonTurn(player)
    );
  }

  function runBotBalloonTurn(player) {
    clearAllLoops();
    const ch = getChar(player.charId);
    const score = 11 + Math.floor(Math.random() * 14);
    root.innerHTML = `
      <div class="max-w-md mx-auto pt-8 anim-pop">
        <div class="rounded-3xl bg-[var(--card)] border-2 border-[var(--border)] p-6 text-center shadow-lg space-y-4">
          <div class="w-24 h-24 mx-auto anim-cheer">${ch.svg}</div>
          <h2 class="text-xl font-black">${escapeHtml(player.name)} is popping balloons!</h2>
          <p class="text-sm text-[var(--muted-foreground)]">"Woohoo, gold star balloon!"</p>
          <div class="w-full h-3 rounded-full bg-[var(--background)] overflow-hidden border border-[var(--border)]">
            <div class="h-full bg-[#2EC4AC] rounded-full transition-all duration-1000" id="bot-bar" style="width:15%"></div>
          </div>
          <div class="text-lg font-black text-[#E03A52]" id="bot-pop-count">Popping... 🎈</div>
        </div>
      </div>
    `;
    addTimeout(() => {
      const bar = document.getElementById('bot-bar');
      if (bar) bar.style.width = '100%';
    }, 60);
    addTimeout(() => {
      const txt = document.getElementById('bot-pop-count');
      if (txt) txt.textContent = `${score} pts! 🎉`;
      Sound.pop(1.3);
    }, 950);
    addTimeout(() => {
      state.roundScores.push({ playerId: player.id, raw: score, note: `${score} pts` });
      state.turnIndex++;
      startBalloonRound();
    }, 1550);
  }

  function playBalloonTurn(player) {
    clearAllLoops();
    state.screen = 'game_balloon';
    const ch = getChar(player.charId);
    const DURATION = 12;

    root.innerHTML = `
      <div class="space-y-3 anim-pop">
        <div class="rounded-2xl bg-[var(--card)] border border-[var(--border)] px-4 py-2.5 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2 min-w-0">
            <div class="w-9 h-9 shrink-0">${ch.svg}</div>
            <div class="min-w-0">
              <div class="text-xs text-[var(--muted-foreground)] font-bold">Balloon Pop</div>
              <div class="text-sm font-black truncate">${escapeHtml(player.name)}</div>
            </div>
          </div>
          <div class="flex items-center gap-4">
            <div class="text-center">
              <div class="text-xs text-[var(--muted-foreground)] font-bold">Time</div>
              <div id="bal-time" class="text-lg font-black tabular-nums text-[#E03A52]">${DURATION}.0</div>
            </div>
            <div class="text-center">
              <div class="text-xs text-[var(--muted-foreground)] font-bold">Score</div>
              <div id="bal-score" class="text-lg font-black tabular-nums text-[#199E89]">0</div>
            </div>
          </div>
        </div>

        <div class="relative rounded-3xl overflow-hidden border-2 border-[var(--border)] shadow-lg bg-[var(--card)]">
          <canvas id="balloon-canvas" class="w-full block touch-none select-none cursor-crosshair" style="height: 360px;"></canvas>
        </div>

        <div class="flex flex-wrap items-center justify-center gap-3 text-xs font-bold text-[var(--muted-foreground)]">
          <span>🎈 Classic +1</span>
          <span>⭐ Gold +3</span>
          <span>🫧 Bubble Split +2</span>
          <span>🎊 Piñata (3 taps) +5</span>
          <span>💤 Pillow -1</span>
        </div>
      </div>
    `;

    const canvas = document.getElementById('balloon-canvas');
    const ctx = canvas.getContext('2d');
    let W = 600, H = 360;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(280, rect.width);
      H = 360;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    let balloons = [];
    let pops = [];
    let floatTexts = [];
    let score = 0;
    let timeLeft = DURATION;
    let lastTs = performance.now();
    let spawnAcc = 0;
    let finished = false;
    let nextId = 1;

    const palette = ['#E03A52', '#3DA8E8', '#2EC4AC', '#F28FB8', '#FF914D'];

    function spawnBalloon(custom = null) {
      if (custom) { balloons.push(custom); return; }
      const r = Math.random();
      let kind = 'normal', color = palette[Math.floor(Math.random() * palette.length)], rad = 28 + Math.random() * 6, speed = 68 + Math.random() * 44, hp = 1;
      if (r < 0.14) { kind = 'gold'; color = '#FFD34D'; rad = 26; speed = 105; }
      else if (r < 0.25) { kind = 'bubble'; color = '#8CE0FA'; rad = 30; speed = 78; }
      else if (r < 0.35) { kind = 'pinata'; color = '#9B82F3'; rad = 34; speed = 52; hp = 3; }
      else if (r < 0.47) { kind = 'pillow'; color = '#C9C0DC'; rad = 30; speed = 62; }

      balloons.push({
        id: nextId++,
        kind,
        color,
        x: rad + 18 + Math.random() * (W - rad * 2 - 36),
        y: H + rad + 10,
        rad,
        speed,
        wobble: Math.random() * Math.PI * 2,
        hp,
        maxHp: hp,
        hitFlash: 0,
        vx: (Math.random() - 0.5) * 18
      });
    }

    // Seed initial cheerful balloons
    for (let i = 0; i < 6; i++) {
      spawnBalloon();
      balloons[i].y = H * (0.28 + Math.random() * 0.65);
    }

    function addBurst(x, y, color, count = 12) {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const sp = 60 + Math.random() * 140;
        pops.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: 3 + Math.random() * 4, color, life: 1 });
      }
    }

    function addFloatText(x, y, text, color) {
      floatTexts.push({ x, y, text, color, life: 1 });
    }

    function handlePointer(e) {
      if (finished) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      // Check topmost balloon first
      for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        const dx = px - b.x;
        const dy = py - b.y;
        if (dx * dx + dy * dy <= (b.rad + 14) * (b.rad + 14)) {
          b.hp--;
          b.hitFlash = 0.25;
          if (b.hp > 0) {
            Sound.pop(0.9 + (b.maxHp - b.hp) * 0.15);
            addBurst(px, py, '#FFD34D', 6);
            addFloatText(b.x, b.y - 10, `${b.hp} more!`, '#7C65E8');
            return;
          }
          balloons.splice(i, 1);
          if (b.kind === 'gold') {
            score += 3;
            Sound.goldPop();
            addBurst(b.x, b.y, '#FFD34D', 18);
            addFloatText(b.x, b.y, '+3 ⭐', '#C98200');
          } else if (b.kind === 'bubble') {
            score += 2;
            Sound.pop(1.3);
            addBurst(b.x, b.y, '#8CE0FA', 14);
            addFloatText(b.x, b.y, '+2 POP!', '#1E82C4');
            // Split into 3 tiny bonus mini bubbles!
            for (let k = -1; k <= 1; k++) {
              spawnBalloon({
                id: nextId++,
                kind: 'mini',
                color: '#7CE3FA',
                x: Math.max(24, Math.min(W - 24, b.x + k * 42)),
                y: Math.max(50, b.y - 10),
                rad: 18,
                speed: 75 + Math.abs(k) * 15,
                wobble: Math.random() * 6,
                hp: 1,
                maxHp: 1,
                hitFlash: 0,
                vx: k * 34
              });
            }
          } else if (b.kind === 'pinata') {
            score += 5;
            Sound.fanfare();
            addBurst(b.x, b.y, '#FFD34D', 14);
            addBurst(b.x, b.y, '#E03A52', 12);
            addFloatText(b.x, b.y, '+5 PIÑATA!', '#E03A52');
          } else if (b.kind === 'pillow') {
            score = Math.max(0, score - 1);
            Sound.boing();
            addBurst(b.x, b.y, '#C9C0DC', 10);
            addFloatText(b.x, b.y, 'Boing! -1', '#6E5A94');
          } else {
            score += 1;
            Sound.pop(1 + Math.random() * 0.25);
            addBurst(b.x, b.y, b.color, 11);
            addFloatText(b.x, b.y, '+1', b.color);
          }
          const scoreEl = document.getElementById('bal-score');
          if (scoreEl) scoreEl.textContent = score;
          return;
        }
      }
      // Friendly miss ripple
      addBurst(px, py, '#FFD34D', 4);
    }

    canvas.addEventListener('pointerdown', handlePointer);

    function drawBg() {
      const light = isLightTheme();
      // Subtle sunny Big Top tent stripes
      const stripeCount = 10;
      const sw = W / stripeCount;
      for (let i = 0; i < stripeCount; i++) {
        ctx.fillStyle = light
          ? (i % 2 === 0 ? '#FFF9EE' : '#FFEFE2')
          : (i % 2 === 0 ? '#241F31' : '#2C253B');
        ctx.fillRect(i * sw, 0, sw + 1, H);
      }
      // Soft floor arch
      ctx.fillStyle = light ? 'rgba(255, 211, 77, 0.16)' : 'rgba(255, 211, 77, 0.08)';
      ctx.beginPath();
      ctx.ellipse(W / 2, H + 12, W * 0.65, 58, 0, Math.PI, 0);
      ctx.fill();
    }

    function drawBalloon(b) {
      ctx.save();
      const sway = Math.sin(b.wobble) * 5;
      ctx.translate(b.x + sway, b.y);
      if (b.hitFlash > 0) {
        ctx.scale(1.12, 0.9);
      }

      // String
      if (b.kind !== 'pillow' && b.kind !== 'mini') {
        ctx.beginPath();
        ctx.moveTo(0, b.rad * 1.05);
        ctx.quadraticCurveTo(Math.sin(b.wobble * 1.5) * 6, b.rad * 1.45, 0, b.rad * 1.85);
        ctx.strokeStyle = isLightTheme() ? 'rgba(70,50,50,0.35)' : 'rgba(255,255,255,0.4)';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (b.kind === 'pillow') {
        // Sleepy soft cloud cushion
        ctx.fillStyle = b.color;
        ctx.strokeStyle = '#7E7299';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.roundRect(-b.rad * 0.95, -b.rad * 0.72, b.rad * 1.9, b.rad * 1.44, 16);
        ctx.fill();
        ctx.stroke();
        ctx.font = 'bold 18px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('💤', 0, 1);
      } else {
        // Balloon body
        ctx.beginPath();
        ctx.ellipse(0, 0, b.rad * 0.92, b.rad * 1.05, 0, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.lineWidth = b.kind === 'gold' || b.kind === 'pinata' ? 3 : 2;
        ctx.strokeStyle = b.kind === 'gold' ? '#B87200' : b.kind === 'pinata' ? '#5137B5' : 'rgba(0,0,0,0.22)';
        ctx.stroke();

        // Highlight shine
        ctx.beginPath();
        ctx.ellipse(-b.rad * 0.3, -b.rad * 0.34, b.rad * 0.2, b.rad * 0.34, -0.5, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fill();

        // Center icon
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        if (b.kind === 'gold') {
          ctx.font = '20px sans-serif';
          ctx.fillText('⭐', 0, 2);
        } else if (b.kind === 'bubble') {
          ctx.font = '20px sans-serif';
          ctx.fillText('🫧', 0, 2);
        } else if (b.kind === 'pinata') {
          ctx.font = '20px sans-serif';
          ctx.fillText('🎊', 0, -2);
          ctx.font = 'bold 12px sans-serif';
          ctx.fillStyle = '#FFFFFF';
          ctx.fillText(b.hp, 0, 15);
        } else if (b.kind === 'mini') {
          ctx.font = '14px sans-serif';
          ctx.fillText('✨', 0, 1);
        }
      }
      ctx.restore();
    }

    const onTheme = () => { if (!finished) drawBg(); };
    const onResize = () => { if (!finished) resize(); };
    window.addEventListener('themechange', onTheme);
    window.addEventListener('resize', onResize);
    canvasThemeCleanup = () => {
      window.removeEventListener('themechange', onTheme);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointerdown', handlePointer);
    };

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      timeLeft = Math.max(0, timeLeft - dt);

      const timeEl = document.getElementById('bal-time');
      if (timeEl) timeEl.textContent = timeLeft.toFixed(1);

      spawnAcc += dt;
      if (spawnAcc > 0.5 && balloons.length < 10) {
        spawnAcc = 0;
        spawnBalloon();
      }

      drawBg();

      for (let i = balloons.length - 1; i >= 0; i--) {
        const b = balloons[i];
        b.y -= b.speed * dt;
        b.x += b.vx * dt;
        b.wobble += dt * 3.4;
        if (b.hitFlash > 0) b.hitFlash -= dt;
        if (b.x < b.rad + 8 || b.x > W - b.rad - 8) b.vx *= -1;
        if (b.y < -b.rad * 2) { balloons.splice(i, 1); continue; }
        drawBalloon(b);
      }

      pops = pops.filter(p => p.life > 0.04);
      for (const p of pops) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 180 * dt;
        p.life -= dt * 2.1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      floatTexts = floatTexts.filter(f => f.life > 0.05);
      for (const f of floatTexts) {
        f.y -= 48 * dt;
        f.life -= dt * 1.4;
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life);
        ctx.font = '900 16px ui-rounded, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      if (timeLeft <= 0) {
        finished = true;
        Sound.fanfare();
        Confetti.burst(35, 0.5);
        addTimeout(() => {
          state.roundScores.push({ playerId: player.id, raw: score, note: `${score} pts` });
          state.turnIndex++;
          startBalloonRound();
        }, 700);
        return;
      }
      activeRaf = requestAnimationFrame(loop);
    }

    activeRaf = requestAnimationFrame(loop);
  }

  // ---------------------------------------------------------------------------
  // MINIGAME 2: RING TOSS RALLY (Interactive Physics Canvas)
  // ---------------------------------------------------------------------------
  function startRingTossRound() {
    if (state.turnIndex >= state.players.length) {
      awardStandardPlacementStars('ringtoss');
      renderRoundResults('🎯', 'Ring Toss Rally');
      return;
    }
    const player = state.players[state.turnIndex];
    if (player.isBot) {
      runBotRingTossTurn(player);
      return;
    }
    showPassScreen(
      player,
      `${escapeHtml(player.name)}'s Turn!`,
      `Toss 5 friendly circus rings onto moving pegs! 🎯`,
      `Grab the Rings!`,
      () => playRingTossTurn(player)
    );
  }

  function runBotRingTossTurn(player) {
    clearAllLoops();
    const ch = getChar(player.charId);
    const hits = 2 + Math.floor(Math.random() * 4);
    const score = hits * 30 + (hits >= 4 ? 25 : 0);
    root.innerHTML = `
      <div class="max-w-md mx-auto pt-8 anim-pop">
        <div class="rounded-3xl bg-[var(--card)] border-2 border-[var(--border)] p-6 text-center shadow-lg space-y-4">
          <div class="w-24 h-24 mx-auto anim-cheer">${ch.svg}</div>
          <h2 class="text-xl font-black">${escapeHtml(player.name)} is tossing rings!</h2>
          <p class="text-sm text-[var(--muted-foreground)]">"Ooh, right on the rubber duck!"</p>
          <div class="text-lg font-black text-[#21B59B]" id="bot-ring-res">Aiming... 🎯</div>
        </div>
      </div>
    `;
    addTimeout(() => {
      const el = document.getElementById('bot-ring-res');
      if (el) el.textContent = `${hits}/5 rings landed — ${score} pts!`;
      Sound.ringScore(hits);
    }, 850);
    addTimeout(() => {
      state.roundScores.push({ playerId: player.id, raw: score, note: `${hits}/5 hits (${score} pts)` });
      state.turnIndex++;
      startRingTossRound();
    }, 1500);
  }

  function playRingTossTurn(player) {
    clearAllLoops();
    state.screen = 'game_ringtoss';
    const ch = getChar(player.charId);
    const TOTAL_RINGS = 5;

    root.innerHTML = `
      <div class="space-y-3 anim-pop">
        <div class="rounded-2xl bg-[var(--card)] border border-[var(--border)] px-4 py-2.5 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2 min-w-0">
            <div class="w-9 h-9 shrink-0">${ch.svg}</div>
            <div class="min-w-0">
              <div class="text-xs text-[var(--muted-foreground)] font-bold">Ring Toss Rally</div>
              <div class="text-sm font-black truncate">${escapeHtml(player.name)}</div>
            </div>
          </div>
          <div class="flex items-center gap-4">
            <div class="text-center">
              <div class="text-xs text-[var(--muted-foreground)] font-bold">Rings Left</div>
              <div id="rt-rings" class="text-lg font-black tabular-nums text-[#E03A52]">${'⭕'.repeat(TOTAL_RINGS)}</div>
            </div>
            <div class="text-center">
              <div class="text-xs text-[var(--muted-foreground)] font-bold">Score</div>
              <div id="rt-score" class="text-lg font-black tabular-nums text-[#199E89]">0</div>
            </div>
          </div>
        </div>

        <div class="relative rounded-3xl overflow-hidden border-2 border-[var(--border)] shadow-lg bg-[var(--card)]">
          <canvas id="ring-canvas" class="w-full block touch-none select-none cursor-crosshair" style="height: 380px;"></canvas>
        </div>

        <p class="text-center text-xs font-bold text-[var(--muted-foreground)]">
          Move or drag anywhere on the tent stage to aim the dotted rainbow arc, then click / lift to toss!
        </p>
      </div>
    `;

    const canvas = document.getElementById('ring-canvas');
    const ctx = canvas.getContext('2d');
    let W = 600, H = 380;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = Math.max(280, rect.width);
      H = 380;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();

    let ringsLeft = TOTAL_RINGS;
    let score = 0;
    let hits = 0;
    let streak = 0;
    let aim = { x: W / 2, y: H * 0.45 };
    let flyingRing = null;
    let landedRings = [];
    let sparkles = [];
    let floatTexts = [];
    let phase = 0;
    let lastTs = performance.now();
    let done = false;

    const pegs = [
      { row: 0, baseFrac: 0.22, y: 112, emoji: '🍰', pts: 40, color: '#F28FB8', label: '40' },
      { row: 0, baseFrac: 0.50, y: 102, emoji: '🎪', pts: 50, color: '#E03A52', label: '50' },
      { row: 0, baseFrac: 0.78, y: 112, emoji: '⭐', pts: 35, color: '#2D68B8', label: '35' },
      { row: 1, baseFrac: 0.28, y: 218, emoji: '🦆', pts: 20, color: '#3DA8E8', label: '20' },
      { row: 1, baseFrac: 0.52, y: 224, emoji: '🧁', pts: 25, color: '#2EC4AC', label: '25' },
      { row: 1, baseFrac: 0.75, y: 218, emoji: '🎀', pts: 25, color: '#9B82F3', label: '25' }
    ];

    function getPegPos(peg) {
      const amp = peg.row === 0 ? Math.min(72, W * 0.12) : Math.min(52, W * 0.09);
      const speed = peg.row === 0 ? 1.45 : -1.1;
      const x = peg.baseFrac * W + Math.sin(phase * speed) * amp;
      return { x: Math.max(42, Math.min(W - 42, x)), y: peg.y };
    }

    function updateAim(e) {
      const rect = canvas.getBoundingClientRect();
      aim.x = Math.max(30, Math.min(W - 30, e.clientX - rect.left));
      aim.y = Math.max(60, Math.min(H - 110, e.clientY - rect.top));
    }

    function toss() {
      if (flyingRing || ringsLeft <= 0 || done) return;
      Sound.toss();
      ringsLeft--;
      const rEl = document.getElementById('rt-rings');
      if (rEl) rEl.textContent = ringsLeft > 0 ? '⭕'.repeat(ringsLeft) : '—';
      flyingRing = {
        sx: W / 2,
        sy: H - 28,
        tx: aim.x,
        ty: aim.y,
        t: 0,
        dur: 0.56
      };
    }

    function onMove(e) { updateAim(e); }
    function onDown(e) { e.preventDefault(); updateAim(e); }
    function onUp(e) { e.preventDefault(); updateAim(e); toss(); }

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointerup', onUp);

    function spawnSparkles(x, y, color, n = 14) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const s = 50 + Math.random() * 120;
        sparkles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 30, color, r: 3 + Math.random() * 3, life: 1 });
      }
    }

    function drawStage() {
      const light = isLightTheme();
      // Sky backdrop
      const grad = ctx.createLinearGradient(0, 0, 0, H);
      if (light) {
        grad.addColorStop(0, '#FFF5E1');
        grad.addColorStop(0.55, '#FFECD1');
        grad.addColorStop(1, '#F2D5B3');
      } else {
        grad.addColorStop(0, '#231E33');
        grad.addColorStop(0.6, '#2E2540');
        grad.addColorStop(1, '#3D2F45');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Perspective wooden carnival table planks
      ctx.fillStyle = light ? '#E8C39E' : '#4A3649';
      ctx.beginPath();
      ctx.moveTo(0, 88);
      ctx.lineTo(W, 88);
      ctx.lineTo(W, H);
      ctx.lineTo(0, H);
      ctx.fill();

      // Divider stripes for rows
      ctx.strokeStyle = light ? 'rgba(130, 82, 40, 0.22)' : 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 170); ctx.lineTo(W, 170);
      ctx.moveTo(0, 290); ctx.lineTo(W, 290);
      ctx.stroke();

      // Toss line banner
      ctx.fillStyle = '#E03A52';
      ctx.fillRect(0, H - 56, W, 6);
    }

    const onTheme = () => { if (!done) drawStage(); };
    const onResize = () => { if (!done) { resize(); aim.x = Math.min(aim.x, W - 30); } };
    window.addEventListener('themechange', onTheme);
    window.addEventListener('resize', onResize);
    canvasThemeCleanup = () => {
      window.removeEventListener('themechange', onTheme);
      window.removeEventListener('resize', onResize);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
    };

    function loop(now) {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      phase += dt;

      drawStage();

      // Draw pegs
      pegs.forEach(peg => {
        const pos = getPegPos(peg);
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath();
        ctx.ellipse(pos.x, pos.y + 18, 22, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        // Pedestal disc
        ctx.fillStyle = peg.color;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Emoji
        ctx.font = '24px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(peg.emoji, pos.x, pos.y + 1);

        // Point badge
        ctx.fillStyle = '#2B2120';
        ctx.beginPath();
        ctx.roundRect(pos.x - 19, pos.y + 19, 38, 18, 9);
        ctx.fill();
        ctx.font = 'bold 12px ui-rounded, sans-serif';
        ctx.fillStyle = '#FFD34D';
        ctx.fillText(`+${peg.pts}`, pos.x, pos.y + 28.5);
      });

      // Draw landed rings fading softly
      landedRings = landedRings.filter(r => r.life > 0.05);
      for (const r of landedRings) {
        r.life -= dt * 0.55;
        ctx.save();
        ctx.globalAlpha = Math.max(0, r.life);
        ctx.strokeStyle = r.hit ? '#FFD34D' : '#999';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(r.x, r.y, 26, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Aim dotted arc preview
      if (!flyingRing && ringsLeft > 0) {
        const sx = W / 2, sy = H - 28;
        for (let i = 1; i <= 9; i++) {
          const t = i / 10;
          const x = sx + (aim.x - sx) * t;
          const arcH = Math.max(70, (sy - aim.y) * 0.55);
          const y = sy + (aim.y - sy) * t - Math.sin(t * Math.PI) * arcH;
          ctx.beginPath();
          ctx.arc(x, y, 4.2, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 === 0 ? '#FFD34D' : '#E03A52';
          ctx.fill();
        }
        // Landing ring reticle
        ctx.strokeStyle = '#FFD34D';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.ellipse(aim.x, aim.y, 26, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Ready ring in hand
        ctx.strokeStyle = '#E03A52';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 28, 12, 0, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Flying ring physics
      if (flyingRing) {
        flyingRing.t += dt / flyingRing.dur;
        const t = Math.min(1, flyingRing.t);
        const x = flyingRing.sx + (flyingRing.tx - flyingRing.sx) * t;
        const arcH = Math.max(95, (flyingRing.sy - flyingRing.ty) * 0.6);
        const y = flyingRing.sy + (flyingRing.ty - flyingRing.sy) * t - Math.sin(t * Math.PI) * arcH;
        const scale = 1.15 - 0.35 * t;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);
        ctx.strokeStyle = '#FFD34D';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.ellipse(0, 0, 32, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#E03A52';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 32, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (t >= 1) {
          // Check landing hit!
          let bestPeg = null, bestDist = 999;
          for (const peg of pegs) {
            const p = getPegPos(peg);
            const d = Math.hypot(flyingRing.tx - p.x, flyingRing.ty - p.y);
            if (d < 44 && d < bestDist) { bestDist = d; bestPeg = { peg, pos: p }; }
          }
          if (bestPeg) {
            streak++;
            hits++;
            const bonus = streak >= 2 ? (streak - 1) * 10 : 0;
            const gained = bestPeg.peg.pts + bonus;
            score += gained;
            Sound.ringScore(streak);
            spawnSparkles(bestPeg.pos.x, bestPeg.pos.y, '#FFD34D', 18);
            floatTexts.push({ x: bestPeg.pos.x, y: bestPeg.pos.y - 24, text: streak >= 2 ? `+${gained} (${streak}x!)` : `+${gained}!`, color: '#199E89', life: 1 });
            landedRings.push({ x: bestPeg.pos.x, y: bestPeg.pos.y + 4, hit: true, life: 1.4 });
          } else {
            streak = 0;
            Sound.boing();
            floatTexts.push({ x: flyingRing.tx, y: flyingRing.ty - 16, text: 'So close!', color: '#E03A52', life: 1 });
            landedRings.push({ x: flyingRing.tx, y: flyingRing.ty, hit: false, life: 1.1 });
          }
          const scoreEl = document.getElementById('rt-score');
          if (scoreEl) scoreEl.textContent = score;
          flyingRing = null;

          if (ringsLeft === 0) {
            done = true;
            addTimeout(() => {
              Sound.fanfare();
              Confetti.burst(35, 0.45);
              addTimeout(() => {
                state.roundScores.push({ playerId: player.id, raw: score, note: `${hits}/5 hits (${score} pts)` });
                state.turnIndex++;
                startRingTossRound();
              }, 750);
            }, 350);
          }
        }
      }

      // Sparkles & floating labels
      sparkles = sparkles.filter(s => s.life > 0.04);
      for (const s of sparkles) {
        s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 210 * dt; s.life -= dt * 1.8;
        ctx.save();
        ctx.globalAlpha = Math.max(0, s.life);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      floatTexts = floatTexts.filter(f => f.life > 0.04);
      for (const f of floatTexts) {
        f.y -= 36 * dt; f.life -= dt * 1.1;
        ctx.save();
        ctx.globalAlpha = Math.max(0, f.life);
        ctx.font = '900 17px ui-rounded, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
        ctx.restore();
      }

      if (!done || sparkles.length > 0 || floatTexts.length > 0) {
        activeRaf = requestAnimationFrame(loop);
      }
    }

    activeRaf = requestAnimationFrame(loop);
  }

  // ---------------------------------------------------------------------------
  // MINIGAME 3: CAINE'S MUSICAL BELLS (Friendly Simon Says)
  // ---------------------------------------------------------------------------
  const BELLS = [
    { id: 0, label: 'Drum', emoji: '🥁', key: '1', bg: '#E03A52', border: '#A31B31' },
    { id: 1, label: 'Trumpet', emoji: '🎺', key: '2', bg: '#F2A900', border: '#B57600' },
    { id: 2, label: 'Xylo', emoji: '🎶', key: '3', bg: '#21B59B', border: '#0E7563' },
    { id: 3, label: 'Bell', emoji: '🔔', key: '4', bg: '#2596D8', border: '#145E8C' }
  ];

  function startMemoryRound() {
    if (state.turnIndex >= state.players.length) {
      awardStandardPlacementStars('memory');
      renderRoundResults('🔔', "Caine's Musical Bells");
      return;
    }
    const player = state.players[state.turnIndex];
    if (player.isBot) {
      runBotMemoryTurn(player);
      return;
    }
    showPassScreen(
      player,
      `${escapeHtml(player.name)}'s Turn!`,
      `Watch Caine's colorful musical tune, then play it back! 🔔`,
      `Let's Jam!`,
      () => playMemoryTurn(player)
    );
  }

  function runBotMemoryTurn(player) {
    clearAllLoops();
    const ch = getChar(player.charId);
    const level = 2 + Math.floor(Math.random() * 4);
    root.innerHTML = `
      <div class="max-w-md mx-auto pt-8 anim-pop">
        <div class="rounded-3xl bg-[var(--card)] border-2 border-[var(--border)] p-6 text-center shadow-lg space-y-4">
          <div class="w-24 h-24 mx-auto anim-cheer">${ch.svg}</div>
          <h2 class="text-xl font-black">${escapeHtml(player.name)} is ringing bells!</h2>
          <div class="text-lg font-black text-[#F2A900]" id="bot-mem-res">Listening to Caine... 🎵</div>
        </div>
      </div>
    `;
    addTimeout(() => {
      const el = document.getElementById('bot-mem-res');
      if (el) el.textContent = `Nailed ${level} notes! 🎶`;
      Sound.bell(level % 4);
    }, 850);
    addTimeout(() => {
      state.roundScores.push({ playerId: player.id, raw: level, note: `${level}-note tune` });
      state.turnIndex++;
      startMemoryRound();
    }, 1500);
  }

  function playMemoryTurn(player) {
    clearAllLoops();
    state.screen = 'game_memory';
    const ch = getChar(player.charId);

    root.innerHTML = `
      <div class="max-w-lg mx-auto space-y-4 anim-pop">
        <div class="rounded-2xl bg-[var(--card)] border border-[var(--border)] px-4 py-2.5 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2">
            <div class="w-9 h-9">${ch.svg}</div>
            <div>
              <div class="text-xs text-[var(--muted-foreground)] font-bold">Musical Bells</div>
              <div class="text-sm font-black">${escapeHtml(player.name)}</div>
            </div>
          </div>
          <div class="text-right">
            <div class="text-xs text-[var(--muted-foreground)] font-bold">Best Tune</div>
            <div id="mem-score" class="text-lg font-black text-[#C98200] tabular-nums">0 notes</div>
          </div>
        </div>

        <div class="rounded-3xl bg-[var(--card)] border-2 border-[var(--border)] p-5 shadow-lg space-y-4 text-center">
          <div class="flex items-center justify-center gap-3">
            <div class="w-11 h-11 shrink-0">${CAINE_SVG}</div>
            <div id="mem-status" class="text-base font-black text-[var(--foreground)]">Get ready to listen! 🎵</div>
          </div>

          <div class="grid grid-cols-2 gap-3.5 max-w-sm mx-auto">
            ${BELLS.map(b => `
              <button id="bell-pad-${b.id}" disabled
                class="bell-pad rounded-3xl h-32 sm:h-36 flex flex-col items-center justify-center gap-1 text-white font-black shadow-lg"
                style="background:${b.bg}; border:3px solid ${b.border}; box-shadow:0 6px 0 ${b.border};">
                <span class="text-4xl">${b.emoji}</span>
                <span class="text-sm">${b.label}</span>
                <span class="text-xs opacity-80">[${b.key}]</span>
              </button>
            `).join('')}
          </div>

          <div id="mem-dots" class="flex items-center justify-center gap-1.5 min-h-[16px]"></div>
        </div>
      </div>
    `;

    let seq = [];
    let inputIdx = 0;
    let accepting = false;
    let bestCleared = 0;

    function setPadsEnabled(en) {
      BELLS.forEach(b => {
        const el = document.getElementById(`bell-pad-${b.id}`);
        if (el) el.disabled = !en;
      });
    }

    function flashPad(id, dur = 340) {
      const el = document.getElementById(`bell-pad-${id}`);
      if (!el) return;
      el.classList.add('pad-active');
      Sound.bell(id);
      addTimeout(() => el.classList.remove('pad-active'), dur);
    }

    function renderDots() {
      const d = document.getElementById('mem-dots');
      if (!d) return;
      d.innerHTML = seq.map((_, i) => `
        <span class="w-3 h-3 rounded-full transition-colors ${i < inputIdx ? 'bg-[#21B59B]' : 'bg-[var(--border)]'}"></span>
      `).join('');
    }

    function nextSequenceStep() {
      accepting = false;
      setPadsEnabled(false);
      inputIdx = 0;
      seq.push(Math.floor(Math.random() * 4));
      if (seq.length === 1) seq.push(Math.floor(Math.random() * 4)); // start at length 2!
      const status = document.getElementById('mem-status');
      if (status) status.textContent = `Caine is playing (${seq.length} notes)...`;
      renderDots();

      const stepMs = Math.max(380, 620 - seq.length * 24);
      seq.forEach((padId, i) => {
        addTimeout(() => flashPad(padId, stepMs * 0.62), 480 + i * stepMs);
      });
      addTimeout(() => {
        accepting = true;
        setPadsEnabled(true);
        const st = document.getElementById('mem-status');
        if (st) st.textContent = `Your turn! Repeat ${seq.length} notes!`;
      }, 520 + seq.length * stepMs);
    }

    function pressPad(id) {
      if (!accepting) return;
      flashPad(id, 220);
      if (id === seq[inputIdx]) {
        inputIdx++;
        renderDots();
        if (inputIdx === seq.length) {
          accepting = false;
          setPadsEnabled(false);
          bestCleared = seq.length;
          const sc = document.getElementById('mem-score');
          if (sc) sc.textContent = `${bestCleared} notes`;
          const st = document.getElementById('mem-status');
          if (st) st.textContent = `WOOHOO! Perfect harmony! ✨`;
          if (bestCleared >= 8) {
            Sound.fanfare();
            Confetti.burst(40, 0.45);
            addTimeout(() => finishTurn(), 900);
          } else {
            addTimeout(nextSequenceStep, 900);
          }
        }
      } else {
        accepting = false;
        setPadsEnabled(false);
        Sound.honk();
        const st = document.getElementById('mem-status');
        if (st) st.textContent = `Ooh, jazzy remix! Score: ${bestCleared} notes! 🎷`;
        addTimeout(finishTurn, 1200);
      }
    }

    function finishTurn() {
      state.roundScores.push({ playerId: player.id, raw: bestCleared, note: `${bestCleared}-note tune` });
      state.turnIndex++;
      startMemoryRound();
    }

    BELLS.forEach(b => {
      const el = document.getElementById(`bell-pad-${b.id}`);
      if (el) el.addEventListener('pointerdown', (e) => { e.preventDefault(); pressPad(b.id); });
    });

    const onKey = (e) => {
      const map = { '1': 0, '2': 1, '3': 2, '4': 3, q: 0, w: 1, a: 2, s: 3 };
      if (map[e.key.toLowerCase()] !== undefined) pressPad(map[e.key.toLowerCase()]);
    };
    window.addEventListener('keydown', onKey);
    canvasThemeCleanup = () => window.removeEventListener('keydown', onKey);

    addTimeout(nextSequenceStep, 450);
  }

  // ---------------------------------------------------------------------------
  // MINIGAME 4: GUESS THE CIRCUS VIBE (Wholesome Friendship Match!)
  // ---------------------------------------------------------------------------
  function pickVibePrompt() {
    let available = VIBE_PROMPTS.filter((_, i) => !state.lastUsedVibes.includes(i));
    if (available.length === 0) { state.lastUsedVibes = []; available = VIBE_PROMPTS; }
    const idx = VIBE_PROMPTS.indexOf(available[Math.floor(Math.random() * available.length)]);
    state.lastUsedVibes.push(idx);
    return VIBE_PROMPTS[idx];
  }

  function startVibeRound() {
    const prompt = pickVibePrompt();
    const spotlight = state.players[(state.currentRound + state.players.length - 1) % state.players.length];
    const guessers = state.players.filter(p => p.id !== spotlight.id);

    state.vibe = {
      prompt,
      spotlight,
      guessers,
      guesserIdx: 0,
      secretChoice: null,
      guesses: {} // playerId -> optIdx
    };

    if (spotlight.isBot) {
      state.vibe.secretChoice = Math.floor(Math.random() * 4);
      nextVibeGuesser();
    } else {
      showPassScreen(
        spotlight,
        `Spotlight: ${escapeHtml(spotlight.name)}!`,
        `Everyone else look away for a second while ${escapeHtml(spotlight.name)} picks their secret answer! 💖`,
        `I'm ${escapeHtml(spotlight.name)} — Peek Question!`,
        () => renderVibeSpotlightPick()
      );
    }
  }

  function renderVibeSpotlightPick() {
    clearAllLoops();
    state.screen = 'game_vibe';
    const { prompt, spotlight } = state.vibe;
    const ch = getChar(spotlight.charId);
    const qText = prompt.q.replace('{name}', escapeHtml(spotlight.name));

    root.innerHTML = `
      <div class="max-w-xl mx-auto space-y-4 anim-pop">
        <div class="rounded-3xl bg-[var(--card)] border-2 border-[#E86CA0]/60 p-5 sm:p-6 shadow-lg space-y-4">
          <div class="flex items-center gap-3">
            <div class="w-14 h-14 shrink-0">${ch.svg}</div>
            <div>
              <span class="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-[#E86CA0]/15 text-[#D14782]">SECRET PICK</span>
              <h2 class="text-lg sm:text-xl font-black text-[var(--foreground)] mt-1">${qText}</h2>
            </div>
          </div>
          <p class="text-xs text-[var(--muted-foreground)] font-bold">Pick YOUR real answer! Friends will try to guess it next.</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${prompt.opts.map((opt, idx) => `
              <button onclick="app.submitVibeSecret(${idx})" class="btn-circus text-left p-4 rounded-2xl bg-[var(--background)] border-2 border-[var(--border)] hover:border-[#E86CA0] font-extrabold text-sm text-[var(--foreground)]">
                <span class="inline-flex w-6 h-6 items-center justify-center rounded-full bg-[#E86CA0]/20 text-[#D14782] text-xs mr-2">${'ABCD'[idx]}</span>
                ${escapeHtml(opt)}
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function submitVibeSecret(idx) {
    Sound.pop(1.2);
    state.vibe.secretChoice = idx;
    nextVibeGuesser();
  }

  function nextVibeGuesser() {
    const v = state.vibe;
    if (v.guesserIdx >= v.guessers.length) {
      renderVibeReveal();
      return;
    }
    const gPlayer = v.guessers[v.guesserIdx];
    if (gPlayer.isBot) {
      // Friendly smart bot (45% chance to match!)
      v.guesses[gPlayer.id] = Math.random() < 0.45 ? v.secretChoice : Math.floor(Math.random() * 4);
      v.guesserIdx++;
      nextVibeGuesser();
      return;
    }
    showPassScreen(
      gPlayer,
      `Pass to ${escapeHtml(gPlayer.name)}!`,
      `Guess what ${escapeHtml(v.spotlight.name)} secretly picked!`,
      `I'm Ready to Guess!`,
      () => renderVibeGuessScreen(gPlayer)
    );
  }

  function renderVibeGuessScreen(gPlayer) {
    clearAllLoops();
    const { prompt, spotlight } = state.vibe;
    const gCh = getChar(gPlayer.charId);
    const sCh = getChar(spotlight.charId);
    const qText = prompt.q.replace('{name}', escapeHtml(spotlight.name));

    root.innerHTML = `
      <div class="max-w-xl mx-auto space-y-4 anim-pop">
        <div class="rounded-3xl bg-[var(--card)] border-2 p-5 sm:p-6 shadow-lg space-y-4" style="border-color:${gCh.color}77;">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <div class="w-10 h-10">${gCh.svg}</div>
              <span class="text-sm font-black">${escapeHtml(gPlayer.name)}'s Guess</span>
            </div>
            <div class="flex items-center gap-1.5 text-xs font-bold text-[var(--muted-foreground)]">
              <div class="w-7 h-7">${sCh.svg}</div>
              <span>About ${escapeHtml(spotlight.name)}</span>
            </div>
          </div>

          <h2 class="text-lg sm:text-xl font-black text-[var(--foreground)]">${qText}</h2>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            ${prompt.opts.map((opt, idx) => `
              <button onclick="app.submitVibeGuess('${gPlayer.id}', ${idx})" class="btn-circus text-left p-4 rounded-2xl bg-[var(--background)] border-2 border-[var(--border)] hover:border-[#21B59B] font-extrabold text-sm text-[var(--foreground)]">
                <span class="inline-flex w-6 h-6 items-center justify-center rounded-full bg-[#21B59B]/20 text-[#199E89] text-xs mr-2">${'ABCD'[idx]}</span>
                ${escapeHtml(opt)}
              </button>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function submitVibeGuess(pid, idx) {
    Sound.pop(1.1);
    state.vibe.guesses[pid] = idx;
    state.vibe.guesserIdx++;
    nextVibeGuesser();
  }

  function renderVibeReveal() {
    clearAllLoops();
    const { prompt, spotlight, guessers, secretChoice, guesses } = state.vibe;
    const sCh = getChar(spotlight.charId);
    const qText = prompt.q.replace('{name}', escapeHtml(spotlight.name));

    let matchCount = 0;
    state.roundScores = [];
    guessers.forEach(p => {
      const matched = guesses[p.id] === secretChoice;
      const earned = matched ? 2 : 1; // Friendly +1 participation!
      if (matched) matchCount++;
      p.stars += earned;
      p.rawTotal += earned * 10;
      if (matched) state.statWins[p.id].push('vibe');
      state.roundScores.push({
        playerId: p.id,
        raw: matched ? 2 : 0,
        starsEarned: earned,
        isWinner: matched,
        note: matched ? 'Matched! 💖' : 'Great guess!'
      });
    });

    const spotStars = Math.max(1, matchCount);
    spotlight.stars += spotStars;
    spotlight.rawTotal += spotStars * 10;
    if (matchCount > 0) state.statWins[spotlight.id].push('vibe');
    state.roundScores.unshift({
      playerId: spotlight.id,
      raw: matchCount,
      starsEarned: spotStars,
      isWinner: matchCount > 0,
      note: matchCount > 0 ? `Spotlight! ${matchCount} matched` : 'Thanks for sharing!'
    });

    Sound.fanfare();
    Confetti.burst(matchCount > 0 ? 55 : 25, 0.35);

    root.innerHTML = `
      <div class="max-w-xl mx-auto space-y-4 anim-pop">
        <div class="rounded-3xl bg-[var(--card)] border-2 border-[#FFD34D] p-5 sm:p-6 shadow-xl space-y-4 text-center">
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FFD34D]/25 text-xs font-black">💖 THE BIG VIBE REVEAL!</div>
          <h2 class="text-lg sm:text-xl font-black text-[var(--foreground)]">${qText}</h2>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
            ${prompt.opts.map((opt, idx) => {
              const isTrue = idx === secretChoice;
              const voters = guessers.filter(g => guesses[g.id] === idx);
              return `
                <div class="rounded-2xl p-3.5 border-2 ${isTrue ? 'bg-[#FFD34D]/20 border-[#E5A700] shadow-md' : 'bg-[var(--background)] border-[var(--border)]'}">
                  <div class="flex items-start justify-between gap-2">
                    <span class="font-extrabold text-sm text-[var(--foreground)]">${escapeHtml(opt)}</span>
                    ${isTrue ? `<span class="w-7 h-7 shrink-0" title="${escapeHtml(spotlight.name)}'s pick!">${sCh.svg}</span>` : ''}
                  </div>
                  ${isTrue ? `<div class="text-xs font-black text-[#B87200] mt-1">★ ${escapeHtml(spotlight.name)}'s Pick!</div>` : ''}
                  <div class="flex flex-wrap items-center gap-1.5 mt-2 min-h-[26px]">
                    ${voters.map(v => {
                      const vc = getChar(v.charId);
                      return `
                        <span class="inline-flex items-center gap-1 pl-0.5 pr-2 py-0.5 rounded-full text-xs font-extrabold border ${isTrue ? 'bg-[#21B59B]/20 border-[#21B59B]' : 'bg-[var(--card)] border-[var(--border)]'}">
                          <span class="w-5 h-5">${vc.svg}</span>
                          ${escapeHtml(v.name)}
                        </span>
                      `;
                    }).join('')}
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <button onclick="app.finishCurrentRoundResults('💖', 'Guess the Circus Vibe')" class="btn-circus btn-gold w-full py-3.5 rounded-2xl font-black text-base">
            See Stars Awarded! ⭐
          </button>
        </div>
      </div>
    `;
  }

  function finishCurrentRoundResults(emoji, label) {
    renderRoundResults(emoji, label, true);
  }

  // ---------------------------------------------------------------------------
  // MINIGAME 5: SILLY CIRCUS CHARADES (Group Laugh-Out-Loud Round!)
  // ---------------------------------------------------------------------------
  function pickCharadesPrompt() {
    let available = CHARADES_PROMPTS.filter((_, i) => !state.lastUsedCharades.includes(i));
    if (available.length === 0) { state.lastUsedCharades = []; available = CHARADES_PROMPTS; }
    const chosen = available[Math.floor(Math.random() * available.length)];
    state.lastUsedCharades.push(CHARADES_PROMPTS.indexOf(chosen));
    return chosen;
  }

  function startCharadesRound() {
    clearAllLoops();
    const humans = state.players.filter(p => !p.isBot);
    const performer = humans.length > 0
      ? humans[(state.currentRound - 1) % humans.length]
      : state.players[0];

    state.charades = {
      performer,
      prompt: pickCharadesPrompt(),
      peeking: false,
      rerolled: false,
      timeLeft: 30,
      running: false
    };

    showPassScreen(
      performer,
      `Performer: ${escapeHtml(performer.name)}!`,
      `You're acting it out for the crew! Everyone else look away while ${escapeHtml(performer.name)} peeks at the silly prompt. 🎭`,
      `Peek Secret Prompt!`,
      () => renderCharadesStage(true)
    );
  }

  function renderCharadesStage(startPeeking = false) {
    clearAllLoops();
    state.screen = 'game_charades';
    const c = state.charades;
    c.peeking = startPeeking;
    const pCh = getChar(c.performer.charId);
    const others = state.players.filter(p => p.id !== c.performer.id);

    root.innerHTML = `
      <div class="max-w-xl mx-auto space-y-4 anim-pop">
        <div class="rounded-3xl bg-[var(--card)] border-2 border-[#7C65E8]/60 p-5 sm:p-6 shadow-xl text-center space-y-4">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 text-left">
              <div class="w-11 h-11">${pCh.svg}</div>
              <div>
                <div class="text-xs font-extrabold text-[#7C65E8]">SILLY CHARADES</div>
                <div class="text-sm font-black">${escapeHtml(c.performer.name)} is acting!</div>
              </div>
            </div>
            <div class="px-3.5 py-1.5 rounded-2xl bg-[var(--background)] border border-[var(--border)] font-black text-xl tabular-nums text-[#E03A52]" id="ch-timer">
              ${c.timeLeft}s
            </div>
          </div>

          <div class="rounded-2xl p-5 bg-[var(--background)] border-2 border-dashed border-[#7C65E8]/60 space-y-3">
            <div id="ch-prompt-box" class="text-lg sm:text-xl font-black text-[var(--foreground)] min-h-[56px] flex items-center justify-center">
              ${c.peeking ? `"${escapeHtml(c.prompt)}"` : '🙈 Prompt Hidden — Start Acting!'}
            </div>
            <div class="flex flex-wrap items-center justify-center gap-2">
              <button onclick="app.toggleCharadesPeek()" class="btn-circus px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-[var(--card)] border border-[var(--border)]" id="ch-peek-btn">
                ${c.peeking ? 'Hide Prompt' : 'Peek Prompt'}
              </button>
              ${!c.rerolled ? `
                <button onclick="app.rerollCharades()" class="btn-circus px-3.5 py-1.5 rounded-full text-xs font-extrabold bg-[var(--card)] border border-[var(--border)]">
                  🔄 New Prompt (1 free)
                </button>
              ` : ''}
            </div>
          </div>

          <div id="ch-controls">
            ${!c.running ? `
              <button onclick="app.startCharadesTimer()" class="btn-circus btn-gold w-full py-3.5 rounded-2xl font-black text-base">
                ▶️ Hide Prompt &amp; Start 30s Timer!
              </button>
            ` : `
              <p class="text-xs font-bold text-[var(--muted-foreground)] mb-2">Tap who guessed it first (+2 ⭐ for BOTH friends!):</p>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2.5">
                ${others.map(o => {
                  const oc = getChar(o.charId);
                  return `
                    <button onclick="app.finishCharades('${o.id}')" class="btn-circus p-2.5 rounded-2xl bg-[var(--background)] border-2 border-[var(--border)] hover:border-[#21B59B] flex flex-col items-center gap-1">
                      <span class="w-10 h-10">${oc.svg}</span>
                      <span class="text-xs font-extrabold truncate max-w-full">${escapeHtml(o.name)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              <div class="flex gap-2">
                <button onclick="app.finishCharades('ALL')" class="btn-circus btn-teal flex-1 py-2.5 rounded-2xl text-xs font-black">
                  🎉 Everyone Cheered! (+1 All)
                </button>
                <button onclick="app.finishCharades('NONE')" class="btn-circus px-4 py-2.5 rounded-2xl text-xs font-extrabold bg-[var(--background)] border border-[var(--border)]">
                  Big Laugh! (+1 Actor)
                </button>
              </div>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function toggleCharadesPeek() {
    Sound.click();
    state.charades.peeking = !state.charades.peeking;
    const box = document.getElementById('ch-prompt-box');
    const btn = document.getElementById('ch-peek-btn');
    if (box) box.textContent = state.charades.peeking ? `"${state.charades.prompt}"` : '🙈 Prompt Hidden — Start Acting!';
    if (btn) btn.textContent = state.charades.peeking ? 'Hide Prompt' : 'Peek Prompt';
  }

  function rerollCharades() {
    if (state.charades.rerolled) return;
    Sound.pop(1.1);
    state.charades.rerolled = true;
    state.charades.prompt = pickCharadesPrompt();
    renderCharadesStage(true);
  }

  function startCharadesTimer() {
    Sound.pop(1.2);
    state.charades.running = true;
    state.charades.peeking = false;
    renderCharadesStage(false);
    addInterval(() => {
      if (state.screen !== 'game_charades' || !state.charades.running) return;
      state.charades.timeLeft = Math.max(0, state.charades.timeLeft - 1);
      const t = document.getElementById('ch-timer');
      if (t) t.textContent = state.charades.timeLeft + 's';
      if (state.charades.timeLeft <= 5 && state.charades.timeLeft > 0) Sound.tick();
      if (state.charades.timeLeft === 0) {
        Sound.honk();
        if (t) t.textContent = "Time! ⏰";
      }
    }, 1000);
  }

  function finishCharades(winnerId) {
    clearAllLoops();
    const { performer } = state.charades;
    state.roundScores = [];
    if (winnerId === 'ALL') {
      state.players.forEach(p => {
        p.stars += 1;
        p.rawTotal += 10;
        state.roundScores.push({ playerId: p.id, raw: 1, starsEarned: 1, isWinner: true, note: 'Group cheer!' });
      });
    } else if (winnerId === 'NONE') {
      state.players.forEach(p => {
        const isP = p.id === performer.id;
        const st = isP ? 1 : 0;
        p.stars += st;
        state.roundScores.push({ playerId: p.id, raw: st, starsEarned: st, isWinner: isP, note: isP ? 'Bravo actor!' : 'Good laughs!' });
      });
    } else {
      state.players.forEach(p => {
        const isPair = p.id === performer.id || p.id === winnerId;
        const st = isPair ? 2 : 1;
        p.stars += st;
        p.rawTotal += st * 10;
        if (isPair) state.statWins[p.id].push('charades');
        state.roundScores.push({
          playerId: p.id,
          raw: isPair ? 2 : 1,
          starsEarned: st,
          isWinner: isPair,
          note: p.id === performer.id ? 'Star Actor!' : (p.id === winnerId ? 'Fast Guesser!' : 'Fun crowd!')
        });
      });
    }
    Sound.fanfare();
    Confetti.burst(45, 0.4);
    renderRoundResults('🎭', 'Silly Circus Charades', true);
  }

  // ---------------------------------------------------------------------------
  // SCREEN: ROUND RESULTS
  // ---------------------------------------------------------------------------
  function renderRoundResults(emoji, title, starsAlreadyApplied = false) {
    clearAllLoops();
    state.screen = 'round_results';
    setHeaderStatus();
    if (!starsAlreadyApplied) {
      Sound.fanfare();
      Confetti.burst(45, 0.35);
    }

    const sorted = [...state.roundScores].sort((a, b) => (b.starsEarned - a.starsEarned) || (b.raw - a.raw));
    const isLast = state.freePlayMode || state.currentRound >= state.totalRounds;

    root.innerHTML = `
      <div class="max-w-xl mx-auto space-y-4 anim-pop">
        <div class="rounded-3xl bg-[var(--card)] border-2 border-[#FFD34D] p-5 sm:p-6 shadow-xl text-center space-y-4">
          <div class="text-3xl">${emoji}</div>
          <div>
            <h2 class="text-2xl font-black text-[var(--foreground)]">${title} Results!</h2>
            <p class="text-xs text-[var(--muted-foreground)] font-bold mt-1">Everybody earns Circus Stars for playing together! ✨</p>
          </div>

          <div class="space-y-2.5 text-left">
            ${sorted.map((entry, idx) => {
              const p = state.players.find(x => x.id === entry.playerId);
              if (!p) return '';
              const ch = getChar(p.charId);
              const badge = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '🎈';
              return `
                <div class="flex items-center gap-3 p-3 rounded-2xl border-2 ${entry.isWinner ? 'bg-[#FFD34D]/15 border-[#E5A700]' : 'bg-[var(--background)] border-[var(--border)]'}">
                  <span class="w-7 text-center text-lg">${badge}</span>
                  <div class="w-11 h-11 shrink-0">${ch.svg}</div>
                  <div class="min-w-0 flex-1">
                    <div class="font-black text-sm truncate">${escapeHtml(p.name)}</div>
                    <div class="text-xs text-[var(--muted-foreground)] font-bold">${escapeHtml(entry.note || '')}</div>
                  </div>
                  <div class="px-3 py-1.5 rounded-full bg-[var(--card)] border border-[#E5A700]/60 text-sm font-black tabular-nums text-[#C98200]">
                    +${entry.starsEarned} ⭐
                  </div>
                </div>
              `;
            }).join('')}
          </div>

          <div class="flex flex-wrap gap-2.5 justify-center pt-1">
            ${state.freePlayMode ? `
              <button onclick="app.startSingleGame('${state.currentGameId}')" class="btn-circus btn-teal px-5 py-3 rounded-2xl font-black text-sm">🔄 Play Again</button>
              <button onclick="app.confirmHome()" class="btn-circus btn-gold px-6 py-3 rounded-2xl font-black text-sm">🎪 Back to Arcade</button>
            ` : `
              <button onclick="app.nextRound()" class="btn-circus btn-gold w-full py-3.5 rounded-2xl font-black text-base">
                ${isLast ? '🏆 Reveal the Grand Finale!' : `Next Round (${state.currentRound + 1}/${state.totalRounds}) →`}
              </button>
            `}
          </div>
        </div>
      </div>
    `;
  }

  function nextRound() {
    Sound.click();
    if (state.currentRound >= state.totalRounds) {
      renderFinale();
    } else {
      state.currentRound++;
      renderRoundIntro(false);
    }
  }

  // ---------------------------------------------------------------------------
  // SCREEN: GRAND CIRCUS FINALE & WHOLESOME SUPERLATIVES
  // ---------------------------------------------------------------------------
  function getSuperlativeFor(player, rank) {
    const wins = state.statWins[player.id] || [];
    if (rank === 0) return '👑 Grand Ringmaster!';
    const pick = wins[0];
    if (pick) {
      const g = MINIGAMES.find(m => m.id === pick);
      if (g) return `${g.emoji} ${g.awardLabel}`;
    }
    const friendly = ['💖 Sunshine Cheerleader', '✨ Sparkle Buddy', '🎉 Confetti Captain', '🌈 Joyful Jester', '🍪 Snack Hero'];
    return friendly[player.name.length % friendly.length];
  }

  function renderFinale() {
    clearAllLoops();
    state.screen = 'finale';
    setHeaderStatus();
    Sound.fanfare();
    Confetti.burst(95, 0.25, 1.0);
    addTimeout(() => Confetti.burst(55, 0.45, 0.9), 700);

    const sorted = [...state.players].sort((a, b) => b.stars - a.stars || b.rawTotal - a.rawTotal);
    const champ = sorted[0];
    const champCh = getChar(champ.charId);

    root.innerHTML = `
      <div class="max-w-2xl mx-auto space-y-5 anim-pop">
        <section class="rounded-3xl bg-[var(--card)] border-2 border-[#FFD34D] p-6 shadow-xl text-center space-y-5">
          <div class="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-[#FFD34D]/25 text-xs font-black tracking-wide">
            🎊 GRAND CIRCUS FINALE 🎊
          </div>

          <!-- Winner Spotlight -->
          <div class="space-y-2">
            <div class="w-28 h-28 mx-auto anim-cheer drop-shadow-lg">${champCh.svg}</div>
            <h1 class="text-2xl sm:text-3xl font-black text-[var(--foreground)]">
              Yay, <span style="color:#E03A52;">${escapeHtml(champ.name)}</span>!
            </h1>
            <p class="text-sm font-bold text-[var(--muted-foreground)]">
              "What a SPECTACULAR show, everyone! ${champ.stars} shiny Circus Stars!" — Caine
            </p>
          </div>

          <!-- Friendly Podium (Top 3) -->
          ${sorted.length >= 2 ? `
            <div class="flex items-end justify-center gap-3 pt-2 pb-1 max-w-md mx-auto">
              ${sorted[1] ? `
                <div class="flex-1 flex flex-col items-center gap-1.5">
                  <div class="w-14 h-14">${getChar(sorted[1].charId).svg}</div>
                  <div class="text-xs font-extrabold truncate max-w-[96px]">${escapeHtml(sorted[1].name)}</div>
                  <div class="w-full h-20 rounded-t-2xl flex flex-col items-center justify-center text-white font-black shadow" style="background:#7A92A8;">
                    <span class="text-lg">🥈</span>
                    <span class="text-xs">${sorted[1].stars}⭐</span>
                  </div>
                </div>
              ` : ''}
              <div class="flex-1 flex flex-col items-center gap-1.5">
                <div class="w-16 h-16 anim-float">${champCh.svg}</div>
                <div class="text-xs font-black truncate max-w-[100px]">${escapeHtml(champ.name)}</div>
                <div class="w-full h-28 rounded-t-2xl flex flex-col items-center justify-center text-[#3D2400] font-black shadow-lg" style="background:linear-gradient(180deg,#FFE27A,#F2A900);">
                  <span class="text-2xl">🥇</span>
                  <span class="text-sm">${champ.stars}⭐</span>
                </div>
              </div>
              ${sorted[2] ? `
                <div class="flex-1 flex flex-col items-center gap-1.5">
                  <div class="w-14 h-14">${getChar(sorted[2].charId).svg}</div>
                  <div class="text-xs font-extrabold truncate max-w-[96px]">${escapeHtml(sorted[2].name)}</div>
                  <div class="w-full h-16 rounded-t-2xl flex flex-col items-center justify-center text-white font-black shadow" style="background:#C97D4F;">
                    <span class="text-lg">🥉</span>
                    <span class="text-xs">${sorted[2].stars}⭐</span>
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          <!-- Wholesome Superlatives for EVERYONE -->
          <div class="space-y-2 text-left pt-2 border-t border-[var(--border)]">
            <h2 class="text-xs font-black uppercase tracking-wider text-[var(--muted-foreground)] text-center mb-2">Circus Awards For Every Friend</h2>
            ${sorted.map((p, idx) => `
              <div class="flex items-center gap-3 p-2.5 rounded-2xl bg-[var(--background)] border border-[var(--border)]">
                <span class="w-6 text-center text-sm font-black text-[var(--muted-foreground)]">#${idx + 1}</span>
                <div class="w-10 h-10 shrink-0">${getChar(p.charId).svg}</div>
                <div class="min-w-0 flex-1">
                  <div class="font-black text-sm truncate">${escapeHtml(p.name)}</div>
                  <div class="text-xs font-bold text-[#199E89]">${getSuperlativeFor(p, idx)}</div>
                </div>
                <div class="px-3 py-1 rounded-full bg-[#FFD34D]/20 font-black text-sm tabular-nums text-[#C98200]">
                  ${p.stars} ⭐
                </div>
              </div>
            `).join('')}
          </div>

          <div class="flex flex-wrap justify-center gap-3 pt-2">
            <button onclick="app.startTournament()" class="btn-circus btn-red px-6 py-3 rounded-2xl font-black text-sm">
              🎉 Play Again!
            </button>
            <button onclick="app.confirmHome()" class="btn-circus btn-gold px-6 py-3 rounded-2xl font-black text-sm">
              🎪 Change Crew / Games
            </button>
          </div>
        </section>
      </div>
    `;
  }

  // Boot!
  initDefaultPlayers();
  renderSetup();

  return {
    confirmHome,
    toggleSound,
    toggleScoreDrawer,
    setPlayerCount,
    applySoloBotsPreset,
    cycleCharacter,
    renamePlayer,
    toggleBot,
    setRounds,
    startTournament,
    startSingleGame,
    spinWheelToRandom,
    launchCurrentGame,
    confirmPassReady,
    submitVibeSecret,
    submitVibeGuess,
    finishCurrentRoundResults,
    toggleCharadesPeek,
    rerollCharades,
    startCharadesTimer,
    finishCharades,
    nextRound
  };
})();
