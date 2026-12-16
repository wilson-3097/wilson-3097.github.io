// Shared interface behaviour for the primary red pill (.w-btn / .hero-pill / .ct-pill): label roll and the magnetic pull (pointer devices only, capped at 8 px).
// Elements are enhanced as they appear in any section overlay; sections need no changes.
const SEL = ".w-btn,.hero-pill,.ct-pill", CAP = 8;
const fine = matchMedia("(hover: hover) and (pointer: fine)").matches, reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const mags = new Set();
let raf = 0;
function enhance(el) {
    if (el.dataset.btn)
        return;
    el.dataset.btn = "1";
    const text = el.textContent ?? "";
    el.textContent = "";
    const roll = document.createElement("span");
    roll.className = "w-bl";
    const a = document.createElement("span"), b = document.createElement("span");
    a.textContent = text;
    b.textContent = text;
    b.setAttribute("aria-hidden", "true");
    roll.append(a, b);
    el.appendChild(roll);
    if (fine && !reduced)
        mags.add({ el, lab: roll, x: 0, y: 0, tx: 0, ty: 0 });
}
function loop() {
    let live = false;
    for (const m of mags) {
        if (!m.el.isConnected) {
            mags.delete(m);
            continue;
        }
        m.x += (m.tx - m.x) * 0.1;
        m.y += (m.ty - m.y) * 0.1;
        if (Math.abs(m.x) > 0.02 || Math.abs(m.y) > 0.02 || m.tx || m.ty)
            live = true;
        m.el.style.translate = `${m.x.toFixed(2)}px ${m.y.toFixed(2)}px`;
        m.lab.style.translate = `${(-m.x * 0.6).toFixed(2)}px ${(-m.y * 0.6).toFixed(2)}px`;
    }
    raf = live ? requestAnimationFrame(loop) : 0;
}
export function initButtons() {
    const scan = () => document.querySelectorAll(SEL).forEach(enhance);
    scan();
    new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
    if (!fine || reduced)
        return;
    addEventListener("pointermove", (e) => {
        for (const m of mags) {
            const r = m.el.getBoundingClientRect();
            if (!r.width)
                continue;
            const dx = e.clientX - (r.left + r.width / 2) + m.x, dy = e.clientY - (r.top + r.height / 2) + m.y; // offset from the rest centre
            const inside = Math.hypot(dx, dy) < r.width * 0.7;
            m.tx = inside ? Math.max(-CAP, Math.min(CAP, dx * 0.3)) : 0;
            m.ty = inside ? Math.max(-CAP, Math.min(CAP, dy * 0.3)) : 0;
        }
        if (!raf)
            raf = requestAnimationFrame(loop);
    });
}
