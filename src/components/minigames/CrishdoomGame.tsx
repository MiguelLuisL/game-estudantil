import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Heart, Pause, RotateCcw } from 'lucide-react';

type EnemyKind = 'imp' | 'witch' | 'demon' | 'keeper';
interface Enemy { x: number; y: number; hp: number; kind: EnemyKind; fireAt: number; }
interface Shot { x: number; y: number; vx: number; friendly: boolean; }
const VIEW_W = 960, VIEW_H = 540, TILE = 48, WORLD_W = 4800, FLOOR = 440;

interface Props { language: string; pauseLabel: string; resumeLabel: string; onBack: () => void; onRecordScore: (score: number) => void; }
const copy = (lang: string) => lang === 'en'
  ? { title:'CRISHDOOM', subtitle:'THE CASTLE OF THE KEEPER', health:'HEALTH', ammo:'SOUL CHARGES', boss:'THE KEEPER — WARDEN SPIRIT', controls:'A/D or arrows move · Space / tap FIRE to shoot · defeat the castle spirit', start:'ENTER THE DARK WORLD', win:'THE CASTLE IS SILENT', lose:'LOST TO THE DARK', restart:'PLAY AGAIN', shoot:'FIRE', jump:'JUMP', pause:'PAUSED', objective:'CLEAR THE RUINS · REACH THE CASTLE' }
  : { title:'CRISHDOOM', subtitle:'O CASTELO DO ZELADOR', health:'VIDA', ammo:'CARGAS DE ALMA', boss:'O ZELADOR — ESPÍRITO GUARDIÃO', controls:'A/D ou setas movem · Espaço / botão DISPARAR atira · derrota o espírito do castelo', start:'ENTRAR NO MUNDO SOMBRIO', win:'O CASTELO ESTÁ EM SILÊNCIO', lose:'PERDIDO NA ESCURIDÃO', restart:'JOGAR DE NOVO', shoot:'DISPARAR', jump:'SALTAR', pause:'EM PAUSA', objective:'LIMPA AS RUÍNAS · ALCANÇA O CASTELO' };

