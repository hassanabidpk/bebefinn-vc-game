"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import * as THREE from "three";
import type { CountFeedFriend } from "@/lib/count-feed-data";
import { buildFeedFriend } from "./feed-friend-model";

export interface FeedMotion {
  biteAt: number;
  aim: number;
  dragging: boolean;
  full: boolean;
}

const positions = {
  Octopus: "0 0", Turtle: "50% 0", Whale: "100% 0", Fish: "0 100%", Shark: "50% 100%",
};

export function FeedFriendStage({ word, motion }: {
  word: CountFeedFriend["word"];
  motion: RefObject<FeedMotion>;
}) {
  const mount = useRef<HTMLDivElement>(null);
  const currentWord = useRef(word);
  useEffect(() => { currentWord.current = word; }, [word]);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    } catch {
      return; // Keep a full-size sticker on devices without WebGL.
    }
    const canvas = renderer.domElement;
    host.appendChild(canvas);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-2.4,2.4,2,-2,.1,20);
    camera.position.z = 8;
    const light = (color: number, power: number, x: number, y: number, z: number) => {
      const sun = new THREE.DirectionalLight(color,power);
      sun.position.set(x,y,z);
      scene.add(sun);
    };
    scene.add(new THREE.HemisphereLight(0xe0fdff,0xffc5b7,1.7));
    light(0xfff3e3,2.04,-4,6,6);
    light(0x8efbff,2.6,4,3,-3);
    light(0xffddae,1.28,-4,-1,-3);
    let active = currentWord.current;
    let friend = buildFeedFriend(active);
    scene.add(friend.root);

    const resize = () => {
      renderer.setPixelRatio(Math.min(1.6, devicePixelRatio, 890 / Math.max(1,host.clientWidth)));
      renderer.setSize(host.clientWidth, host.clientHeight, false);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(host);
    resize();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let aim = 0;
    let previous = 0;
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      if (active !== currentWord.current) {
        scene.remove(friend.root);
        friend.dispose();
        active = currentWord.current;
        friend = buildFeedFriend(active);
        scene.add(friend.root);
      }
      const { biteAt, dragging, full } = motion.current;
      const age = (now-biteAt)/1000;
      const dt = Math.max(0,Math.min(100,now-previous));
      previous = now;
      aim += ((dragging ? motion.current.aim : 0) - aim) * (1 - Math.exp(-dt*.017));
      friend.animate(now/1000,age,reduced.matches ? 0 : aim,dragging,full && age>.81,reduced.matches);
      renderer.render(scene,camera);
    }
    const hide = () => setVisible(false);
    const show = () => setVisible(true);
    canvas.addEventListener("webglcontextlost",hide);
    canvas.addEventListener("webglcontextrestored",show);
    draw(performance.now());
    show();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost",hide);
      canvas.removeEventListener("webglcontextrestored",show);
      friend.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [motion]);

  return <div ref={mount} className="feed-stage" aria-hidden="true">
    {!visible && <div className="feed-sticker" style={{backgroundPosition: positions[word]}}/>}
  </div>;
}
