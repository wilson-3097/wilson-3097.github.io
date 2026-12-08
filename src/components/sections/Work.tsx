"use client";
import { useState } from "react";
import { PROJECTS, type Project } from "@/lib/data";
import SectionHead from "../ui/SectionHead";
import TechLogo from "../ui/TechLogo";

const TECH_LOGO: Record<string, string> = { TypeScript: "typescript", ClickHouse: "clickhouse", Langfuse: "trace", Gemini: "googlegemini", Claude: "claude", Evals: "eval" };

/** Grayscale CSS mini-UIs. They hint at what each product does; no numbers or screenshots are invented. */
function Inner({ kind }: { kind: Project["ui"] }) {
  if (kind === "flow")
    return (
      <div className="mu">
        <div className="mu-bar"><i /><i /><i /><b>Unit planner</b></div>
        {["Week 1", "Week 2", "Week 3", "Week 4"].map((w, i) => (
          <div key={w} className="mu-row" style={{ ["--k" as string]: i }}>
            <span>{w}</span><em style={{ width: `${55 + ((i * 17) % 40)}%` }} />
          </div>
        ))}
        <div className="mu-chip">Generate flow</div>
      </div>
    );
  if (kind === "stack")
    return (
      <div className="mu">
        <div className="mu-bar"><i /><i /><i /><b>toddle-backend</b></div>
        <div className="mu-flow">
          {["Weekly planners", "Unit planning", "Planning Insights", "And more: 12 modules"].map((l, i) => (
            <div key={l} style={{ ["--k" as string]: i }}>{l}</div>
          ))}
        </div>
        <div className="mu-chip">Zero-downtime migrations</div>
      </div>
    );
  if (kind === "hub")
    return (
      <div className="mu">
        <div className="mu-bar"><i /><i /><i /><b>Assistant</b></div>
        <div className="mu-flow">
          {["Curriculum Design Assistant", "Curriculum Insights", "Curriculum Publishing", "Student Plans"].map((l, i) => (
            <div key={l} style={{ ["--k" as string]: i }}>{l}</div>
          ))}
        </div>
        <div className="mu-chip">One assistant</div>
      </div>
    );
  if (kind === "tree")
    return (
      <div className="mu">
        <div className="mu-bar"><i /><i /><i /><b>claude-agentic-harness/</b></div>
        <ul className="mu-tree" aria-hidden="true">
          {[
            [0, "agents/", "10 agents, one file each"],
            [0, "skills/review-loop/", "one-command loop"],
            [0, "src/", "TypeScript"],
            [1, "plugin.ts", ""],
            [1, "install.ts", ""],
            [0, "plugin/", ""],
            [0, ".claude-plugin/marketplace.json", "plugin install"],
            [0, "docs/DESIGN.md", ""],
          ].map(([lvl, name, note], i) => (
            <li key={name as string} style={{ ["--k" as string]: i, paddingLeft: (lvl as number) * 18 }}>
              <span className="tn">{name}</span>{note && <em>{note}</em>}
            </li>
          ))}
        </ul>
        <p className="mu-note">Read-only reviewers (disallowedTools)</p>
      </div>
    );
  return (
    <div className="mu">
      <div className="mu-bar"><i /><i /><i /><b>Spec, tables, insights</b></div>
      <div className="mu-flow">
        {["Feature spec", "Approve", "ClickHouse tables", "Cited insights"].map((l, i) => (
          <div key={l} style={{ ["--k" as string]: i }}>{l}</div>
        ))}
      </div>
      <div className="mu-bars">{[40, 72, 55, 88, 64].map((h, i) => <i key={i} style={{ height: `${h}%`, ["--k" as string]: i }} />)}</div>
    </div>
  );
}

function MiniUI({ kind }: { kind: Project["ui"] }) {
  const [run, setRun] = useState(0);
  return (
    <>
      <button className="lbl" onClick={() => setRun((r) => r + 1)} aria-label="Replay the animation">Replay</button>
      <div key={run} className="mu-wrap" aria-hidden="true"><Inner kind={kind} /></div>
    </>
  );
}

