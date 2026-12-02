// Neon outline office. Every selector stays under .grid-office.
export const GRID_CSS = String.raw`
.grid-office{--cy:#3fe6ff;--am:#ffb02e;--gr:#4dffa6;--vi:#b98cff;background-color:#03060a;color:#d5f4fb;min-height:100vh;padding:20px 16px 40px;
background-image:linear-gradient(rgba(63,230,255,.055) 1px,transparent 1px),linear-gradient(90deg,rgba(63,230,255,.055) 1px,transparent 1px);background-size:36px 36px}
.grid-office .wrap{max-width:1240px;margin:0 auto;display:grid;gap:16px}
.grid-office h2,.grid-office h3{font-weight:600;letter-spacing:.08em;text-transform:uppercase}
.grid-office h2{font-size:14px}.grid-office h3{font-size:11px;color:#86b9c5;margin-bottom:8px}
.grid-office .dim{color:#86b9c5;font-size:12px;line-height:1.5}
.grid-office .err{color:var(--am);font-size:13px}
.grid-office .stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.grid-office .stat{border:1px solid rgba(63,230,255,.35);border-radius:4px;padding:10px 14px;font-size:12px;color:#a5d3dd}
.grid-office .stat b{display:block;font-size:26px;line-height:1.2;color:#eafcff;font-weight:600}
.grid-office a.stat{border-color:var(--am);box-shadow:0 0 14px rgba(255,176,46,.18)}
.grid-office .rooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:16px}
.grid-office .card{--c:var(--cy);position:relative;border:1px solid color-mix(in srgb,var(--c) 65%,transparent);border-radius:4px;background:rgba(3,10,16,.82);padding:14px;min-width:0}
.grid-office .room{display:flex;flex-direction:column;gap:10px;box-shadow:0 0 16px color-mix(in srgb,var(--c) 14%,transparent),inset 0 0 24px color-mix(in srgb,var(--c) 6%,transparent);transition:box-shadow .2s}
.grid-office .room:hover,.grid-office .room:focus-within{box-shadow:0 0 26px color-mix(in srgb,var(--c) 45%,transparent),inset 0 0 24px color-mix(in srgb,var(--c) 10%,transparent)}
.grid-office .room h2 a{color:var(--c)}
.grid-office .room h2 a::after{content:"";position:absolute;inset:0}
.grid-office .top{display:flex;justify-content:space-between;gap:10px;align-items:baseline}
.grid-office .star{font-size:13px;line-height:1.4;color:#b9dde5;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:36px}
.grid-office .crew{display:flex;flex-wrap:wrap;gap:6px 10px;border-bottom:1px solid color-mix(in srgb,var(--c) 45%,transparent);padding-bottom:8px}
.grid-office .agent{width:72px;text-align:center;font-size:10px;line-height:1.25;color:#b9dde5}
.grid-office .agent svg{display:block;width:52px;height:56px;margin:0 auto 2px;fill:none;stroke:var(--c);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 3px color-mix(in srgb,var(--c) 60%,transparent))}
.grid-office .agent small{display:block;color:#7fa9b4;font-size:9px}
.grid-office .agent.dev svg{stroke:#eafcff}
.grid-office .agent.dev.on .screen{fill:var(--gr);stroke:var(--gr);animation:gridPulse 1.4s ease-in-out infinite}
.grid-office .signals{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:#7fa9b4;margin-top:auto}
.grid-office .signals i{display:inline-block;width:8px;height:8px;border:1px solid currentColor;margin-right:5px;vertical-align:0}
.grid-office .signals .need{color:var(--am)}.grid-office .signals .wip{color:var(--gr)}.grid-office .signals .back{color:var(--vi)}.grid-office .signals .queue{color:var(--cy)}
.grid-office .signals .lit i{background:currentColor;box-shadow:0 0 8px currentColor}
.grid-office .signals .zero{color:#6f949e}
.grid-office .hold{--c:#7d929a;border-style:dashed;box-shadow:none}
.grid-office .hold .agent svg{filter:none;opacity:.55}
.grid-office .badge{border:1px solid currentColor;border-radius:3px;padding:1px 6px;font-size:10px;color:var(--am);letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}
.grid-office .lanes{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:16px}
.grid-office .lanes ul{display:grid;gap:8px;font-size:13px;line-height:1.35;max-height:320px;overflow:auto}
.grid-office .lanes li a{color:var(--c)}
.grid-office .more{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:12px;color:#a5d3dd}
@keyframes gridPulse{50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.grid-office *{animation:none!important;transition:none!important}}
`;
