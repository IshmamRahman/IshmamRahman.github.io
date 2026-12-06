// ===== 0. ALWAYS START AT THE TOP =====
// Stop the browser from restoring the old scroll position
if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
}

// Remove any #section from the address so it doesn't jump on reload
if (window.location.hash) {
    history.replaceState(null, "", window.location.pathname);
}

window.scrollTo({ top: 0, behavior: "instant" });


// ===== 1. DARK MODE (default) =====
const toggle = document.getElementById("theme-toggle");
const root = document.documentElement;

// Page starts dark (set in the HTML). Only switch to light if the visitor chose it before.
if (localStorage.getItem("theme") === "light") {
    root.removeAttribute("data-theme");
    toggle.textContent = "🌙";
} else {
    toggle.textContent = "☀️";
}

toggle.addEventListener("click", function () {
    if (root.getAttribute("data-theme") === "dark") {
        root.removeAttribute("data-theme");
        toggle.textContent = "🌙";
        localStorage.setItem("theme", "light");
    } else {
        root.setAttribute("data-theme", "dark");
        toggle.textContent = "☀️";
        localStorage.setItem("theme", "dark");
    }
});


// ===== 2. SCROLL ANIMATIONS =====
const revealItems = document.querySelectorAll(
    "main h2, main article, #contact p, #contact ul"
);

revealItems.forEach(function (item) {
    item.classList.add("reveal");

    // Stagger: each card in a section waits a little longer than the one before
    if (item.tagName === "ARTICLE") {
        const cards = item.parentElement.querySelectorAll("article");
        const position = Array.from(cards).indexOf(item);
        item.style.setProperty("--delay", (position * 0.12) + "s");
    }
});

// Number each skill tag so they can pop in one after another
document.querySelectorAll(".tags").forEach(function (group) {
    group.querySelectorAll("span").forEach(function (tag, index) {
        tag.style.setProperty("--i", index);
    });
});

const revealObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
        if (entry.isIntersecting) {
            entry.target.classList.add("visible");
        } else if (entry.boundingClientRect.top > 0) {
            // Element is below the screen again, so reset it to replay next time
            entry.target.classList.remove("visible");
        }
    });
}, { threshold: 0.15 });

revealItems.forEach(function (item) {
    revealObserver.observe(item);
});


// ===== 3. HIGHLIGHT THE CURRENT MENU LINK =====
const sections = document.querySelectorAll("main section");
const navLinks = document.querySelectorAll(".nav-links a");

const activeObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
        if (entry.isIntersecting) {
            navLinks.forEach(function (link) {
                link.classList.remove("active");
                if (link.getAttribute("href") === "#" + entry.target.id) {
                    link.classList.add("active");
                }
            });
        }
    });
}, { rootMargin: "-40% 0px -55% 0px" });

sections.forEach(function (section) {
    activeObserver.observe(section);
});


// ===== 4. PROGRESS BAR + BACK TO TOP BUTTON =====
const progressBar = document.createElement("div");
progressBar.className = "progress-bar";
document.body.appendChild(progressBar);

const backToTop = document.createElement("button");
backToTop.className = "back-to-top";
backToTop.textContent = "↑";
backToTop.setAttribute("aria-label", "Back to top");
document.body.appendChild(backToTop);

window.addEventListener("scroll", function () {
    const scrolled = window.scrollY;
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
    const percent = maxScroll > 0 ? (scrolled / maxScroll) * 100 : 0;

    progressBar.style.width = percent + "%";
    backToTop.classList.toggle("show", scrolled > 600);
});

backToTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
});


// ===== 5. AUTO-UPDATING YEAR =====
document.getElementById("year").textContent = new Date().getFullYear();


// ===== 6. HERO CODE RAIN =====
const hero = document.querySelector(".hero");
const canvas = document.createElement("canvas");
canvas.className = "hero-canvas";
hero.prepend(canvas);

const ctx = canvas.getContext("2d");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const chars = "01{}[]<>/;=$#ABCDEF0123456789".split("");
const fontSize = 16;
const trailLength = 18;
let trails = [];
let running = true;
let lastTime = 0;

function resizeCanvas() {
    const ratio = window.devicePixelRatio || 1;
    canvas.width = hero.offsetWidth * ratio;
    canvas.height = hero.offsetHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0); // keeps characters sharp on Retina screens

    // One stream per column, each remembering its last few characters
    const columns = Math.floor(hero.offsetWidth / fontSize);
    trails = [];
    for (let i = 0; i < columns; i++) {
        trails.push({ y: Math.random() * -50, chars: [] });
    }
}

