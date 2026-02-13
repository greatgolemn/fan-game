/* ========================================
   🌀 Fan Game — App Logic
   ======================================== */

// ===== State =====
const state = {
    isOn: false,
    speed: 1,          // 1-5
    fanType: 'standing', // standing, ceiling, desk, clip
    bladeColor: '#FF6B6B',
    bodyColor: '#F8F9FA',
    bladeCount: 4,
    bladeShape: 'rounded', // rounded, pointed, wide
    bladePattern: 'solid', // solid, striped, rainbow
    soundEnabled: true,
    language: 'th', // th, en
};

// ===== Translations =====
const translations = {
    th: {
        title: "🌀 พัดลมของหนู 🌀",
        btn_on: "เปิด",
        btn_off: "ปิด",
        btn_speed: "เร็ว",
        label_color: "สี",
        label_type: "ชนิด",
        label_blade: "ใบพัด",
        label_sound: "เสียง",
        btn_back: "← กลับ",
        panel_color: "🎨 เลือกสี",
        sec_blade_color: "สีใบพัด",
        sec_body_color: "สีตัวพัดลม",
        panel_type: "🔄 เลือกชนิดพัดลม",
        type_standing: "ตั้งพื้น",
        type_ceiling: "เพดาน",
        type_desk: "ตั้งโต๊ะ",
        type_clip: "หนีบ",
        panel_blade: "✨ ใบพัดและลาย",
        sec_blade_count: "จำนวนใบพัด",
        sec_blade_shape: "รูปทรงใบพัด",
        shape_round: "กลม",
        shape_pointed: "แหลม",
        shape_wide: "กว้าง",
        sec_blade_pattern: "ลายใบพัด",
        pattern_solid: "เรียบ",
        pattern_striped: "ลายทาง",
        pattern_rainbow: "สีรุ้ง"
    },
    en: {
        title: "🌀 My Fan 🌀",
        btn_on: "ON",
        btn_off: "OFF",
        btn_speed: "SPEED",
        label_color: "Color",
        label_type: "Type",
        label_blade: "Blade",
        label_sound: "Sound",
        btn_back: "← Back",
        panel_color: "🎨 Color",
        sec_blade_color: "Blade Color",
        sec_body_color: "Body Color",
        panel_type: "🔄 Fan Type",
        type_standing: "Standing",
        type_ceiling: "Ceiling",
        type_desk: "Desk",
        type_clip: "Clip",
        panel_blade: "✨ Blades",
        sec_blade_count: "Blade Count",
        sec_blade_shape: "Shape",
        shape_round: "Round",
        shape_pointed: "Pointed",
        shape_wide: "Wide",
        sec_blade_pattern: "Pattern",
        pattern_solid: "Solid",
        pattern_striped: "Striped",
        pattern_rainbow: "Rainbow"
    }
};

// ===== DOM References =====
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => document.querySelectorAll(sel);

const fanContainer = $('#fanContainer');
const bladesContainer = $('#bladesContainer');
const fanHub = $('#fanHub');
const fanPole = $('#fanPole');
const fanBase = $('#fanBase');
const windLines = $('#windLines');
const speedDisplay = $('#speedDisplay');

const btnOn = $('#btnOn');
const btnOff = $('#btnOff');
const btnSpeed = $('#btnSpeed');

const panelOverlay = $('#panelOverlay');
const colorPanel = $('#colorPanel');
const typePanel = $('#typePanel');
const bladePanel = $('#bladePanel');
const windLineEls = $$('.wind-line'); // cached wind-line references

// ===== Audio Context (Web Audio API) =====
let audioCtx = null;
let windNode = null;
let windGain = null;

function initAudio() {
    if (audioCtx) return;
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    // Create wind noise using white noise + filter
    const bufferSize = audioCtx.sampleRate; // 1 second is enough for looping
    const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
    }

    windNode = audioCtx.createBufferSource();
    windNode.buffer = noiseBuffer;
    windNode.loop = true;

    // Band-pass filter for wind effect
    const filter = audioCtx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 400;
    filter.Q.value = 0.5;

    windGain = audioCtx.createGain();
    windGain.gain.value = 0;

    windNode.connect(filter);
    filter.connect(windGain);
    windGain.connect(audioCtx.destination);
    windNode.start();
}

