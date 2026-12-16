// about v6 styles: injected by section.ts as a <style> inside the overlay (so it goes with it). Prefix ab-. Reuses the shared .w-win kit classes as they are.
// Animations touch transform and opacity only. Ambient loops run only inside .w-win.fin and only when the section is not in reduced mode (.ab-rm kills them).
export const CSS = `
.ab-layer, .ab-col { pointer-events: none; }
.ab-col { position: absolute; left: max(var(--w-safe-left), clamp(20px, 3.4vw, 48px)); top: max(var(--w-safe-top), 44px); bottom: max(var(--w-safe-bottom), clamp(24px, 5vh, 56px)); width: min(400px, 34vw); display: grid; align-content: center; }
.ab-t { grid-area: 1 / 1; pointer-events: none; position: relative; }
.ab-t > :is(p, h2, h3, ul, span) { pointer-events: auto; user-select: text; }
.ab-t .w-h { font-size: clamp(26px, 2.6vw, 38px); margin: 0 0 14px; }
.ab-t h2.w-h { font-size: clamp(34px, 4vw, 60px); }
.ab-t .w-k { margin: 0 0 10px; } .ab-t .w-p { margin: 0 0 16px; } .ab-t .w-facts { margin: 0 0 14px; }
.ab-t .w-facts { flex-direction: column; align-items: flex-start; gap: 2px; } .ab-t .w-facts > li::before { display: none !important; }
.ab-big { display: flex; align-items: baseline; flex-wrap: wrap; gap: 4px 14px; margin: 0 0 14px; }
.ab-n { font: 700 clamp(64px, 7.4vw, 112px)/0.9 var(--w-display); letter-spacing: -0.04em; color: var(--grey); }
.ab-nu { font: 600 clamp(18px, 1.6vw, 24px)/1.15 var(--w-display); letter-spacing: -0.01em; color: var(--grey); }
.ab-stacked .ab-n { font-size: 64px; } .ab-stacked .ab-nu { font-size: 18px; } .ab-stacked .ab-big { margin-bottom: 8px; }
.ab-lab { position: absolute; left: 0; top: 0; text-align: center; font: 500 12.5px/1.2 var(--w-mono); color: rgba(223, 229, 232, 0.92); pointer-events: none; opacity: 0; visibility: hidden; will-change: transform, opacity; text-wrap: balance; }
.ab-t .w-tag { display: inline-block; padding: 4px 9px; border: 1px solid var(--wv-line); border-radius: 999px; }
.ab-stacked .ab-col { left: 16px; right: 16px; width: auto; top: max(var(--w-safe-top), 56px); bottom: calc(var(--ab-wh) + 20px); align-content: start; }
.ab-stacked .ab-t .w-h { font-size: 24px; margin-bottom: 8px; } .ab-stacked .ab-t h2.w-h { font-size: 34px; }
.ab-stacked .ab-t .w-p { font-size: 14px; margin-bottom: 10px; } .ab-stacked .ab-t .w-k { font-size: 12.5px; margin-bottom: 6px; } .ab-stacked .ab-t .w-facts { margin-bottom: 8px; font-size: 13px; }
.ab-stacked .w-win-body { padding: 10px; gap: 8px; }

@keyframes ab-glow { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
@keyframes ab-band { 0% { transform: translateX(-100%); opacity: 0; } 12%, 88% { opacity: 1; } 100% { transform: translateX(100%); opacity: 0; } }
.w-win.fin .ab-amb { animation: ab-glow 3.4s ease-in-out infinite; animation-delay: var(--d, 0s); }
.ab-rm .w-win .w-caret, .ab-rm .w-win .ab-amb, .ab-rm .w-win .ab-band, .ab-rm .w-win .ab-live { animation: none !important; }
.ab-lb { font: 500 11.5px/1.2 var(--w-mono); color: rgba(223, 229, 232, 0.82); white-space: nowrap; }
.ab-chip { display: inline-flex; align-items: center; gap: 8px; min-height: 28px; padding: 0 12px 0 9px; border: 1px solid var(--wv-line); border-radius: 999px; background: var(--wv-2); font: 500 11.5px/1 var(--w-mono); color: rgba(223, 229, 232, 0.9); opacity: 0; transform: translateY(4px); transition: opacity 160ms ease-out, transform 160ms ease-out; }
.ab-chip.on { opacity: 1; transform: none; }
.ab-ck { position: relative; width: 12px; height: 12px; flex: none; }
.ab-ck::after { content: ""; position: absolute; left: 3px; top: 0; width: 4px; height: 8px; border: solid var(--grey); border-width: 0 2px 2px 0; transform: rotate(45deg); }
.ab-live { flex: none; width: 9px; height: 9px; border-radius: 50%; background: var(--red); animation: ab-glow 1.6s ease-in-out infinite; }

/* 1: curriculum design assistant */
.ab-cda .w-win-body { gap: 14px; }
.ab-pr { display: flex; align-items: center; gap: 12px; }
.ab-field { flex: 1; min-width: 0; padding: 12px 14px; border: 1px solid rgba(223, 229, 232, 0.22); border-radius: 8px; background: var(--wv-0); }
.ab-field .w-bars { gap: 9px; }
.ab-wks { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.ab-wk { display: flex; flex-direction: column; gap: 10px; min-width: 0; min-height: 0; padding: 10px; border-radius: 10px; background: var(--wv-0); border: 1px solid var(--wv-line); }
.ab-wk > .ab-lb { opacity: 0.4; transition: opacity 160ms ease-out; } .ab-wk.on > .ab-lb { opacity: 1; }
.ab-cards { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
.ab-card { flex: var(--g, 1) 1 0; min-height: 0; display: flex; flex-direction: column; justify-content: center; gap: 8px; padding: 0 10px; border-radius: 6px; background: var(--wv-2); border: 1px solid var(--wv-line); box-shadow: inset 0 1px 0 var(--wv-top); opacity: 0; transform: translateY(6px); transition: opacity 180ms ease-out, transform 180ms ease-out; }
.ab-card.on { opacity: 1; transform: none; }
.ab-card .w-bar { height: 7px; }
.ab-stacked .ab-wks { gap: 6px; } .ab-stacked .ab-wk { padding: 6px; gap: 6px; } .ab-stacked .ab-card { padding: 0 6px; gap: 5px; } .ab-stacked .ab-lb { font-size: 11px; }

/* 2: curriculum insights */
.ab-tabs { position: relative; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); border-bottom: 1px solid var(--wv-line); }
.ab-tab { padding: 4px 0 11px; text-align: center; font: 500 12px/1.2 var(--w-mono); color: rgba(223, 229, 232, 0.55); overflow: hidden; text-overflow: ellipsis; transition: color 140ms ease-out; }
.ab-tab.on { color: var(--grey); }
.ab-ind { position: absolute; left: 0; bottom: -1px; width: 20%; height: 2px; border-radius: 1px; background: var(--red); opacity: 0; will-change: transform; }
.ab-cov { display: flex; align-items: center; justify-content: space-between; }
.ab-leg { display: flex; gap: 5px; } .ab-leg i { width: 14px; height: 8px; border-radius: 2px; background: var(--grey); }
.ab-tbl { position: relative; flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 10px; overflow: hidden; }
.ab-gp { flex: 1; min-height: 0; display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 12px; align-items: center; }
.ab-gc { height: 100%; display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); grid-template-rows: 1fr 1fr; gap: 5px; }
.ab-cell { position: relative; border-radius: 4px; border: 1px solid var(--wv-line); background: rgba(223, 229, 232, 0.04); overflow: hidden; }
.ab-cell b { position: absolute; inset: 0; background: var(--grey); opacity: 0; transition: opacity 240ms ease-out; }
.ab-band { position: absolute; top: 0; bottom: 0; left: 0; width: 18%; background: rgba(255, 255, 255, 0.07); opacity: 0; pointer-events: none; will-change: transform; }
.w-win.fin .ab-band { animation: ab-band 4.2s linear infinite; }
.ab-stacked .ab-gp { grid-template-columns: 72px minmax(0, 1fr); gap: 6px; } .ab-stacked .ab-gc { gap: 3px; } .ab-stacked .ab-tab { font-size: 10.5px; padding-bottom: 8px; } .ab-stacked .ab-lb { font-size: 10.5px; }

/* 3: curriculum publishing */
.ab-pub .w-win-body { gap: 12px; }
.ab-hd { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 28px; }
.ab-sts { display: flex; align-items: center; gap: 9px; }
.ab-sts .ab-chip { opacity: 1; transform: none; }
.ab-sts .ab-pub-w { position: relative; display: inline-grid; align-items: center; }
.ab-sts .ab-pub-w > * { grid-area: 1 / 1; transition: opacity 160ms ease-out; }
.ab-sts .ab-pub-t { opacity: 0; } .ab-sts.on .ab-pub-t { opacity: 1; } .ab-sts.on .w-bar { opacity: 0; }
.ab-cols { display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.1fr) minmax(0, 1.5fr); gap: 22px; }
.ab-tr { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 10px; }
.ab-bd { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.1fr) minmax(0, 1.5fr); gap: 22px; align-items: stretch; }
.ab-us { position: relative; display: flex; flex-direction: column; gap: 8px; min-height: 0; }
.ab-us::before { content: ""; position: absolute; left: -11px; top: 25%; bottom: 25%; width: 1px; background: rgba(223, 229, 232, 0.3); opacity: 0; transition: opacity 160ms ease-out; }
.ab-us:has(.on)::before { opacity: 1; }
.ab-ss { display: flex; flex-direction: column; gap: 8px; min-height: 0; }
.ab-nd { position: relative; flex: 1; min-height: 0; display: flex; align-items: center; gap: 10px; padding: 0 12px; border-radius: 8px; background: var(--wv-2); border: 1px solid var(--wv-line); box-shadow: inset 0 1px 0 var(--wv-top); opacity: 0; transform: translateX(-6px); transition: opacity 160ms ease-out, transform 160ms ease-out; }
.ab-nd.on { opacity: 1; transform: none; }
.ab-nd i.w-bar { flex: 1; } .ab-nd .sq { flex: none; width: 10px; height: 10px; border-radius: 3px; background: rgba(223, 229, 232, 0.5); }
.ab-nd.c { background: var(--wv-3); }
.ab-bd > .ab-nd.c { align-self: center; flex: none; height: 52%; }
.ab-nd.c::after { content: ""; position: absolute; left: 100%; top: 50%; width: 11px; height: 1px; background: rgba(223, 229, 232, 0.3); }
.ab-nd.u::before { content: ""; position: absolute; right: 100%; top: 50%; width: 11px; height: 1px; background: rgba(223, 229, 232, 0.3); }
.ab-nd.u::after { content: ""; position: absolute; left: 100%; top: 50%; width: 22px; height: 1px; background: rgba(223, 229, 232, 0.3); }
.ab-sr { flex: 1; min-height: 0; display: flex; gap: 8px; align-items: center; }
.ab-pl { flex: 1; height: 100%; max-height: 100%; border-radius: 6px; border: 1px solid var(--wv-line); background: var(--wv-2); display: grid; place-items: center; opacity: 0; transform: translateX(-6px); transition: opacity 160ms ease-out, transform 160ms ease-out; }
.ab-pl i { width: 56%; height: 6px; border-radius: 3px; background: rgba(223, 229, 232, 0.4); }
.ab-pl.on { opacity: 1; transform: none; }
.ab-stacked .ab-cols, .ab-stacked .ab-bd { gap: 14px; } .ab-stacked .ab-us::before { left: -7px; } .ab-stacked .ab-nd.c::after, .ab-stacked .ab-nd.u::before { width: 7px; } .ab-stacked .ab-nd.u::after { width: 14px; }
.ab-stacked .ab-nd { padding: 0 7px; gap: 6px; } .ab-stacked .ab-sr { gap: 4px; } .ab-stacked .ab-tr, .ab-stacked .ab-us, .ab-stacked .ab-ss { gap: 5px; }

/* 4: student plans */
.ab-who { display: flex; align-items: center; gap: 14px; }
.ab-nr { display: flex; align-items: center; gap: 12px; }
.ab-nr .w-bar { flex: none; }
.ab-av { flex: none; width: 58px; height: 58px; border-radius: 14px; background: var(--wv-3); border: 1px solid var(--wv-line); box-shadow: inset 0 1px 0 var(--wv-top); }
.ab-nm { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.ab-grs { flex: 1; min-height: 0; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.ab-gr { display: flex; flex-direction: column; gap: 8px; min-height: 0; padding: 12px; border-radius: 10px; background: var(--wv-0); border: 1px solid var(--wv-line); }
.ab-gr > .w-bar { height: 10px; flex: none; opacity: 0; transition: opacity 160ms ease-out; } .ab-gr.on > .w-bar { opacity: 1; }
.ab-rs { flex: 1; min-height: 0; display: flex; flex-direction: column; gap: 8px; }
.ab-rw { flex: 1; min-height: 0; display: flex; align-items: center; gap: 12px; padding: 0 12px; border-radius: 8px; background: var(--wv-2); border: 1px solid var(--wv-line); box-shadow: inset 0 1px 0 var(--wv-top); opacity: 0; transform: translateY(6px); transition: opacity 160ms ease-out, transform 160ms ease-out; }
.ab-rw.on { opacity: 1; transform: none; }
.ab-bx { position: relative; flex: none; width: 18px; height: 18px; border-radius: 5px; border: 1px solid rgba(223, 229, 232, 0.45); }
.ab-bx::after { content: ""; position: absolute; left: 5px; top: 1px; width: 5px; height: 10px; border: solid var(--grey); border-width: 0 2px 2px 0; transform: rotate(45deg) scale(0); transition: transform 140ms ease-out; }
.ab-rw.ok .ab-bx::after { transform: rotate(45deg) scale(1); }
.ab-rw .ab-ls { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 6px; } .ab-rw .w-bar { height: 7px; }
.ab-stacked .ab-nr { display: flex; align-items: center; gap: 12px; }
.ab-nr .w-bar { flex: none; }
.ab-av { width: 44px; height: 44px; border-radius: 10px; } .ab-stacked .ab-grs { gap: 8px; } .ab-stacked .ab-gr { padding: 8px; gap: 5px; } .ab-stacked .ab-rs { gap: 5px; } .ab-stacked .ab-rw { padding: 0 8px; gap: 8px; }
@media (prefers-reduced-motion: reduce) { .w-win .ab-amb, .w-win .ab-band, .w-win .ab-live, .w-win .ab-card, .w-win .ab-nd, .w-win .ab-rw, .w-win .ab-pl, .w-win .ab-cell b, .w-win .ab-chip { animation: none !important; transition: none !important; } }
`;