export function CrishdoomGame({ language, pauseLabel, resumeLabel, onBack, onRecordScore }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new Set<string>());
  const [started, setStarted] = useState(false), [paused, setPaused] = useState(false), [health, setHealth] = useState(100);
  const [ended, setEnded] = useState<'win'|'lose'|null>(null), [bossHealth, setBossHealth] = useState(100);
  const [score, setScore] = useState(0);
  const text = copy(language);
  const game = useRef({ x:100, y:FLOOR-52, vx:0, vy:0, face:1, hp:100, shots:[] as Shot[], enemies:[] as Enemy[], lastFire:0, lastHurt:0, frame:0, bossHp:100, started:false, ended:false });

  const reset = () => {
    game.current = { x:100, y:FLOOR-52, vx:0, vy:0, face:1, hp:100, shots:[], enemies:[
      {x:620,y:FLOOR-42,hp:2,kind:'imp',fireAt:0},{x:1050,y:FLOOR-42,hp:3,kind:'witch',fireAt:0},{x:1490,y:FLOOR-42,hp:3,kind:'demon',fireAt:0},{x:1960,y:FLOOR-42,hp:2,kind:'imp',fireAt:0},{x:2440,y:FLOOR-42,hp:3,kind:'witch',fireAt:0},{x:2940,y:FLOOR-42,hp:4,kind:'demon',fireAt:0},{x:3400,y:FLOOR-42,hp:3,kind:'imp',fireAt:0},{x:4040,y:FLOOR-44,hp:36,kind:'keeper',fireAt:0}], lastFire:0,lastHurt:0,frame:0,bossHp:100,started:true,ended:false };
    setHealth(100); setBossHealth(100); setScore(0); setEnded(null); setStarted(true); setPaused(false);
  };
  const fire = () => { const g=game.current; if (!g.started || g.ended || paused || g.frame-g.lastFire<12) return; g.lastFire=g.frame; g.shots.push({x:g.x+(g.face>0?38:0),y:g.y+23,vx:g.face*10,friendly:true}); };
  useEffect(() => {
    const down=(e:KeyboardEvent)=>{ if(['ArrowLeft','ArrowRight','ArrowUp',' ','ArrowDown'].includes(e.key))e.preventDefault(); keys.current.add(e.key.toLowerCase()); if(e.key===' '||e.key.toLowerCase()==='j') fire(); if(e.key==='Escape'&&started&&!ended)setPaused(v=>!v); if(e.key==='Enter'&&(!started||ended))reset(); };
    const up=(e:KeyboardEvent)=>keys.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown',down); window.addEventListener('keyup',up); return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);};
  },[started,ended,paused]);
  useEffect(() => {
    const canvas=canvasRef.current,ctx=canvas?.getContext('2d'); if(!canvas||!ctx)return;
    let raf=0, previous=0;
    const draw=(time:number)=>{
      const dt=Math.min(32,time-previous||16); previous=time; const g=game.current; g.frame++;
      if(g.started&&!paused&&!g.ended){
        const left=keys.current.has('a')||keys.current.has('arrowleft'), right=keys.current.has('d')||keys.current.has('arrowright');
        g.vx=(right?3.7:0)-(left?3.7:0); if(g.vx)g.face=Math.sign(g.vx);
        if((keys.current.has('w')||keys.current.has('arrowup'))&&g.y>=FLOOR-53)g.vy=-11;
        g.x=Math.max(0,Math.min(WORLD_W-46,g.x+g.vx)); g.vy+=0.5; g.y=Math.min(FLOOR-52,g.y+g.vy); if(g.y>=FLOOR-52)g.vy=0;
        if(g.frame-g.lastHurt>38){ for(const e of g.enemies){if(e.hp>0&&Math.abs(e.x-g.x)<38){g.hp=Math.max(0,g.hp-0.25);g.lastHurt=g.frame;setHealth(Math.ceil(g.hp));break;}} }
        for(const e of g.enemies){if(e.hp<=0)continue; if(Math.abs(e.x-g.x)<520&&g.frame-e.fireAt>100){e.fireAt=g.frame;e.x>g.x?g.shots.push({x:e.x,y:e.y+20,vx:-4,friendly:false}):g.shots.push({x:e.x+24,y:e.y+20,vx:4,friendly:false});}}
        g.shots=g.shots.filter(s=>s.x>g.x-600&&s.x<g.x+1000);
        for(const s of g.shots){s.x+=s.vx;if(s.friendly){const e=g.enemies.find(e=>e.hp>0&&Math.abs(e.x-s.x)<28&&Math.abs(e.y+20-s.y)<48);if(e){e.hp--;s.x=-999;if(e.hp<=0){setScore(v=>v+(e.kind==='keeper'?1000:100)); if(e.kind==='keeper'){g.bossHp=Math.max(0,g.bossHp-100/36);setBossHealth(Math.ceil(g.bossHp));}}}}else if(Math.abs(s.x-g.x)<28&&Math.abs(s.y-g.y)<50){s.x=-999;g.hp=Math.max(0,g.hp-8);setHealth(Math.ceil(g.hp));}}
        if(g.enemies.find(e=>e.kind==='keeper')?.hp===0){g.ended=true;setEnded('win');onRecordScore(score+1000);}
        else if(g.hp<=0){g.ended=true;setEnded('lose');}
      }
      const cam=Math.max(0,Math.min(WORLD_W-VIEW_W,g.x-VIEW_W*0.38));
      const sky=ctx.createLinearGradient(0,0,0,VIEW_H);sky.addColorStop(0,'#100d20');sky.addColorStop(.65,'#32202b');sky.addColorStop(1,'#130d13');ctx.fillStyle=sky;ctx.fillRect(0,0,VIEW_W,VIEW_H);
      // distant moon and broken skyline
      ctx.fillStyle='#d5b0a1';ctx.globalAlpha=.45;ctx.beginPath();ctx.arc(760-cam*.03,95,35,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1;
      for(let i=-1;i<22;i++){const x=i*110-(cam*.22%110);ctx.fillStyle=i%2?'#211b2b':'#29202d';ctx.fillRect(x,190+(i*37%50),80,250);ctx.fillStyle='#9e493b';for(let w=0;w<3;w++)ctx.fillRect(x+15+w*22,220+(w*23),8,20);}
      // ground and stone platforms
      ctx.fillStyle='#32272a';ctx.fillRect(0,FLOOR,VIEW_W,VIEW_H-FLOOR);ctx.fillStyle='#756054';ctx.fillRect(0,FLOOR,VIEW_W,8);
      for(let x=-(cam%TILE);x<VIEW_W;x+=TILE){ctx.strokeStyle='#493a3a';ctx.strokeRect(x,FLOOR+8,TILE,TILE);ctx.fillStyle='#8f5944';ctx.fillRect(x+8,FLOOR+24,4,4);}
      // map marker and castle gate near end of long stage
      const castleX=4320-cam;if(castleX>-180&&castleX<VIEW_W+180){ctx.fillStyle='#17111b';ctx.fillRect(castleX-100,190,250,250);ctx.fillStyle='#48303a';ctx.beginPath();ctx.moveTo(castleX-125,190);ctx.lineTo(castleX+25,90);ctx.lineTo(castleX+175,190);ctx.fill();ctx.fillStyle='#bd5137';ctx.fillRect(castleX-12,285,64,155);ctx.fillStyle='#eab778';ctx.fillRect(castleX+10,325,9,9);}
      for(const e of g.enemies){if(e.hp<=0)continue;const x=e.x-cam;if(x<-60||x>VIEW_W+60)continue;const color=e.kind==='keeper'?'#c9d3dd':e.kind==='witch'?'#9163be':e.kind==='demon'?'#df4837':'#b98759';const bob=Math.sin(g.frame*.09+e.x)*3;
        ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x+22,e.y+25+bob,e.kind==='keeper'?25:19,e.kind==='keeper'?30:22,0,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f7d69b';ctx.fillRect(x+10,e.y+17+bob,5,5);ctx.fillRect(x+28,e.y+17+bob,5,5);ctx.fillStyle='#1d1017';ctx.fillRect(x+14,e.y+32+bob,18,4);
        if(e.kind==='witch'){ctx.fillStyle='#36213f';ctx.beginPath();ctx.moveTo(x+3,e.y+12+bob);ctx.lineTo(x+22,e.y-17+bob);ctx.lineTo(x+42,e.y+12+bob);ctx.fill();}
        if(e.kind==='keeper'){ctx.fillStyle='#dce7ff';ctx.font='bold 16px monospace';ctx.fillText(text.boss,x-68,e.y-28);ctx.fillStyle='#290e17';ctx.fillRect(x-24,e.y-16,92,7);ctx.fillStyle='#d3343f';ctx.fillRect(x-24,e.y-16,92*Math.max(0,e.hp/36),7);}
      }
      for(const s of g.shots){ctx.fillStyle=s.friendly?'#f5d678':'#e84755';ctx.shadowColor=ctx.fillStyle;ctx.shadowBlur=12;ctx.beginPath();ctx.arc(s.x-cam,s.y,6,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;}
      const px=g.x-cam,py=g.y;ctx.fillStyle='#24141b';ctx.fillRect(px+8,py+14,28,38);ctx.fillStyle='#d9b18a';ctx.fillRect(px+12,py,22,23);ctx.fillStyle='#9c272b';ctx.fillRect(px+8,py+25,28,16);ctx.fillStyle='#e9d8ba';ctx.fillRect(px+(g.face>0?29:13),py+8,4,4);ctx.fillStyle='#33202a';ctx.fillRect(px+5,py+47,12,8);ctx.fillRect(px+26,py+47,12,8);
      // HUD, minimap
      ctx.fillStyle='#09070bdc';ctx.fillRect(14,14,300,60);ctx.fillStyle='#f0e8db';ctx.font='bold 16px monospace';ctx.fillText(`${text.health} ${Math.ceil(g.hp)}%`,26,38);ctx.fillStyle='#6b1922';ctx.fillRect(26,48,170,10);ctx.fillStyle='#e34c48';ctx.fillRect(26,48,170*Math.max(0,g.hp/100),10);ctx.fillStyle='#d8c5a8';ctx.fillText(`${text.ammo} ∞`,210,38);
      ctx.fillStyle='#100d16';ctx.fillRect(340,19,280,12);ctx.fillStyle='#b74c43';ctx.fillRect(340,19,280*g.x/WORLD_W,12);ctx.fillStyle='#eee';ctx.fillRect(340+280*g.x/WORLD_W-3,16,7,18);ctx.fillStyle='#9b8d96';ctx.font='12px monospace';ctx.fillText(text.objective,340,51);
      if(!g.started){ctx.fillStyle='#05040bdc';ctx.fillRect(0,0,VIEW_W,VIEW_H);ctx.textAlign='center';ctx.fillStyle='#e8d4b7';ctx.font='bold 54px monospace';ctx.fillText(text.title,VIEW_W/2,180);ctx.font='bold 22px monospace';ctx.fillStyle='#bb5650';ctx.fillText(text.subtitle,VIEW_W/2,222);ctx.font='17px monospace';ctx.fillStyle='#d6ccbd';ctx.fillText(text.controls,VIEW_W/2,275);ctx.fillStyle='#e9a54f';ctx.fillText(text.start,VIEW_W/2,345);ctx.textAlign='left';}
      if(paused){ctx.fillStyle='#05040bdc';ctx.fillRect(0,0,VIEW_W,VIEW_H);ctx.textAlign='center';ctx.fillStyle='#eee';ctx.font='bold 42px monospace';ctx.fillText(text.pause,VIEW_W/2,VIEW_H/2);ctx.textAlign='left';}
      raf=requestAnimationFrame(draw);
    };raf=requestAnimationFrame(draw);return()=>cancelAnimationFrame(raf);
  },[paused,score,onRecordScore,text]);
  return <div className="w-full h-[100dvh] bg-[#07060a] flex flex-col items-center justify-center p-2 sm:p-4 gap-2 select-none">
    <div className="w-full max-w-6xl flex items-center justify-between text-zinc-100"><button onClick={onBack} className="min-h-10 px-3 border border-zinc-700 bg-zinc-900 flex items-center gap-2"><ArrowLeft size={16}/>{'Voltar'}</button><div className="font-mono text-xs sm:text-sm text-red-200 tracking-widest">CRISHDOOM · {text.subtitle}</div><button onClick={()=>setPaused(v=>!v)} className="min-h-10 px-3 border border-zinc-700 bg-zinc-900"><Pause size={17}/></button></div>
    <div className="relative w-full max-w-6xl flex-1 min-h-0 flex items-center"><canvas ref={canvasRef} width={VIEW_W} height={VIEW_H} onPointerDown={()=>{if(!started||ended)reset();else fire();}} className="w-full max-h-full aspect-[16/9] border border-[#5d4143] shadow-[0_0_40px_#4f1c2a66]"/>
      {paused&&!ended&&<div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 text-center gap-4"><h2 className="font-mono text-4xl text-white">{pauseLabel}</h2><button onClick={()=>setPaused(false)} className="px-6 py-3 bg-red-900 border border-red-400 text-white font-bold">{resumeLabel}</button><button onClick={reset} className="px-6 py-3 bg-zinc-800 border border-zinc-500 text-white">{text.restart}</button><button onClick={onBack} className="px-6 py-3 bg-zinc-900 border border-zinc-600 text-white">Voltar</button></div>}
      {ended&&<div className="absolute inset-0 flex flex-col items-center justify-center bg-black/75 text-center gap-5"><h2 className="font-mono text-3xl sm:text-5xl font-black text-red-200">{ended==='win'?text.win:text.lose}</h2><p className="text-zinc-200">{ended==='win'?`${text.boss} · ${score+1000}`:text.lose}</p><button onClick={reset} className="px-6 py-3 bg-red-900 border border-red-400 text-white font-bold flex gap-2"><RotateCcw size={18}/>{text.restart}</button></div>}
    </div>
    <div className="w-full max-w-6xl flex justify-between items-center text-[10px] sm:text-xs text-zinc-400"><span className="flex gap-2"><Heart size={14} className="text-red-400"/> {text.controls}</span><span>{score}</span></div>
    <div className="sm:hidden flex w-full max-w-lg justify-between gap-3"><div className="flex gap-2"><button onTouchStart={()=>keys.current.add('a')} onTouchEnd={()=>keys.current.delete('a')} className="w-14 h-12 bg-zinc-800 border border-zinc-600 text-white">◀</button><button onTouchStart={()=>keys.current.add('d')} onTouchEnd={()=>keys.current.delete('d')} className="w-14 h-12 bg-zinc-800 border border-zinc-600 text-white">▶</button></div><button onClick={()=>{keys.current.add('w');setTimeout(()=>keys.current.delete('w'),200)}} className="h-12 px-4 bg-zinc-800 border border-zinc-600 text-white">{text.jump}</button><button onTouchStart={fire} className="h-12 px-5 bg-red-900 border border-red-500 text-white font-bold">{text.shoot}</button></div>
  </div>;
}