function updateWindSound() {
    if (!audioCtx || !windGain) return;
    if (!state.soundEnabled || !state.isOn) {
        windGain.gain.setTargetAtTime(0, audioCtx.currentTime, 0.3);
    } else {
        const volume = 0.03 + (state.speed * 0.025);
        windGain.gain.setTargetAtTime(volume, audioCtx.currentTime, 0.3);
    }
}

function playClickSound() {
    if (!audioCtx || !state.soundEnabled) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 600 + Math.random() * 200;
    gain.gain.value = 0.15;
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.12);
    // Clean up audio nodes after playback to avoid memory leaks
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
}

// ===== Blade Rendering =====
function renderBlades() {
    const frag = document.createDocumentFragment();
    const headEl = $('#fanHead');
    const headSize = headEl.offsetWidth || 180;
    const radius = (headSize / 2) - 20;

    for (let i = 0; i < state.bladeCount; i++) {
        const angle = (360 / state.bladeCount) * i;
        const blade = document.createElement('div');
        blade.className = 'blade';
        blade.style.transform = `rotate(${angle}deg) translateY(-${radius}px)`;

        const shape = document.createElement('div');
        let shapeClass = `blade-shape shape-${state.bladeShape}`;
        if (state.bladePattern !== 'solid') {
            shapeClass += ` pattern-${state.bladePattern}`;
        }
        shape.className = shapeClass;
        if (state.bladePattern !== 'rainbow') {
            shape.style.background = state.bladeColor;
        }

        blade.appendChild(shape);
        frag.appendChild(blade);
    }
    bladesContainer.innerHTML = '';
    bladesContainer.appendChild(frag);
}

// ===== Fan Type Rendering =====
function applyFanType() {
    fanContainer.className = `fan-container type-${state.fanType}`;
    renderBlades();
}

// ===== Color Application =====
function applyColors() {
    document.documentElement.style.setProperty('--blade-color', state.bladeColor);
    document.documentElement.style.setProperty('--body-color', state.bodyColor);
    fanPole.style.backgroundColor = state.bodyColor;
    fanBase.style.background = state.bodyColor;
    renderBlades();
    renderBlades();
}

// ===== Language Management =====
function updateLanguage() {
    const lang = state.language;
    const t = translations[lang];

    // Update all elements with data-i18n
    $$('[data-i18n]').forEach(el => {
        const key = el.dataset.i18n;
        if (t[key]) {
            el.textContent = t[key];
        }
    });

    // Update button text
    const btnLangLabel = $('#btnLangToggle .toolbar-label');
    if (btnLangLabel) {
        btnLangLabel.textContent = lang === 'th' ? 'TH' : 'EN';
    }
}

function toggleLanguage() {
    state.language = state.language === 'th' ? 'en' : 'th';
    updateLanguage();
    playClickSound();
    debouncedSave();
}

// ===== Speed Mapping =====
function getSpinDuration() {
    const map = { 1: 3, 2: 2, 3: 1.2, 4: 0.7, 5: 0.35 };
    return map[state.speed] || 2;
}

// ===== Fan Control =====
let decelRAF = null; // track deceleration animation frame

function turnOn() {
    initAudio();
    // Cancel any running deceleration
    if (decelRAF) {
        cancelAnimationFrame(decelRAF);
        decelRAF = null;
    }
    state.isOn = true;
    const duration = getSpinDuration();
    document.documentElement.style.setProperty('--spin-duration', `${duration}s`);
    bladesContainer.style.transform = '';
    bladesContainer.classList.remove('manual-control');
    bladesContainer.classList.add('spinning');
    windLines.style.opacity = '';
    windLines.classList.add('active');
    btnOn.classList.add('active-state');
    updateSpeedDisplay();
    updateWindSound();
    createParticles(btnOn, '#2ECC71');
    debouncedSave();
}