function draw(time) {
    if (!running || reduceMotion) return;
    requestAnimationFrame(draw);

    // Slow it down to about 20 frames per second
    if (time - lastTime < 50) return;
    lastTime = time;

    const w = hero.offsetWidth;
    const h = hero.offsetHeight;

    // Wipe the canvas completely each frame, so no ghosts are left behind
    ctx.clearRect(0, 0, w, h);
    ctx.font = fontSize + "px monospace";

    trails.forEach(function (trail, i) {
        // Add a new character to the stream, keep only the last 18
        trail.chars.push(chars[Math.floor(Math.random() * chars.length)]);
        if (trail.chars.length > trailLength) {
            trail.chars.shift();
        }

        // Draw the stream: oldest characters faintest, newest brightest
        const x = i * fontSize;
        for (let k = 0; k < trail.chars.length; k++) {
            const row = trail.y - (trail.chars.length - 1 - k);
            const alpha = ((k + 1) / trail.chars.length) * 0.45;
            ctx.fillStyle = "rgba(125, 211, 252, " + alpha + ")";
            ctx.fillText(trail.chars[k], x, row * fontSize);
        }

        // Once the whole stream has left the bottom, sometimes restart it at the top
        if ((trail.y - trailLength) * fontSize > h && Math.random() > 0.975) {
            trail.y = 0;
            trail.chars = [];
        }
        trail.y++;
    });
}

// Pause when the hero is scrolled out of view (saves battery)
const heroObserver = new IntersectionObserver(function (entries) {
    const visible = entries[0].isIntersecting;
    if (visible && !running) {
        running = true;
        requestAnimationFrame(draw);
    } else if (!visible) {
        running = false;
    }
});
heroObserver.observe(hero);

window.addEventListener("resize", resizeCanvas);
resizeCanvas();
requestAnimationFrame(draw);


// ===== 7. FLOATING CODE IN THE PAGE BACKGROUND =====
const commands = [
    "ping 8.8.8.8",
    "ipconfig /all",
    "sudo apt update",
    "git commit -m \"update\"",
    "ssh admin@server",
    "SELECT * FROM users;",
    "def predict(x):",
    "nslookup google.com",
    "netstat -an",
    "import tensorflow as tf",
    "tracert 1.1.1.1",
    "systemctl restart nginx",
    "model.fit(X_train, y_train)",
    "chkdsk C: /f",
    "<div class=\"app\">",
    "console.log(\"Hello\");"
];

const codeBg = document.createElement("div");
codeBg.className = "code-bg";
document.body.appendChild(codeBg);

commands.forEach(function (command, index) {
    const line = document.createElement("span");
    line.textContent = command;
    // Give each command its own lane across the screen, with a little randomness
    line.style.left = (index / commands.length) * 88 + Math.random() * 3 + "%";
    line.style.fontSize = (12 + Math.random() * 6) + "px";
    line.style.animationDuration = (25 + Math.random() * 20) + "s";
    // A negative delay starts each line partway through, so the screen isn't empty on load
    line.style.animationDelay = (-Math.random() * 40) + "s";
    codeBg.appendChild(line);
});
// ===== 8. TERMINAL TYPING EFFECT =====
const typedEl = document.getElementById("typed");
const ticketLines = [
    "ticket #1042: printer offline → resolved ✓",
    "ticket #1043: password reset → resolved ✓",
    "ticket #1044: new laptop setup → done ✓",
    "ticket #1045: Wi-Fi keeps dropping → fixed ✓",
    "az login → studying for AZ-900 ☁️"
];

if (reduceMotion) {
    typedEl.textContent = ticketLines[0];
} else {
    let lineIndex = 0;
    let charIndex = 0;
    let deleting = false;

    function typeLoop() {
        const line = ticketLines[lineIndex];

        if (!deleting) {
            charIndex++;
            typedEl.textContent = line.slice(0, charIndex);
            if (charIndex === line.length) {
                deleting = true;
                setTimeout(typeLoop, 1800); // pause on the finished line
                return;
            }
            setTimeout(typeLoop, 45);
        } else {
            charIndex--;
            typedEl.textContent = line.slice(0, charIndex);
            if (charIndex === 0) {
                deleting = false;
                lineIndex = (lineIndex + 1) % ticketLines.length;
            }
            setTimeout(typeLoop, 20);
        }
    }

    setTimeout(typeLoop, 1200);
}