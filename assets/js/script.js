const GITHUB_USER = "abd232";
const CACHE_TTL = 30 * 60 * 1000; // 30 min, keeps us under GitHub's 60 req/hour limit
// The only repos shown in the Projects section, in this order (case-insensitive).
// Add translated descriptions in i18n.js as "repo.<name in lowercase>".
const FEATURED_REPOS = [
  "sweetsauna_frontend",
  "sweetsauna_backend",
  "Smart-Hospital-System_project",
];

let slideIndex = 1;
let mobileView = false;
let cachedRepos = null;
let projectsFailed = false;

/* ---------------- Helpers ---------------- */

function escapeHtml(str) {
  return String(str ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
}

async function fetchCached(url) {
  const key = "gh:" + url;
  try {
    const hit = JSON.parse(sessionStorage.getItem(key));
    if (hit && Date.now() - hit.time < CACHE_TTL) return hit.data;
  } catch (_) {}
  const res = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
  if (!res.ok) throw new Error("GitHub request failed: " + res.status);
  const data = await res.json();
  try {
    sessionStorage.setItem(key, JSON.stringify({ time: Date.now(), data }));
  } catch (_) {}
  return data;
}

/* ---------------- Projects slider ---------------- */

const slider = document.getElementById("projects-container");
const dotsContainer = document.getElementById("projects-dots");

function getSlides() {
  return slider.getElementsByClassName("mySlides");
}

function currentSlide(n) {
  showSlides((slideIndex = n));
}

function showSlides(n) {
  const slides = getSlides();
  const dots = dotsContainer.getElementsByClassName("dot");
  if (!slides.length) return;

  const visible = mobileView ? 1 : 2;
  const maxStart = Math.max(1, slides.length - visible + 1);
  n = Math.min(Math.max(1, n), maxStart);
  slideIndex = n;

  slider.scrollTo({
    left: slides[n - 1].offsetLeft - slides[0].offsetLeft,
    behavior: "smooth",
  });
  markDots(n - 1, visible, dots);
}

function markDots(startIndex, visible, dots) {
  for (let i = 0; i < dots.length; i++) {
    dots[i].classList.toggle("active", i >= startIndex && i < startIndex + visible);
  }
}

let scrollTimer = null;
slider.addEventListener("scroll", () => {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(updateDotsFromScroll, 80);
});

function updateDotsFromScroll() {
  const slides = getSlides();
  if (slides.length < 2) return;
  const step = slides[1].offsetLeft - slides[0].offsetLeft;
  // Math.abs: scrollLeft is negative in RTL mode
  const index = Math.round(Math.abs(slider.scrollLeft) / Math.abs(step));
  slideIndex = index + 1;
  markDots(index, mobileView ? 1 : 2, dotsContainer.getElementsByClassName("dot"));
}

function buildDots(count) {
  dotsContainer.innerHTML = "";
  for (let i = 1; i <= count; i++) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "dot";
    dot.setAttribute("aria-label", t("projects.item") + " " + i);
    dot.addEventListener("click", () => currentSlide(i));
    dotsContainer.appendChild(dot);
  }
}

// Our own translated text ("repo.<name>" in i18n.js) wins over the GitHub description
function repoDescription(repo) {
  const key = "repo." + repo.name.toLowerCase();
  return key in translations.en ? t(key) : repo.description || t("projects.noDesc");
}