function turnOff() {
    if (!state.isOn) return;
    state.isOn = false;
    btnOn.classList.remove('active-state');
    updateWindSound();

    // Get current rotation angle from computed transform matrix
    const computed = getComputedStyle(bladesContainer);
    const matrix = computed.transform;
    let currentAngle = 0;
    if (matrix && matrix !== 'none') {
        const values = matrix.split('(')[1].split(')')[0].split(',');
        const a = parseFloat(values[0]);
        const b = parseFloat(values[1]);
        currentAngle = Math.atan2(b, a) * (180 / Math.PI);
        if (currentAngle < 0) currentAngle += 360;
    }

    // Remove spinning CSS animation, take full manual control
    bladesContainer.classList.remove('spinning');
    bladesContainer.classList.add('manual-control');
    bladesContainer.style.transform = `rotate(${currentAngle}deg)`;

    // Use the EXACT same speed as the CSS animation (framerate-independent)
    const spinDuration = getSpinDuration(); // seconds per full 360° rotation
    let dps = 360 / spinDuration; // degrees per second — matches CSS exactly
    const initialDPS = dps;
    const friction = 0.92; // friction per second — applied relative to real time
    let angle = currentAngle;
    let lastTime = performance.now();

    // Smooth deceleration loop using delta-time
    function decelerate(now) {
        const dt = (now - lastTime) / 1000; // seconds since last frame
        lastTime = now;

        // Apply friction based on real elapsed time (framerate-independent)
        dps *= Math.pow(friction, dt * 4); // multiply friction effect for natural feel
        angle += dps * dt;

        bladesContainer.style.transform = `rotate(${angle}deg)`;

        // Fade wind lines proportionally to speed
        const ratio = dps / initialDPS;
        windLines.style.opacity = Math.max(0, ratio);

        if (dps > 1) { // stop when below 1 degree per second
            decelRAF = requestAnimationFrame(decelerate);
        } else {
            // Fully stopped
            bladesContainer.style.transform = `rotate(${angle % 360}deg)`;
            bladesContainer.classList.remove('manual-control');
            windLines.classList.remove('active');
            windLines.style.opacity = '';
            decelRAF = null;
        }
    }

    decelRAF = requestAnimationFrame(decelerate);

    createParticles(btnOff, '#E74C3C');
    debouncedSave();
}

function cycleSpeed() {
    initAudio();
    if (!state.isOn) {
        turnOn();
        return;
    }
    state.speed = (state.speed % 5) + 1;
    const duration = getSpinDuration();
    document.documentElement.style.setProperty('--spin-duration', `${duration}s`);
    updateSpeedDisplay();
    updateWindSound();

    // Adjust wind animation speed using cached elements
    windLineEls.forEach(line => {
        line.style.animationDuration = `${2 - state.speed * 0.25}s`;
    });

    createParticles(btnSpeed, '#3498DB');
    debouncedSave();
}

function updateSpeedDisplay() {
    $$('.speed-dot').forEach((dot, i) => {
        dot.classList.toggle('active', i < state.speed);
    });
}

// ===== Particle Effect =====
function createParticles(button, color) {
    const rect = button.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    for (let i = 0; i < 5; i++) {
        const particle = document.createElement('div');
        particle.className = 'btn-particle';
        const angle = (Math.PI * 2 / 5) * i;
        const dist = 25 + Math.random() * 25;
        particle.style.left = `${cx}px`;
        particle.style.top = `${cy}px`;
        particle.style.background = color;
        particle.style.setProperty('--dx', `${Math.cos(angle) * dist}px`);
        particle.style.setProperty('--dy', `${Math.sin(angle) * dist}px`);
        document.body.appendChild(particle);
        setTimeout(() => particle.remove(), 600);
    }
}

// ===== Panel Management =====
function openPanel(panel) {
    closeAllPanels();
    panel.classList.add('open');
    panelOverlay.classList.add('visible');
    playClickSound();
}

function closeAllPanels() {
    $$('.panel').forEach(p => p.classList.remove('open'));
    panelOverlay.classList.remove('visible');
}

// ===== Event Listeners =====

// Main controls
btnOn.addEventListener('click', () => { playClickSound(); turnOn(); });
btnOff.addEventListener('click', () => { playClickSound(); turnOff(); });
btnSpeed.addEventListener('click', () => { playClickSound(); cycleSpeed(); });

