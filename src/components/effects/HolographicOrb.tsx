"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, MeshDistortMaterial, Sparkles } from "@react-three/drei";
import { useEffect, useRef, useState, Suspense } from "react";
import * as THREE from "three";

function Core() {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);

  // Self-driven only — rotation advances with elapsed time, never with scroll
  // position, so it keeps moving at the same gentle pace regardless of how
  // (or whether) the page is scrolled.
  useFrame((state, delta) => {
    if (meshRef.current) meshRef.current.rotation.y += delta * 0.25;
    if (ringRef.current) ringRef.current.rotation.z += delta * 0.15;
    if (ring2Ref.current) ring2Ref.current.rotation.x += delta * 0.18;
  });

  return (
    <group>
      <Float speed={1.6} rotationIntensity={0.5} floatIntensity={0.9}>
        <mesh ref={meshRef}>
          {/* detail 2 (vs. previous 4) — same silhouette at this render size,
              roughly a quarter of the vertices for the distort shader to push around */}
          <icosahedronGeometry args={[1.15, 2]} />
          <MeshDistortMaterial
            color="#3B82F6"
            emissive="#22D3EE"
            emissiveIntensity={0.35}
            distort={0.35}
            speed={1.6}
            roughness={0.15}
            metalness={0.6}
            transparent
            opacity={0.92}
          />
        </mesh>
        <mesh ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[1.7, 0.012, 12, 64]} />
          <meshBasicMaterial color="#22D3EE" transparent opacity={0.5} />
        </mesh>
        <mesh ref={ring2Ref} rotation={[Math.PI / 2.4, Math.PI / 5, 0]}>
          <torusGeometry args={[2.05, 0.008, 12, 64]} />
          <meshBasicMaterial color="#A855F7" transparent opacity={0.4} />
        </mesh>
      </Float>
      {/* fewer sparkles (28 vs. 60) — visually near-identical at this scale, notably cheaper per frame */}
      <Sparkles count={28} scale={4.2} size={2.2} speed={0.35} color="#60A5FA" />
      <pointLight position={[3, 2, 4]} intensity={40} color="#3B82F6" />
      <pointLight position={[-3, -2, -2]} intensity={25} color="#A855F7" />
      <ambientLight intensity={0.3} />
    </group>
  );
}

export function HolographicOrb({ size = "large" }: { size?: "large" | "small" }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);

  // Pause the render loop entirely while the orb is scrolled out of view —
  // no frames are drawn, no GPU work happens, until it's back on screen.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.01
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrapRef} style={{ width: "100%", height: "100%" }}>
      <Canvas
        camera={{ position: [0, 0, size === "large" ? 4.4 : 5.4], fov: 45 }}
        dpr={[1, 1.5]}
        gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
        frameloop={visible ? "always" : "never"}
        style={{ width: "100%", height: "100%" }}
      >
        <Suspense fallback={null}>
          <Core />
        </Suspense>
      </Canvas>
    </div>
  );
}
