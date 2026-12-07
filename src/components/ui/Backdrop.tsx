/** Fixed 3D backdrop: a perspective floor grid and three drifting light orbs. CSS only, transform/opacity, behind all content. */
export default function Backdrop() {
  return (
    <div className="bd" aria-hidden="true">
      <i className="bd-o bd-o1" />
      <i className="bd-o bd-o2" />
      <i className="bd-o bd-o3" />
      <div className="bd-floor"><div className="bd-grid" /></div>
      <style>{`
        .bd{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none}
        .bd-o{position:absolute;border-radius:50%;filter:blur(70px);opacity:.5;will-change:transform}
        .bd-o1{width:46vmax;height:46vmax;left:-12vmax;top:-10vmax;background:radial-gradient(circle,rgba(140,155,185,.35),transparent 65%);animation:drift1 22s ease-in-out infinite}
        .bd-o2{width:52vmax;height:52vmax;right:-18vmax;top:22vh;background:radial-gradient(circle,rgba(170,185,215,.32),transparent 65%);animation:drift2 28s ease-in-out infinite}
        .bd-o3{width:40vmax;height:40vmax;left:20vw;bottom:-20vmax;background:radial-gradient(circle,rgba(200,205,220,.40),transparent 65%);animation:drift3 25s ease-in-out infinite}
        @keyframes drift1{50%{transform:translate3d(14vw,10vh,0) scale(1.15)}}
        @keyframes drift2{50%{transform:translate3d(-12vw,-8vh,0) scale(.9)}}
        @keyframes drift3{50%{transform:translate3d(10vw,-14vh,0) scale(1.2)}}
        .bd-floor{position:absolute;left:-50%;right:-50%;bottom:-6vh;height:62vh;perspective:520px;perspective-origin:50% 0;mask-image:linear-gradient(to top,#000 10%,transparent 85%);-webkit-mask-image:linear-gradient(to top,#000 10%,transparent 85%)}
        .bd-grid{position:absolute;inset:0;transform:rotateX(66deg);transform-origin:50% 0;background-image:linear-gradient(rgba(10,11,13,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(10,11,13,.08) 1px,transparent 1px);background-size:64px 64px;animation:floor 6s linear infinite}
        @keyframes floor{to{background-position:0 64px}}
        @supports (animation-timeline: scroll()){
          @media (prefers-reduced-motion:no-preference){
            .bd-o1{animation:drift1 22s ease-in-out infinite,sc1 linear both;animation-timeline:auto,scroll(root)}
            .bd-o2{animation:drift2 28s ease-in-out infinite,sc2 linear both;animation-timeline:auto,scroll(root)}
            @keyframes sc1{to{translate:6vw 70vh}}
            @keyframes sc2{to{translate:-8vw -60vh}}
          }
        }
        @media (max-width:900px){.bd-o,.bd-o1,.bd-o2,.bd-o3{filter:none;animation:none;opacity:.4}.bd-grid{animation:none}}
        @media (prefers-reduced-motion:reduce){.bd-o,.bd-grid{animation:none}}
      `}</style>
    </div>
  );
}
