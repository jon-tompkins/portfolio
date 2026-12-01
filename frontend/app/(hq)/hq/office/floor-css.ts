// Scoped copy of the floor stylesheet. Selectors stay under .hq-office so they do not restyle the rest of HQ.
export const OFFICE_CSS = String.raw`
.hq-office {
    --ink: #1c1916;
    --ink-soft: #5a534c;
    --paper: #f6f1e8;
    --stage: #161310;
    --oak: #c4a06a;
    --oak-dark: #9a7548;
    --oak-line: rgba(90,50,20,.18);
    --frame: #1e1c1a;
    --glass: rgba(186, 214, 222, .28);
    --brass: #c4a15a;
    --green: #2fba62;
    --amber: #e0a01a;
    --red: #e0543c;
    --badge: #d24b2e;
    --claude: #c47a3a;
  }.hq-office, .hq-office * { box-sizing: border-box; margin: 0; padding: 0; }.hq-office, .hq-office {
    background: var(--stage);
    color: var(--paper);
    font-family: Outfit, "Segoe UI", system-ui, sans-serif;
    -webkit-font-smoothing: antialiased;
  }.hq-office .stage { width: 1920px; margin: 0 auto; padding: 18px 20px 14px; }.hq-office header {
    display: flex; justify-content: space-between; gap: 16px;
    align-items: flex-end; flex-wrap: wrap; margin-bottom: 12px; padding: 0 6px;
  }.hq-office .title-block h1 {
    font-family: Fraunces, Georgia, serif;
    font-weight: 600; font-size: 30px; letter-spacing: -.02em; line-height: 1.05;
  }.hq-office .title-block h1 span { font-weight: 500; font-size: 16px; letter-spacing: .14em; text-transform: uppercase; color: #c4b7a4; margin-left: 10px; }.hq-office .title-block p { color: #c8bba8; font-size: 12.5px; margin-top: 5px; max-width: 860px; line-height: 1.4; }.hq-office .ticker { display: flex; flex-wrap: wrap; gap: 8px; justify-content: flex-end; }.hq-office .stat {
    display: flex; align-items: center; gap: 6px;
    background: rgba(255,255,255,.08);
    border-radius: 999px;
    padding: 5px 10px;
    font-size: 12px;
    color: #e8dcc8;
  }.hq-office .stat b { color: #f6f0e6; }.hq-office .floor {
    position: relative;
    width: 1880px;
    height: 1124px;
    margin: 0 auto;
    background:
      repeating-linear-gradient(90deg, var(--oak-line) 0 1px, transparent 1px 28px),
      repeating-linear-gradient(0deg, var(--oak-line) 0 1px, transparent 1px 7px),
      linear-gradient(180deg, #d2b07a, #c19960);
    border-radius: 6px;
    box-shadow: inset 0 0 0 8px #3d3126, 0 22px 50px rgba(0,0,0,.45);
    overflow: hidden;
  }.hq-office .windows {
    position: absolute; left: 16px; right: 16px; top: 0; height: 10px; z-index: 4;
    background: repeating-linear-gradient(90deg, #8fb4c4 0 46px, #6a8fa0 46px 48px);
    box-shadow: inset 0 -2px 0 rgba(255,255,255,.25);
  }.hq-office .corridor {
    position: absolute;
    background: transparent;
    pointer-events: none;
    z-index: 2;
  }.hq-office .runner {
    position: absolute; left: 20px; right: 20px; top: 18px; height: 32px;
    background: linear-gradient(180deg, #8a3a32, #6b2e28);
    border-radius: 2px; opacity: .88;
    box-shadow: 0 2px 0 rgba(0,0,0,.12);
  }.hq-office .plant {
    position: absolute; z-index: 3; text-align: center;
    font-size: 8px; font-weight: 600; color: #4a3a28; letter-spacing: .04em;
  }.hq-office .plant .pot { width: 14px; height: 10px; margin: 16px auto 0; background: #8a4a2e; border-radius: 0 0 4px 4px; position: relative; }.hq-office .plant .leaves { position: absolute; left: 50%; top: 0; width: 28px; height: 20px; transform: translateX(-50%); }.hq-office .plant .leaves i { position: absolute; background: #3d8f4a; border-radius: 12px 0; width: 12px; height: 16px; }.hq-office .plant .leaves i:first-child { left: 2px; top: 0; }.hq-office .plant .leaves i:last-child { right: 2px; top: 3px; background: #4eaa58; transform: scaleX(-1); }.hq-office .room {
    position: absolute;
    overflow: hidden;
    color: var(--ink);
  }.hq-office .glass {
    border: 3px solid var(--frame);
    box-shadow: inset 0 0 0 1px rgba(190,220,228,.5);
    background:
      linear-gradient(rgba(255,255,255,.04) 1px, transparent 1px),
      linear-gradient(90deg, rgba(255,255,255,.04) 1px, transparent 1px),
      var(--carpet, #efe8da);
    background-size: 16px 16px, 16px 16px, auto;
  }.hq-office .glass.door-s { clip-path: none; }.hq-office .door {
    position: absolute; z-index: 5;
    background: var(--oak);
    box-shadow: inset 0 0 0 2px var(--frame);
  }.hq-office .door.s { bottom: -3px; height: 8px; width: 36px; left: 50%; transform: translateX(-50%); }.hq-office .door.e { right: -3px; width: 8px; height: 36px; top: 55%; }.hq-office .door.w { left: -3px; width: 8px; height: 36px; top: 55%; }.hq-office .plate {
    position: relative; z-index: 3;
    display: flex; justify-content: space-between; align-items: flex-start; gap: 6px;
    padding: 7px 8px 5px;
    background: linear-gradient(180deg, rgba(28,24,20,.92), rgba(28,24,20,.84));
    color: #f3eadc;
  }.hq-office .plate h2 {
    font-family: Fraunces, Georgia, serif;
    font-size: 15px; font-weight: 600; letter-spacing: -.01em;
    display: flex; align-items: center; gap: 7px; line-height: 1.1;
  }.hq-office .plate .suite-no { font-family: Outfit, sans-serif; font-size: 9px; letter-spacing: .12em; text-transform: uppercase; color: var(--brass); font-weight: 600; margin-right: 2px; }.hq-office .state { font-size: 9px; letter-spacing: .08em; text-transform: uppercase; color: #cbbba6; font-weight: 600; margin-top: 2px; }.hq-office .health {
    width: 9px; height: 9px; border-radius: 50%; flex: none;
    background: var(--hcolor); box-shadow: 0 0 0 2px rgba(255,255,255,.15), 0 0 8px var(--hcolor);
  }.hq-office .health.green { --hcolor: var(--green); animation: hqPulse 2.2s ease-in-out infinite; }.hq-office .health.amber { --hcolor: var(--amber); animation: hqPulse 1.6s ease-in-out infinite; }.hq-office .health.red { --hcolor: var(--red); animation: hqPulse 1.1s ease-in-out infinite; }
  @keyframes hqPulse{ 50% { filter: brightness(1.35); } }.hq-office .metrics { display: flex; flex-wrap: wrap; gap: 3px; justify-content: flex-end; max-width: 64%; }.hq-office .pill {
    font-size: 9px; font-weight: 600; background: #4a433c; color: #f6f0e6;
    border-radius: 999px; padding: 2px 6px; line-height: 1.2; white-space: nowrap;
  }.hq-office .pill.need { background: var(--badge); }.hq-office .pill.other { background: #7a4e2c; }.hq-office .pill.claude { background: var(--claude); }.hq-office .pill.qa { background: #2b6d8a; }.hq-office .pill.muted { background: #5c574f; }.hq-office .pill.last { background: #3f4a3a; }.hq-office .desks { display: flex; flex-wrap: wrap; justify-content: center; align-items: flex-end; gap: 0 2px; padding: 2px 4px 0; }.hq-office .station { position: relative; width: 104px; height: 132px; flex: none; }.hq-office .desk {
    position: absolute; left: 16px; right: 16px; bottom: 34px; height: 40px;
    background: linear-gradient(180deg, #d39452, #8a5a32);
    border-radius: 2px; box-shadow: 3px 4px 0 rgba(0,0,0,.14); z-index: 1;
  }.hq-office .desk::before, .hq-office .desk::after { content: ""; position: absolute; bottom: -10px; width: 5px; height: 10px; background: #5c3a20; }.hq-office .desk::before { left: 7px; }.hq-office .desk::after { right: 7px; }.hq-office .station.away .desk { outline: 1px dashed rgba(28,23,18,.35); outline-offset: 2px; filter: saturate(.65); }.hq-office .monitor {
    position: absolute; left: 50%; top: -18px; transform: translateX(-50%);
    width: 30px; height: 20px; background: #1b2430; border: 3px solid #2a3038; border-bottom-width: 4px; border-radius: 2px;
  }.hq-office .monitor .screen { position: absolute; inset: 2px; background: #0d1a16; }.hq-office .station.typing .monitor .screen { background: linear-gradient(180deg, #163c32, #0c6b5a); animation: hqGlow 1.1s ease-in-out infinite; }.hq-office .station.queued .monitor .screen { background: #3a3418; }.hq-office .station.waiting .monitor .screen { background: #3a2418; }.hq-office .station.paused .monitor .screen, .hq-office .station.quiet .monitor .screen, .hq-office .station.idle .monitor .screen { background: #151515; }
  @keyframes hqGlow{ 50% { box-shadow: 0 0 7px 1px rgba(80,230,170,.4); filter: brightness(1.25); } }.hq-office .chair { position: absolute; left: 50%; bottom: 16px; transform: translateX(-50%); width: 22px; height: 14px; background: #3d342c; border-radius: 5px 5px 2px 2px; z-index: 0; }.hq-office .bot { position: absolute; left: 50%; bottom: 36px; transform: translateX(-50%); width: 40px; z-index: 3; }.hq-office .sprite { position: relative; width: 34px; height: 46px; margin: 0 auto; }.hq-office .hair { position: absolute; left: 7px; top: 1px; width: 20px; height: 10px; background: var(--hair, #2b2118); border-radius: 9px 9px 2px 2px; z-index: 2; }.hq-office .hair.bangs { height: 12px; border-radius: 9px 9px 0 0; }.hq-office .hair.bun::after { content: ""; position: absolute; left: 6px; top: -5px; width: 8px; height: 8px; border-radius: 50%; background: var(--hair); }.hq-office .hair.spiky { clip-path: polygon(0 100%, 8% 20%, 22% 80%, 38% 0, 52% 78%, 70% 10%, 84% 80%, 100% 25%, 100% 100%); height: 13px; }.hq-office .hair.tuft { width: 14px; left: 10px; height: 8px; }.hq-office .hair.bald, .hq-office .hair.egg { background: transparent; }.hq-office .head { position: absolute; left: 7px; top: 7px; width: 20px; height: 17px; background: var(--skin, #f0c29a); border-radius: 7px 7px 6px 6px; z-index: 1; }.hq-office .head.egg { border-radius: 10px 10px 7px 7px; height: 20px; top: 4px; background: #f3e2b8; }.hq-office .eye { position: absolute; top: 6px; width: 3px; height: 3px; background: #1a120c; border-radius: 1px; }.hq-office .eye.l { left: 4px; }.hq-office .eye.r { right: 4px; }.hq-office .station.paused .eye, .hq-office .station.quiet .eye, .hq-office .station.idle .eye, .hq-office .bot.paused .eye, .hq-office .bot.quiet .eye { height: 2px; top: 8px; }.hq-office .glasses { position: absolute; left: 2px; top: 5px; width: 16px; height: 6px; z-index: 3; border-top: 1px solid #1a120c; }.hq-office .glasses::before, .hq-office .glasses::after { content: ""; position: absolute; top: 0; width: 6px; height: 5px; border: 1.5px solid #1a120c; border-radius: 1px; }.hq-office .glasses::before { left: 0; }.hq-office .glasses::after { right: 0; }.hq-office .cap { position: absolute; left: 5px; top: -2px; width: 24px; height: 8px; background: var(--cap, #2e5a3a); border-radius: 3px 3px 0 0; z-index: 3; }.hq-office .cap::after { content: ""; position: absolute; right: -5px; top: 3px; width: 8px; height: 3px; background: var(--cap, #2e5a3a); }.hq-office .body { position: absolute; left: 8px; top: 23px; width: 18px; height: 16px; background: var(--shirt, #3d6b8c); border-radius: 3px 3px 2px 2px; z-index: 1; }.hq-office .arm { position: absolute; top: 24px; width: 6px; height: 11px; background: var(--skin, #f0c29a); border-radius: 2px; z-index: 0; }.hq-office .arm.l { left: 4px; }.hq-office .arm.r { right: 4px; }.hq-office .station.typing .arm.r, .hq-office .station.typing .arm.l { transform-origin: top center; animation: hqType .35s ease-in-out infinite alternate; }.hq-office .station.typing .arm.l { animation-delay: .15s; }
  @keyframes hqType{ from { transform: rotate(8deg); } to { transform: rotate(-18deg) translateY(3px); } }.hq-office .legs { position: absolute; left: 10px; top: 38px; width: 14px; height: 8px; display: flex; justify-content: space-between; }.hq-office .leg { width: 5px; height: 8px; background: #2c323c; border-radius: 0 0 2px 2px; }.hq-office .nametag {
    position: absolute; left: 50%; bottom: 0; transform: translateX(-50%); width: 104px;
    text-align: center; font-size: 10px; font-weight: 600; color: var(--ink); line-height: 1.15; z-index: 4;
    text-shadow: 0 1px 0 rgba(255,255,255,.65);
  }.hq-office .role { display: block; font-size: 8px; font-weight: 600; letter-spacing: .03em; text-transform: uppercase; color: var(--ink-soft); }.hq-office .bubble {
    position: absolute; top: -12px; right: -14px; font-size: 9px; font-weight: 700;
    background: #fff; color: #1c1712; border-radius: 8px; padding: 1px 5px; z-index: 5;
    box-shadow: 1px 1px 0 rgba(0,0,0,.2); white-space: nowrap;
  }.hq-office .bubble.zzz { color: #5a6a9a; animation: hqFloaty 1.6s ease-in-out infinite; }.hq-office .bubble.wait { background: #e0a01a; }.hq-office .bubble.pack { background: #c47a3a; color: #fff; font-size: 8px; }
  @keyframes hqFloaty{ 50% { transform: translateY(-5px); } }.hq-office .station.paused .bot, .hq-office .station.quiet .bot, .hq-office .station.idle .bot { filter: grayscale(.5) brightness(.88); }.hq-office .station.paused .sprite, .hq-office .station.idle .sprite { transform: rotate(10deg) translateY(4px); }.hq-office .station.quiet .sprite { transform: translateY(3px); }.hq-office .station.waiting .bot { animation: hqFidget 2.8s ease-in-out infinite; }
  @keyframes hqFidget{ 50% { transform: translateX(-50%) rotate(-5deg); } }.hq-office .empty-chair-note {
    position: absolute; left: 50%; bottom: 54px; transform: translateX(-50%);
    font-size: 8px; color: var(--ink-soft); font-weight: 700; letter-spacing: .06em; text-transform: uppercase; z-index: 4; white-space: nowrap;
  }.hq-office .note {
    position: absolute; z-index: 4; font-size: 8.5px; font-weight: 600; background: #ffe38a; color: #1c1712;
    padding: 3px 5px; border-radius: 2px; box-shadow: 2px 2px 0 rgba(0,0,0,.1); max-width: 140px; line-height: 1.25;
  }.hq-office .walker { position: absolute; z-index: 12; width: 52px; text-align: center; pointer-events: none; filter: drop-shadow(0 3px 0 rgba(0,0,0,.2)); }.hq-office .walker .bot { position: relative; left: auto; bottom: auto; transform: none; margin: 0 auto; }.hq-office .walker .nametag { position: static; transform: none; width: auto; margin-top: 1px; font-size: 9px; }.hq-office .walker .leg.l { animation: hqStepL .4s ease-in-out infinite; transform-origin: top center; }.hq-office .walker .leg.r { animation: hqStepR .4s ease-in-out infinite; transform-origin: top center; }
  @keyframes hqStepL{ 50% { transform: rotate(-24deg); } 0%,100% { transform: rotate(24deg); } }
  @keyframes hqStepR{ 50% { transform: rotate(24deg); } 0%,100% { transform: rotate(-24deg); } }.hq-office .packet {
    position: absolute; z-index: 13; font-size: 9px; font-weight: 700; background: #f3d7a4; color: #1c1712;
    border: 1px solid #8a5a32; border-radius: 3px; padding: 2px 5px; box-shadow: 1px 1px 0 rgba(0,0,0,.25); white-space: nowrap;
  }.hq-office /* —— rooms —— */
  #jonto { left: 16px; top: 16px; width: 428px; height: 336px; --carpet: #e8dcc8; }.hq-office #conference { left: 460px; top: 16px; width: 252px; height: 196px; --carpet: #e6e1d6; }.hq-office #booths { left: 460px; top: 224px; width: 252px; height: 132px; --carpet: #ddd6c8; }.hq-office #mail { left: 460px; top: 368px; width: 252px; height: 172px; --carpet: #efe4d2; }.hq-office #sd { left: 728px; top: 16px; width: 372px; height: 252px; --carpet: #e4efe8; }.hq-office #mj { left: 1112px; top: 16px; width: 372px; height: 252px; --carpet: #e6e8f5; }.hq-office #yt { left: 1496px; top: 16px; width: 368px; height: 252px; --carpet: #f4ecd6; }.hq-office #tr { left: 728px; top: 280px; width: 372px; height: 252px; --carpet: #f3e3e2; }.hq-office #box { left: 1112px; top: 280px; width: 372px; height: 252px; --carpet: #efe3d2; }.hq-office #gu { left: 1496px; top: 280px; width: 368px; height: 252px; --carpet: #e5efdc; }.hq-office #corridor { left: 460px; top: 548px; width: 1404px; height: 68px; }.hq-office #eggbot { left: 16px; top: 364px; width: 428px; height: 248px; --carpet: #f0e4ef; }.hq-office #claude-bay { left: 16px; top: 624px; width: 428px; height: 292px; --carpet: #efe4d4; }.hq-office #kitchen { left: 460px; top: 628px; width: 470px; height: 288px; --carpet: #ece7dc; }.hq-office #hotdesks { left: 946px; top: 628px; width: 918px; height: 288px; --carpet: #ebe4d6; }.hq-office #reception { left: 16px; top: 932px; width: 1848px; height: 176px; --carpet: #e9dfd0; }.hq-office /* Jonto office */
  .jonto-inner { display: flex; height: calc(100% - 44px); padding: 8px 10px 8px; gap: 10px; }.hq-office .jonto-desk-wrap { flex: 1; position: relative; }.hq-office .founder-desk {
    position: absolute; left: 20px; right: 10px; top: 36px; height: 86px;
    background: linear-gradient(180deg, #6b4a2e, #4a301c);
    border-radius: 3px; box-shadow: 5px 6px 0 rgba(0,0,0,.16);
  }.hq-office .founder-desk .monitor { width: 44px; height: 28px; top: -24px; left: 28%; border-color: #2c241c; }.hq-office .founder-desk .monitor .screen { background: #1a1612; }.hq-office .stack {
    position: absolute; right: 18px; top: -8px; width: 58px; height: 78px;
  }.hq-office .stack i { position: absolute; left: 0; right: 0; height: 10px; border-radius: 1px; background: #f4ece0; border: 1px solid #8a6a48; }.hq-office .stack i:nth-child(1) { top: 0; transform: rotate(-6deg); }.hq-office .stack i:nth-child(2) { top: 7px; transform: rotate(-2deg); background: #f7d9a8; }.hq-office .stack i:nth-child(3) { top: 14px; transform: rotate(3deg); }.hq-office .stack i:nth-child(4) { top: 21px; transform: rotate(-1deg); background: #f0c9b0; }.hq-office .stack i:nth-child(5) { top: 28px; }.hq-office .stack i:nth-child(6) { top: 35px; background: #f7d9a8; }.hq-office .stack .count {
    position: absolute; left: 50%; top: 18px; transform: translateX(-50%);
    background: var(--badge); color: #fff; font-weight: 700; font-size: 16px;
    font-family: Fraunces, Georgia, serif; border-radius: 4px; padding: 2px 7px;
    box-shadow: 1px 2px 0 rgba(0,0,0,.2); z-index: 2;
  }.hq-office .stack-legend { position: absolute; right: 8px; top: 118px; font-size: 10px; font-weight: 600; color: var(--ink-soft); line-height: 1.35; text-align: right; }.hq-office .rug { position: absolute; left: 16px; right: 16px; bottom: 8px; height: 36px; background: #7a3a32; border-radius: 2px; opacity: .85; }.hq-office .window-city {
    width: 118px; background: linear-gradient(180deg, #9ec4d6 0 40%, #d8c4a8 70%);
    border-left: 3px solid var(--frame); position: relative; overflow: hidden;
  }.hq-office .window-city .skyline {
    position: absolute; left: 8px; right: 8px; top: 36px; bottom: 28px;
    background:
      linear-gradient(#5a7384, #5a7384) 0 40% / 22px 70% no-repeat,
      linear-gradient(#4a6270, #4a6270) 28px 20% / 18px 90% no-repeat,
      linear-gradient(#627888, #627888) 52px 50% / 26px 60% no-repeat,
      linear-gradient(#4a6270, #4a6270) 82px 30% / 16px 80% no-repeat;
  }.hq-office .window-city .sill { position: absolute; left: 0; right: 0; bottom: 0; padding: 6px; font-size: 9px; font-weight: 600; color: var(--ink-soft); background: #e8dcc8; }.hq-office /* conference */
  .conf-table {
    position: absolute; left: 36px; right: 36px; top: 62px; height: 54px;
    background: #8a5a32; border-radius: 8px; box-shadow: 3px 4px 0 rgba(0,0,0,.12);
  }.hq-office .conf-chair { position: absolute; width: 16px; height: 12px; background: #3d342c; border-radius: 3px; }.hq-office .tv { position: absolute; left: 50%; top: 46px; transform: translateX(-50%); width: 54px; height: 8px; background: #222; border-radius: 1px; }.hq-office .open-tag { position: absolute; right: 8px; bottom: 8px; font-size: 9px; font-weight: 600; color: var(--ink-soft); }.hq-office /* booths */
  .booth-row { display: flex; gap: 8px; padding: 8px 10px; height: calc(100% - 36px); }.hq-office .booth {
    flex: 1; border: 2px solid var(--frame); background: rgba(200,220,226,.35);
    box-shadow: inset 0 0 0 1px rgba(255,255,255,.4); border-radius: 2px; position: relative;
  }.hq-office .booth .stool { position: absolute; left: 50%; top: 42%; width: 16px; height: 16px; background: #5a4638; border-radius: 50%; transform: translateX(-50%); }.hq-office .booth .blabel { position: absolute; left: 0; right: 0; bottom: 4px; text-align: center; font-size: 8px; font-weight: 700; letter-spacing: .06em; }.hq-office /* mail */
  .mail-body { display: flex; gap: 8px; padding: 6px 8px 8px; }.hq-office .slots { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; flex: 1; }.hq-office .slot { background: #d8c4a8; border: 1px solid #8a6a48; border-radius: 2px; padding: 3px 5px; font-size: 9px; font-weight: 600; }.hq-office .slot b { color: var(--badge); }.hq-office .pile { width: 78px; position: relative; height: 88px; }.hq-office .pile em { position: absolute; left: 8px; right: 4px; height: 12px; background: #f4ece0; border: 1px solid #8a5a32; font-size: 7px; font-weight: 700; padding: 0 3px; font-style: normal; }.hq-office .pile .n { position: absolute; left: 50%; top: 28px; transform: translateX(-50%); background: var(--badge); color: #fff; font-weight: 700; font-size: 14px; padding: 1px 6px; border-radius: 3px; z-index: 2; }.hq-office /* eggbot studio */
  .studio { display: flex; gap: 8px; padding: 6px 8px 4px; height: calc(100% - 44px); }.hq-office .pinboard {
    width: 148px; background: #efe0c4; border: 3px solid #6a5138; border-radius: 2px; padding: 6px;
    font-size: 9px; line-height: 1.3; font-weight: 600; color: var(--ink);
  }.hq-office .pinboard h3 { font-size: 8px; letter-spacing: .1em; text-transform: uppercase; color: #7a5a32; margin-bottom: 4px; }.hq-office .pinboard .card { background: #fff8df; border: 1px solid #c4a15a; padding: 4px 5px; margin-top: 5px; box-shadow: 1px 1px 0 rgba(0,0,0,.08); }.hq-office .bench { flex: 1; position: relative; }.hq-office .workbench {
    position: absolute; left: 8px; right: 8px; top: 24px; height: 50px;
    background: linear-gradient(180deg, #d6c0a0, #8a6a48); border-radius: 2px;
  }.hq-office /* claude bay */
  .bay { display: flex; gap: 8px; padding: 6px 8px 4px; height: calc(100% - 44px); }.hq-office .kanban { flex: 1; display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 5px; }.hq-office .col { background: rgba(255,255,255,.45); border: 1px solid rgba(28,24,20,.12); border-radius: 3px; padding: 4px; min-height: 0; }.hq-office .col h3 { font-size: 9px; letter-spacing: .08em; text-transform: uppercase; font-weight: 700; color: var(--ink-soft); margin-bottom: 4px; }.hq-office .col h3 b { color: var(--ink); }.hq-office .ticket { background: #fff; border-left: 3px solid var(--claude); font-size: 10px; font-weight: 600; padding: 4px 5px; margin-bottom: 4px; line-height: 1.3; box-shadow: 1px 1px 0 rgba(0,0,0,.08); }.hq-office .ticket.back { border-left-color: #2b6d8a; }.hq-office .ticket.empty { border-left-color: #bbb; color: var(--ink-soft); font-weight: 500; }.hq-office .cart { width: 96px; background: #d8d0c4; border: 2px solid #5a4a3a; border-radius: 3px; padding: 5px; position: relative; }.hq-office .cart h3 { font-size: 8px; letter-spacing: .08em; text-transform: uppercase; font-weight: 700; margin-bottom: 4px; }.hq-office .cart .fold { background: #f3d7a4; border: 1px solid #8a5a32; font-size: 9.5px; font-weight: 700; padding: 4px 5px; margin-bottom: 4px; }.hq-office .cart .wheel { position: absolute; bottom: -7px; width: 10px; height: 10px; background: #2a2a2a; border-radius: 50%; }.hq-office .cart .wheel.a { left: 8px; }.hq-office .cart .wheel.b { right: 8px; }.hq-office .bay-desk { width: 110px; display: flex; align-items: flex-end; justify-content: center; }.hq-office /* kitchen */
  .kitchen-body { display: flex; height: calc(100% - 40px); padding: 6px 8px; gap: 8px; }.hq-office .counter {
    width: 78px; background: repeating-linear-gradient(90deg, #d9d3c8 0 8px, #cfc8bb 8px 16px);
    border: 2px solid #8a7a68; border-radius: 2px; position: relative; padding: 6px 4px;
  }.hq-office .machine { width: 36px; height: 28px; margin: 0 auto; background: #2c2c2c; border-radius: 2px; position: relative; }.hq-office .machine::after { content: ""; position: absolute; left: 8px; right: 8px; top: 4px; height: 8px; background: #7ec8e0; border-radius: 1px; }.hq-office .cup { width: 12px; height: 10px; margin: 6px auto 0; background: #eee4d4; border-radius: 0 0 3px 3px; box-shadow: inset 0 3px 0 #6b3e24; }.hq-office .fridge { width: 28px; height: 44px; margin: 10px auto 0; background: #dfe6ea; border: 2px solid #8a96a0; border-radius: 2px; }.hq-office .lounge { flex: 1; position: relative; }.hq-office .sofa {
    position: absolute; left: 8px; right: 8px; top: 10px; height: 72px;
    background: #7a5a48; border-radius: 6px 6px 3px 3px;
  }.hq-office .sofa-back { position: absolute; left: 6px; right: 6px; top: 4px; height: 16px; background: #6a4c3c; border-radius: 4px; }.hq-office .minis { position: absolute; left: 10px; right: 10px; top: 8px; display: flex; justify-content: space-around; z-index: 2; }.hq-office .mini { display: flex; flex-direction: column; align-items: center; width: 44px; filter: grayscale(.25) brightness(1); }.hq-office .mini .mh { position: relative; width: 18px; height: 16px; border-radius: 6px; box-shadow: 0 1px 0 rgba(0,0,0,.15); }.hq-office .mini .mhair { position: absolute; left: 1px; top: -4px; width: 16px; height: 9px; border-radius: 6px 6px 2px 2px; }.hq-office .mini .mb { width: 16px; height: 12px; margin-top: -1px; border-radius: 2px; }.hq-office .mini .nm { font-size: 8.5px; font-weight: 700; color: #f3eadc; margin-top: 2px; text-shadow: 0 1px 0 rgba(0,0,0,.4); }.hq-office .quiet-cap { position: absolute; left: 10px; bottom: 6px; font-size: 9px; font-weight: 600; color: var(--ink-soft); line-height: 1.3; }.hq-office /* hot desks */
  .hot-body { padding: 2px 8px 0; position: relative; }.hq-office .community-table {
    display: grid; grid-template-columns: repeat(6, 1fr);
    grid-template-rows: 108px 28px 108px;
    border-radius: 3px; padding: 0 6px; margin: 4px 8px 0;
    position: relative;
  }.hq-office .table-slab {
    grid-column: 1 / -1; grid-row: 2;
    background: linear-gradient(180deg, #d39452, #7a4e28);
    border-radius: 3px; box-shadow: 0 4px 0 rgba(0,0,0,.16);
    pointer-events: none;
  }.hq-office #hot-table .station:nth-child(-n+6) { grid-row: 1; }.hq-office #hot-table .station:nth-child(n+7) { grid-row: 3; }.hq-office #hotdesks .station { width: 100%; height: 108px; }.hq-office #hotdesks .desk { display: none; }.hq-office #hotdesks .chair { background: #2e2822; }.hq-office #hot-table .station:nth-child(-n+6) .bot { bottom: 8px; }.hq-office #hot-table .station:nth-child(-n+6) .chair { bottom: 0; }.hq-office #hot-table .station:nth-child(-n+6) .nametag { top: 0; bottom: auto; }.hq-office #hot-table .station:nth-child(n+7) .nametag { bottom: 0; }.hq-office /* reception */
  .rec-body { display: flex; align-items: flex-end; height: calc(100% - 40px); padding: 4px 16px 8px; gap: 20px; }.hq-office .directory {
    width: 240px; background: #2a2520; color: #f3eadc; border-radius: 3px; padding: 8px 10px;
    font-size: 10px; line-height: 1.5; align-self: center;
  }.hq-office .directory h3 { font-size: 8px; letter-spacing: .14em; text-transform: uppercase; color: var(--brass); margin-bottom: 4px; }.hq-office .directory b { font-weight: 600; color: #fff; }.hq-office .front-desk {
    width: 280px; height: 70px; background: linear-gradient(180deg, #6b4a2e, #3e2a1a);
    border-radius: 3px; position: relative; box-shadow: 4px 5px 0 rgba(0,0,0,.16); align-self: center;
  }.hq-office .front-desk .logo {
    position: absolute; left: 14px; top: 10px; font-family: Fraunces, Georgia, serif;
    font-weight: 600; font-size: 16px; color: #f3eadc; letter-spacing: -.02em;
  }.hq-office .front-desk .sub { position: absolute; left: 14px; top: 30px; font-size: 8px; letter-spacing: .16em; text-transform: uppercase; color: var(--brass); }.hq-office .rec-station { position: absolute; right: 24px; bottom: 8px; width: 104px; height: 132px; }.hq-office .mat {
    margin-left: auto; background: #6b2e24; color: #f3e2c8; font-size: 11px; font-weight: 700;
    letter-spacing: .16em; padding: 8px 22px; border-radius: 2px; align-self: flex-end; margin-bottom: 8px;
  }.hq-office .entry { font-size: 10px; font-weight: 600; letter-spacing: .18em; text-transform: uppercase; color: #6a5a48; align-self: flex-end; margin-bottom: 16px; }.hq-office .waiting { flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; max-width: 520px; margin: 0 20px 8px; }.hq-office .wait-sofa { width: 100%; height: 48px; background: #6a4c3c; border-radius: 8px 8px 3px 3px; box-shadow: inset 0 10px 0 #7a5a48; }.hq-office .wait-label { font-size: 9px; font-weight: 700; letter-spacing: .12em; text-transform: uppercase; color: var(--ink-soft); }.hq-office footer {
    display: flex; justify-content: space-between; gap: 20px; flex-wrap: wrap;
    margin-top: 10px; padding: 0 6px; color: #b8ab9a; font-size: 11px; line-height: 1.45;
  }.hq-office .legend { display: flex; flex-wrap: wrap; gap: 8px 14px; max-width: 980px; }.hq-office .legend span { display: inline-flex; align-items: center; gap: 6px; }.hq-office .lg { width: 10px; height: 10px; border-radius: 50%; display: inline-block; flex: none; }.hq-office .sources { max-width: 700px; text-align: right; }
  @media (prefers-reduced-motion: reduce) {.hq-office, .hq-office * { animation: none !important; } }

.hq-office .health.unknown { --hcolor: #8a8278; animation: none; }
.hq-office .col { overflow: auto; max-height: 200px; }
.hq-office a { color: inherit; }
.hq-office .floor-error { margin: 0 6px 10px; color: #f0c9a4; font-size: 12.5px; }
.hq-office .needs-list { margin: 14px 6px 8px; color: #e8dcc8; font-size: 13px; }
.hq-office .needs-list h2 { font-family: Fraunces, Georgia, serif; font-size: 16px; font-weight: 600; margin-bottom: 6px; }
.hq-office .needs-list ul { list-style: none; display: grid; gap: 4px; }
.hq-office .needs-list a { color: #f3d7a4; }
.hq-office-scroll {
  width: 100%;
  overflow-x: auto;
  background: #161310;
  container-type: inline-size;
}
.hq-office {
  zoom: min(1, calc(100cqi / 1920px));
}

`;