export default function Work() {
  const [open, setOpen] = useState(0);
  return (
    <section id="work" className="sec work" aria-labelledby="work-h">
      <div className="wrap">
        <SectionHead n="03" label="Selected work">
          <span id="work-h">Time <em>given back.</em></span>
        </SectionHead>
      </div>
      <div className="wrap">
        <div className="gallery rv" role="list">
          {PROJECTS.map((p, i) => {
            const on = open === i;
            return (
              <article key={p.id} role="listitem" style={{ ["--pc" as string]: p.accent }} className={`panel${on ? " on" : ""}`} onMouseEnter={() => window.matchMedia("(hover:hover)").matches && setOpen(i)}>
                <button className="whead" aria-expanded={on} aria-controls={`pn-${p.id}`} onClick={() => setOpen(i)} onFocus={() => setOpen(i)} tabIndex={on ? -1 : 0}>
                  <span className="hn mono">{p.index}</span>
                  <span className="ht">{p.title}</span>
                  <span className="plus" aria-hidden="true">+</span>
                </button>
                <div className="body" id={`pn-${p.id}`}>
                  <div className="inner">
                    <div className="l">
                      <p className="kick">{p.kicker}</p>
                      <h3>{p.title}</h3>
                      <p className="desc">{p.description}</p>
                      {p.why && <p className="why">{p.why}</p>}
                      <ul className="feat">{p.features.slice(0, 4).map((f) => <li key={f}>{f}</li>)}</ul>
                      {p.tech.length > 0 && (
                        <ul className="tech" aria-label="Technologies">
                          {p.tech.map((t) => (
                            <li key={t}>{TECH_LOGO[t] && <TechLogo name={TECH_LOGO[t]} size={16} />}{t}</li>
                          ))}
                        </ul>
                      )}
                      {p.github && (
                        <a className="btn btn-primary" href={p.github} target="_blank" rel="noopener noreferrer">View on GitHub</a>
                      )}
                    </div>
                    <div className="r" role="group" aria-label={`Illustrative interface for ${p.title}`}>
                      <MiniUI kind={p.ui} />
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
      <style>{`
        .gallery{display:flex;flex-direction:column;gap:10px;margin-top:48px}
        .panel{position:relative;background:var(--card);border-radius:26px;box-shadow:inset 0 0 0 1px var(--line);overflow:hidden;transition:box-shadow .6s var(--ease)}
        .panel.on{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--pc) 40%,transparent),0 40px 80px -36px var(--pc)}
        .panel:hover .hn{transform:scale(1.2)}
        .hn{transition:transform .4s var(--ease)}
        .kick{font:600 14px var(--f-sans),system-ui,sans-serif;color:var(--ink-2)}
        .whead{display:flex;align-items:center;gap:16px;width:100%;padding:20px 22px;text-align:left}
        .hn{font-size:13px;font-weight:700;color:color-mix(in srgb,var(--pc) 65%,#000)}
        .ht{font-family:var(--f-display),Georgia,serif;font-weight:400;font-size:21px;letter-spacing:0;flex:1}
        .plus{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;box-shadow:inset 0 0 0 1px var(--line);font-size:20px;transition:transform .6s var(--ease),background .3s,color .3s}
        .whead:hover .plus{transform:rotate(90deg);background:var(--ink);color:#fff}
        .panel.on .whead{display:none}
        .body{display:grid;grid-template-rows:0fr;transition:grid-template-rows .7s var(--ease)}
        .panel.on .body{grid-template-rows:1fr}
        .inner{overflow:hidden;min-height:0;display:grid;grid-template-columns:minmax(0,1fr);gap:24px;padding:0 22px;transition:padding .7s var(--ease)}
        .panel.on .inner{padding:24px 22px 28px}
        .l{display:flex;flex-direction:column;gap:12px;align-items:flex-start}
        .l h3{font-family:var(--f-display),Georgia,serif;font-weight:400;font-size:clamp(30px,3.2vw,48px);letter-spacing:0;line-height:.95}
        .desc{color:var(--ink-2);font-size:15px;line-height:1.5}
        .feat{display:grid;gap:8px 20px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));width:100%;font-size:14px}
        .feat li{padding-left:16px;position:relative}
        .feat li::before{content:"";position:absolute;left:0;top:.6em;width:7px;height:7px;border-radius:2px;background:var(--pc);transform:rotate(45deg)}
        .tech{display:flex;flex-wrap:wrap;gap:8px}
        .tech li{display:flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:999px;box-shadow:inset 0 0 0 1px var(--line);font-size:14px}
        .tech svg{color:var(--ink-2)}
        .r{min-width:0;position:relative;border-radius:22px;background:radial-gradient(circle at 1px 1px,color-mix(in srgb,var(--pc) 35%,transparent) 1px,transparent 1.4px) 0 0/18px 18px,linear-gradient(150deg,color-mix(in srgb,var(--pc) 24%,#fff),color-mix(in srgb,var(--pc) 7%,#fff));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--pc) 35%,transparent);padding:14px;min-height:260px;display:flex;flex-direction:column;clip-path:inset(0 100% 0 0 round 20px);transition:clip-path 1s var(--ease) .15s}
        .panel.on .r{clip-path:inset(0 0 0 0 round 20px)}
        .lbl{position:absolute;right:14px;top:12px;height:30px;padding:0 14px;border-radius:999px;font:600 14px var(--f-sans),system-ui,sans-serif;background:var(--pc);color:#fff;z-index:2;transition:transform .3s var(--ease),filter .3s}
        .lbl:hover{transform:scale(1.06);filter:brightness(1.08)}
                @media (min-width:1200px) and (max-height:780px){.desc{font-size:14px}.feat li:nth-child(n+3){display:none}.l{gap:8px}}
        .mu-wrap{flex:1;display:flex;flex-direction:column}
        .mu{flex:1;display:flex;flex-direction:column;justify-content:flex-start;gap:12px;font-size:13px;margin-top:40px}
        .mu-bar{display:flex;align-items:center;gap:6px;padding-bottom:8px;border-bottom:1px solid var(--line)}
        .mu-bar i{width:9px;height:9px;border-radius:50%;background:var(--pc)}
        .mu-bar b{margin-left:8px;font:500 11px var(--f-mono),monospace;color:var(--mute)}
        .mu-row,.mu-flow div,.mu-tree li,.mu-bars i{transition:transform .35s var(--ease),box-shadow .35s}
        .mu-row:hover,.mu-flow div:hover{transform:translateX(6px);box-shadow:inset 0 0 0 1.5px var(--pc),0 10px 24px -12px var(--pc)}
        .mu-bars i:hover{filter:brightness(1.2)}
        .mu-row{display:flex;align-items:center;gap:12px;background:#fff;border-radius:12px;padding:12px;box-shadow:inset 0 0 0 1px var(--line);animation:rise .8s var(--ease) both;animation-delay:calc(var(--k)*120ms + .4s)}
        .mu-row span{width:52px;color:var(--mute);font-size:11px}
        .mu-row em{height:8px;border-radius:99px;background:linear-gradient(90deg,var(--pc),color-mix(in srgb,var(--pc) 25%,#fff))}
        .mu-chip{align-self:flex-start;background:var(--pc);color:#fff;border-radius:99px;padding:7px 14px;font-weight:600}
        .mu-tree{background:#0f1a2e;border-radius:12px;padding:14px;color:#d9d7d2;font:12px/1.8 var(--f-mono),monospace;overflow:hidden}
        .mu-tree li{overflow:hidden;text-overflow:ellipsis;animation:rise .7s var(--ease) both;animation-delay:calc(var(--k)*120ms + .4s);white-space:nowrap}
        .mu-tree .tn::before{content:"> ";color:var(--pc)}
        .mu-tree li:hover{color:#fff;transform:translateX(6px)}
        .mu-tree em{font-style:normal;color:var(--faint);margin-left:10px}
        .mu-note{font:500 11px var(--f-mono),monospace;color:var(--mute)}
        .why{font-weight:700;font-size:15px;letter-spacing:0}
        .mu-term{background:var(--ink);border-radius:12px;padding:14px;color:#d9d7d2;font:12px/1.9 var(--f-mono),monospace}
        .mu-term p{animation:rise .8s var(--ease) both;animation-delay:calc(var(--k)*160ms + .4s)}
        .mu-term span{color:var(--faint)}
        .mu-dots{display:grid;grid-template-columns:repeat(10,1fr);gap:6px}
        .mu-dots i{aspect-ratio:1;border-radius:50%;background:var(--pc);opacity:.8;animation:rise .6s var(--ease) both;animation-delay:calc(var(--k)*60ms + .6s)}
        .mu-flow{display:grid;gap:8px}
        .mu-flow div{background:#fff;border-radius:12px;padding:10px 12px;box-shadow:inset 0 0 0 1px var(--line);font-weight:500;animation:rise .8s var(--ease) both;animation-delay:calc(var(--k)*140ms + .4s)}
        .mu-bars{flex:1;min-height:70px;display:flex;align-items:flex-end;gap:8px}
        .mu-bars i{flex:1;border-radius:6px 6px 0 0;background:var(--pc);opacity:.85;transform-origin:bottom;animation:grow .9s var(--ease) both;animation-delay:calc(var(--k)*90ms + .6s)}
        @keyframes rise{from{opacity:0;transform:translateY(10px)}}
        @keyframes grow{from{transform:scaleY(0)}}
        @media (min-width:1200px){
          .gallery{flex-direction:row;height:min(84svh,660px);gap:12px}
          .panel{flex:1;min-width:0;transition:flex .8s var(--ease),box-shadow .6s var(--ease)}
          .panel.on{flex:9}
          .whead{position:absolute;inset:0;flex-direction:column;align-items:center;justify-content:space-between;padding:24px 0;z-index:2}
          .panel.on .whead{display:flex;opacity:0;pointer-events:none}
          .ht{writing-mode:vertical-rl;transform:rotate(180deg);flex:1;display:flex;align-items:center;font-size:18px;white-space:nowrap;padding:18px 0}
          .hn{order:-1}
          .plus{order:3}
          .body{position:absolute;inset:0;display:block;opacity:0;pointer-events:none;transition:opacity .5s var(--ease)}
          .panel.on .body{opacity:1;pointer-events:auto;transition-delay:.25s}
          .inner{height:100%;grid-template-columns:minmax(0,1.15fr) minmax(0,.85fr);padding:30px 36px;overflow:hidden;gap:28px}
          .panel.on .inner{padding:30px 36px}
          .r{min-height:0;align-self:center}
          .l{justify-content:center}
        }
      `}</style>
    </section>
  );
}
