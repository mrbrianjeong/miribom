"use client";

import { useEffect, useRef } from "react";

import type { MemberId } from "./member";
import { type Accessory, PUP_H, PUP_W, createPuppet } from "./puppet";

type Props = {
  member: MemberId;
  className?: string;
  /** Bumps to make the member hop (with an umbrella) once. */
  hopKey?: number;
  walking?: boolean;
  accessory?: Accessory;
};

/** A moving member in a plain <canvas>, for screens that are not drawn on a game canvas. */
export function PuppetView({ member, className, hopKey = 0, walking = false, accessory = "none" }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const memberRef = useRef(member);
  const hopUntil = useRef(0);
  const walkRef = useRef(walking);
  const accRef = useRef(accessory);

  useEffect(() => {
    memberRef.current = member;
    walkRef.current = walking;
    accRef.current = accessory;
  });
  useEffect(() => {
    if (hopKey > 0) hopUntil.current = performance.now() + 380;
  }, [hopKey]);

  useEffect(() => {
    const c = ref.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const puppet = createPuppet(memberRef.current);
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      puppet.setMember(memberRef.current);
      const hopping = now < hopUntil.current;
      puppet.update(dt, { speed: walkRef.current ? 1 : 0, air: hopping, accessory: hopping ? "umbrella" : accRef.current });
      ctx.clearRect(0, 0, PUP_W, PUP_H);
      ctx.drawImage(puppet.canvas, 0, 0);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={ref} width={PUP_W} height={PUP_H} aria-hidden className={className} />;
}