function renderProjects() {
  if (!cachedRepos) {
    if (projectsFailed) renderProjectsError();
    return;
  }
  if (!cachedRepos.length) {
    renderProjectsError();
    return;
  }
  slider.innerHTML = cachedRepos
    .map((repo) => {
      const name = escapeHtml(repo.name);
      const desc = escapeHtml(repoDescription(repo));
      const lang = repo.language
        ? `<span class="badge text-bg-primary" dir="ltr">${escapeHtml(repo.language)}</span>`
        : "";
      const live =
        repo.homepage && /^https?:\/\//.test(repo.homepage)
          ? `<a href="${escapeHtml(repo.homepage)}" class="btn btn-outline-primary btn-sm" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i> ${t("projects.live")}</a>`
          : "";
      return `
        <div class="mySlides">
          <div class="card project-card">
            <img src="https://opengraph.githubassets.com/1/${GITHUB_USER}/${encodeURIComponent(repo.name)}"
                 alt="${t("projects.preview")}: ${name}" loading="lazy" onerror="projectImageFallback(this)" />
            <div class="card-body">
              <h5 class="card-title">${name}</h5>
              <p class="card-text">${desc}</p>
              <div class="project-meta">
                ${lang}
                <span class="stars"><i class="fa-solid fa-star"></i> ${repo.stargazers_count}</span>
              </div>
              <div class="project-links">
                <a href="${escapeHtml(repo.html_url)}" class="btn bg-color-blue btn-sm" target="_blank" rel="noopener">
                  <i class="fa-brands fa-github"></i> ${t("projects.code")}
                </a>
                ${live}
              </div>
            </div>
          </div>
        </div>`;
    })
    .join("");
  buildDots(cachedRepos.length);
  showSlides(1);
}

// GitHub's preview images are sometimes rate-limited; show a styled placeholder instead
function projectImageFallback(img) {
  const div = document.createElement("div");
  div.className = "project-img-fallback";
  div.innerHTML = '<i class="fa-brands fa-github"></i>';
  img.replaceWith(div);
}

function renderProjectsError() {
  slider.innerHTML = `
    <div class="mySlides">
      <div class="card project-card justify-content-center text-center p-4">
        <p>${t("projects.error")}</p>
        <a href="https://github.com/${GITHUB_USER}?tab=repositories" class="btn bg-color-blue" target="_blank" rel="noopener">
          ${t("projects.all")}
        </a>
      </div>
    </div>`;
  dotsContainer.innerHTML = "";
}

async function loadProjects() {
  try {
    const repos = await fetchCached(
      `https://api.github.com/users/${GITHUB_USER}/repos?sort=updated&per_page=100`,
    );
    cachedRepos = FEATURED_REPOS.map((name) =>
      repos.find((r) => r.name.toLowerCase() === name.toLowerCase()),
    ).filter(Boolean);
    renderProjects();
  } catch (err) {
    console.warn(err);
    projectsFailed = true;
    renderProjectsError();
  }
}

/* ---------------- Header / mobile menu ---------------- */

function setMenuIcon(open) {
  const icon = document.querySelector("header .icon i");
  if (!icon) return;
  icon.className = open ? "fa-solid fa-xmark" : "fa fa-bars";
}

function displayNewMenu() {
  const newMenu = document.querySelector("header .newMenu");
  if (!newMenu) return;
  const open = newMenu.style.display !== "block";
  newMenu.style.display = open ? "block" : "none";
  setMenuIcon(open);
}

function mobileHeaderView() {
  const header = document.querySelector("header");
  if (header.querySelector(".newMenu")) return;

  const newMenuDiv = document.createElement("div");
  newMenuDiv.classList.add("newMenu");
  document.querySelectorAll(".menu .link").forEach((link) => newMenuDiv.appendChild(link));
  // Close the menu after picking a section
  newMenuDiv.addEventListener("click", (e) => {
    if (e.target.closest(".link")) {
      newMenuDiv.style.display = "none";
      setMenuIcon(false);
    }
  });
  header.appendChild(newMenuDiv);
}

function computerHeaderView() {
  const header = document.querySelector("header");
  const newMenuDiv = header.querySelector(".newMenu");
  const menu = header.querySelector(".menu");
  if (!newMenuDiv) return;

  // Reverse so prepend keeps the original order
  [...newMenuDiv.querySelectorAll(".link")].reverse().forEach((link) => menu.prepend(link));
  newMenuDiv.remove();
  setMenuIcon(false);
}

const mediaQuery = window.matchMedia("(max-width: 950px)");

function applyLayout(isMobile) {
  mobileView = isMobile;
  if (isMobile) mobileHeaderView();
  else computerHeaderView();
  showSlides(slideIndex);
}

applyLayout(mediaQuery.matches);
mediaQuery.addEventListener("change", (e) => applyLayout(e.matches));

function goToProjects() {
  document.getElementById("Projects").scrollIntoView({ behavior: "smooth" });
}

function goToContact() {
  document.getElementById("Contact").scrollIntoView({ behavior: "smooth" });
}

