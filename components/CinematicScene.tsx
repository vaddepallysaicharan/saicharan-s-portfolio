"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowLeft, ArrowUpRight, List, Pause, Play, RotateCcw, X } from "lucide-react";
import { duration, sceneAt, scenes, starts } from "../lib/timeline";
import { OpeningTypography } from "./OpeningTypography";
import { StoryEntryButton } from "./StoryEntryButton";

const ParticleField = dynamic(() => import("./ParticleField"), { ssr: false });
const number = (n: number) => String(n + 1).padStart(2, "0");

function Mark() {
  return <svg width="37" height="38" viewBox="0 0 40 40" fill="none" aria-hidden="true">{[0,1,2,3,4].map(i => <ellipse key={i} cx="20" cy="20" rx={14 - i * 1.9} ry="15" transform={`rotate(${-37 + i * 7} 20 20)`} stroke="currentColor" strokeWidth=".95"/>)}</svg>;
}

export function CinematicScene({ still, portraitSrc }: { still: ReactNode; portraitSrc?: string }) {
  const clock = useRef(0);
  const [phase, setPhase] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [guided, setGuided] = useState(false);
  const [motion, setMotion] = useState(false);
  const [ready, setReady] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const entryArea = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setMotion(!media.matches);
      if (media.matches) {
        clock.current = duration;
        setPhase(3);
        setPlaying(false);
      }
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!playing || !motion) return;
    let raf: number, previous: number | undefined, currentPhase = sceneAt(clock.current);
    function advance(now: number) {
      if (previous !== undefined) clock.current = Math.min(duration, clock.current + Math.min(0.1, (now - previous) / 1000) * (guided ? 1 : 2.5));
      previous = now;
      const nextPhase = sceneAt(clock.current);
      if (nextPhase !== currentPhase) {
        currentPhase = nextPhase;
        setPhase(nextPhase);
      }
      if (clock.current === duration) { setPlaying(false); return; }
      raf = requestAnimationFrame(advance);
    }
    raf = requestAnimationFrame(advance);
    return () => cancelAnimationFrame(raf);
  }, [playing, motion, guided, phase]);

  function seek(index: number) {
    dialog.current?.close();
    clock.current = starts[index] + (motion ? 0 : 1);
    setPhase(index);
    setGuided(true);
    setPlaying(motion && index < 3);
    requestAnimationFrame(() => stage.current?.focus());
  }
  function leave() {
    clock.current = duration;
    setPlaying(false);
    setPhase(3);
    setGuided(false);
    requestAnimationFrame(() => entryArea.current?.querySelector("button")?.focus());
  }
  return <main className={`cinema ${guided ? "guided" : ""}`}>
    <header>
      <div className="brand"><Mark/><span>SAICHARAN<span className="brand-dot">.</span></span></div>
      <button className="index-toggle" onClick={() => dialog.current?.showModal()}><List size={16}/> SCENE INDEX</button>
    </header>
    <section className="hero" aria-label="Opening cinematic" ref={stage} tabIndex={-1}>
      <div className="stars" aria-hidden="true"/>
      <div className={`art ${ready && motion ? "live" : ""} ${guided && phase === 0 ? "awaken" : ""}`} aria-hidden="true">
        {still}
        {motion && <div className="canvas"><ParticleField clock={clock} playing={playing} portraitSrc={portraitSrc} onReady={setReady}/></div>}
      </div>
      <div className={`hero-copy ${!guided && motion && phase < 3 ? "prelude" : ""}`} ref={entryArea} inert={!guided && motion && phase < 3}>
        {(!guided || phase === 3) ? <><OpeningTypography/>{!guided ? <StoryEntryButton onClick={() => seek(0)}/> : <button className="entry" onClick={() => seek(0)}>REPLAY OPENING <RotateCcw size={15}/></button>}</> :
          <><div className="eyebrow"><i/> OPENING SEQUENCE</div><h2 className="scene-title">{scenes[phase]}</h2><button className="entry" onClick={() => seek(phase + 1)}>NEXT SCENE <ArrowUpRight size={15}/></button></>}
        {guided && <button className="back" onClick={leave}><ArrowLeft size={14}/> RETURN TO TITLE</button>}
      </div>
      <div className="art-caption"><span className="cross">+</span> FIG. 01 <i/> PARTICLE STUDY</div>
    </section>
    <footer>
      <div className="sequence-label"><span className="status-dot"/> OPENING SEQUENCE</div>
      <nav aria-label="Opening scenes">{scenes.map((name, i) => <button key={name} aria-current={phase === i ? "step" : undefined} className={phase === i ? "selected" : ""} onClick={() => seek(i)}><small>{number(i)}</small><span>{name}</span></button>)}</nav>
      <button className="transport" aria-label={playing && motion ? "Pause opening" : !motion && guided ? "Next scene" : phase < 3 ? "Resume opening" : "Play opening"} onClick={() => {
        if (phase === 3 && !playing) seek(0);
        else if (!motion) seek((phase + 1) % scenes.length);
        else setPlaying(!playing);
      }}>{playing && motion ? <Pause size={14}/> : <Play size={14}/>}</button>
    </footer>
    <dialog ref={dialog} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
      <div className="index-head"><h2>Scene index</h2><button autoFocus aria-label="Close scene index" onClick={() => dialog.current?.close()}><X size={20}/></button></div>
      {scenes.map((name,i) => <button key={name} className="index-row" onClick={() => seek(i)}><small>{number(i)}</small>{name}<ArrowDown size={17}/></button>)}
    </dialog>
  </main>;
}
