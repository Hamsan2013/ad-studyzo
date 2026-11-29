// Replace with your Supabase Project URL and Publishable Key (safe for client under RLS)
const SUPABASE_URL = "https://pfhsblgueaxmezcgjkkd.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "PASTE_YOUR_SB_PUBLISHABLE_KEY_HERE";

// --- 1. 3D THREE.JS SPLASH ANIMATION ---
function startSplash3D() {
  const canvas = document.getElementById("splash-canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
  camera.position.z = 5;

  const geo = new THREE.IcosahedronGeometry(1.3, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x00e5ff,
    wireframe: true,
    emissive: 0x0055aa,
  });
  const crystal = new THREE.Mesh(geo, mat);
  scene.add(crystal);

  const light = new THREE.PointLight(0x00e5ff, 3, 20);
  light.position.set(3, 3, 5);
  scene.add(light);

  let running = true;
  function animate() {
    if (!running) return;
    requestAnimationFrame(animate);
    crystal.rotation.x += 0.012;
    crystal.rotation.y += 0.018;
    renderer.render(scene, camera);
  }
  animate();

  // Transition to Login (or Dashboard if already logged in) after 2.6s
  setTimeout(() => {
    running = false;
    const saved = localStorage.getItem("studyzo_profile");
    if (saved) {
      renderDashboard(JSON.parse(saved));
      showScreen("dashboard-screen");
    } else {
      showScreen("login-screen");
    }
  }, 2600);
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  document.getElementById(id).classList.add("active");
}

// --- 2. HYBRID LOGIN HANDLER ---
document.getElementById("login-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const loginId = document.getElementById("login-id").value.trim();
  const password = document.getElementById("login-password").value;
  const errEl = document.getElementById("login-error");
  const btn = document.getElementById("login-btn");

  errEl.textContent = "";
  btn.disabled = true;
  btn.textContent = "Signing in...";

  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/school-login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({ login_id: loginId, password }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Login failed.");

    localStorage.setItem("studyzo_token", data.session.access_token);
    localStorage.setItem("studyzo_profile", JSON.stringify(data.profile));

    renderDashboard(data.profile);
    showScreen("dashboard-screen");
  } catch (err) {
    errEl.textContent = err.message;
  } finally {
    btn.disabled = false;
    btn.textContent = "Enter StudyZo";
  }
});

// --- 3. DASHBOARD RENDER ---
function renderDashboard(profile) {
  document.getElementById("user-name").textContent = profile.full_name;
  document.getElementById("user-role-badge").textContent =
    `${profile.role.replace("_", " ").toUpperCase()} • ${profile.badge_tier.toUpperCase()}`;

  if (profile.is_infinite_en) {
    document.getElementById("en-amount").textContent = "∞ EN";
    document.getElementById("inr-amount").textContent = "Super Admin";
  } else {
    const en = Number(profile.en_balance || 0);
    document.getElementById("en-amount").textContent = `${en.toFixed(2)} EN`;
    document.getElementById("inr-amount").textContent = `₹${(en * 1.25).toFixed(2)}`;
  }
}

document.getElementById("logout-btn").addEventListener("click", () => {
  localStorage.removeItem("studyzo_token");
  localStorage.removeItem("studyzo_profile");
  showScreen("login-screen");
});

startSplash3D();