/* ---------------- GitHub stats counter ---------------- */

const statsPromise = fetchCached(`https://api.github.com/users/${GITHUB_USER}`)
  .then((user) => {
    document.getElementById("repo_number").dataset.target = user.public_repos;
  })
  .catch((err) => console.warn(err));

function animateCount(el, target, duration = 1500) {
  const start = performance.now();
  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(target * eased);
    if (progress < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

const statsObserver = new IntersectionObserver(
  (entries, obs) => {
    entries.forEach(async (entry) => {
      if (!entry.isIntersecting) return;
      obs.unobserve(entry.target);
      await statsPromise;
      document
        .querySelectorAll("#github-activity [data-target]")
        .forEach((el) => animateCount(el, Number(el.dataset.target)));
    });
  },
  { threshold: 0.5 },
);
statsObserver.observe(document.getElementById("github-activity"));

/* ---------------- Dark mode ---------------- */

const themeToggle = document.getElementById("theme-toggle");

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.setAttribute("data-bs-theme", theme);
  themeToggle.querySelector("i").className =
    theme === "dark" ? "fa-solid fa-sun" : "fa-solid fa-moon";
}

applyTheme(document.documentElement.getAttribute("data-theme") || "light");

themeToggle.addEventListener("click", () => {
  const next =
    document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  localStorage.setItem("theme", next);
  applyTheme(next);
});

/* ---------------- Language (AR / EN) ---------------- */

const langToggle = document.getElementById("lang-toggle");

function applyLanguage(lang) {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
  document.getElementById("bootstrap-css").href =
    lang === "ar" ? "assets/css/bootstrap.rtl.min.css" : "assets/css/bootstrap.min.css";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-attr]").forEach((el) => {
    el.dataset.i18nAttr.split(" ").forEach((pair) => {
      const [attr, key] = pair.split(":");
      el.setAttribute(attr, t(key));
    });
  });
  langToggle.textContent = lang === "ar" ? "EN" : "AR";
  renderProjects();
}

applyLanguage(document.documentElement.lang === "ar" ? "ar" : "en");

langToggle.addEventListener("click", () => {
  const next = document.documentElement.lang === "ar" ? "en" : "ar";
  localStorage.setItem("lang", next);
  applyLanguage(next);
});

/* ---------------- Contact form (Formspree) ---------------- */

const contactForm = document.getElementById("contact-form");
const formStatus = document.getElementById("form-status");

function setFormStatus(key) {
  formStatus.dataset.i18n = key; // lets applyLanguage() re-translate it
  formStatus.textContent = t(key);
}

contactForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const submitBtn = contactForm.querySelector("button[type=submit]");
  formStatus.className = "mt-3";
  setFormStatus("contact.sending");
  submitBtn.disabled = true;

  try {
    if (contactForm.action.includes("YOUR_FORM_ID")) {
      throw new Error("Formspree form ID not set in index.html");
    }
    const res = await fetch(contactForm.action, {
      method: "POST",
      body: new FormData(contactForm),
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error("Formspree error: " + res.status);
    contactForm.reset();
    formStatus.classList.add("text-success");
    setFormStatus("contact.success");
  } catch (err) {
    console.warn(err);
    formStatus.classList.add("text-danger");
    setFormStatus("contact.fail");
  } finally {
    submitBtn.disabled = false;
  }
});

/* ---------------- Scroll reveal + active nav link ---------------- */

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const revealEls = document.querySelectorAll(".reveal");

if (reduceMotion || !("IntersectionObserver" in window)) {
  revealEls.forEach((el) => el.classList.add("visible"));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 },
  );
  revealEls.forEach((el) => revealObserver.observe(el));
}

const navObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      document.querySelectorAll("header .link").forEach((link) => {
        link.classList.toggle("nav-active", link.getAttribute("href") === "#" + entry.target.id);
      });
    });
  },
  { rootMargin: "-50% 0px -50% 0px" },
);
["Home", "About", "Projects", "Skills", "Contact"].forEach((id) => {
  const section = document.getElementById(id);
  if (section) navObserver.observe(section);
});

/* ---------------- Init ---------------- */

document.getElementById("year").textContent = new Date().getFullYear();
loadProjects();