// Toolbar
$('#btnColorPanel').addEventListener('click', () => openPanel(colorPanel));
$('#btnTypePanel').addEventListener('click', () => openPanel(typePanel));
$('#btnBladePanel').addEventListener('click', () => openPanel(bladePanel));

$('#btnSoundToggle').addEventListener('click', () => {
    state.soundEnabled = !state.soundEnabled;
    $('#soundIcon').textContent = state.soundEnabled ? '🔊' : '🔇';
    updateWindSound();
    if (state.soundEnabled) playClickSound();
    debouncedSave();
});

// Language Toggle
$('#btnLangToggle').addEventListener('click', toggleLanguage);

// Panel backs
$('#colorPanelBack').addEventListener('click', closeAllPanels);
$('#typePanelBack').addEventListener('click', closeAllPanels);
$('#bladePanelBack').addEventListener('click', closeAllPanels);
panelOverlay.addEventListener('click', closeAllPanels);

// Blade color
$('#bladeColorGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.color-btn');
    if (!btn) return;
    playClickSound();
    $$('#bladeColorGrid .color-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.bladeColor = btn.dataset.color;
    applyColors();
    debouncedSave();
});

// Body color
$('#bodyColorGrid').addEventListener('click', (e) => {
    const btn = e.target.closest('.color-btn');
    if (!btn) return;
    playClickSound();
    $$('#bodyColorGrid .color-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.bodyColor = btn.dataset.color;
    applyColors();
    debouncedSave();
});

// Fan type
$$('.type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        playClickSound();
        $$('.type-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.fanType = btn.dataset.type;
        applyFanType();
        // Re-apply spinning state
        if (state.isOn) {
            bladesContainer.classList.add('spinning');
        }
        debouncedSave();
    });
});

// Blade count
$$('.blade-count-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        playClickSound();
        $$('.blade-count-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.bladeCount = parseInt(btn.dataset.count);
        renderBlades();
        if (state.isOn) bladesContainer.classList.add('spinning');
        debouncedSave();
    });
});

// Blade shape
$$('.blade-shape-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        playClickSound();
        $$('.blade-shape-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.bladeShape = btn.dataset.shape;
        renderBlades();
        if (state.isOn) bladesContainer.classList.add('spinning');
        debouncedSave();
    });
});

// Blade pattern
$$('.blade-pattern-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        playClickSound();
        $$('.blade-pattern-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.bladePattern = btn.dataset.pattern;
        renderBlades();
        if (state.isOn) bladesContainer.classList.add('spinning');
        debouncedSave();
    });
});

// ===== Save / Load State =====
function saveState() {
    try {
        localStorage.setItem('fanGameState', JSON.stringify(state));
    } catch (e) { /* ignore */ }
}

function loadState() {
    try {
        const saved = localStorage.getItem('fanGameState');
        if (saved) {
            const parsed = JSON.parse(saved);
            Object.assign(state, parsed);
            state.isOn = false; // Always start off
        }
    } catch (e) { /* ignore */ }
}

// Save state on changes (debounced)
let saveTimeout = null;
function debouncedSave() {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(saveState, 1000);
}

// ===== Initialize =====
function init() {
    loadState();
    applyFanType();
    applyColors();
    updateSpeedDisplay();
    updateLanguage();

    // Restore UI selections
    // Blade color
    $$('#bladeColorGrid .color-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.color === state.bladeColor);
    });
    // Body color
    $$('#bodyColorGrid .color-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.color === state.bodyColor);
    });
    // Fan type
    $$('.type-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.type === state.fanType);
    });
    // Blade count
    $$('.blade-count-btn').forEach(b => {
        b.classList.toggle('active', parseInt(b.dataset.count) === state.bladeCount);
    });
    // Blade shape
    $$('.blade-shape-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.shape === state.bladeShape);
    });
    // Blade pattern
    $$('.blade-pattern-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.pattern === state.bladePattern);
    });
    // Sound icon
    $('#soundIcon').textContent = state.soundEnabled ? '🔊' : '🔇';
}

init();
