import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { Billboard } from '@react-three/drei';
import { makeOrnamentRingTexture } from './ornament';
import { onPluck } from '../audio/engine';

/** Домбыраның астындағы жарқыраған оюлы шеңбер */
export function OrnamentRing({ radius = 6.5 }) {
  const tex = useMemo(() => makeOrnamentRingTexture('#f3d98b'), []);
  const inner = useMemo(() => makeOrnamentRingTexture('#9fd8f0', 512), []);
  const a = useRef<THREE.Mesh>(null);
  const b = useRef<THREE.Mesh>(null);
  const matA = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }, dt) => {
    if (a.current) a.current.rotation.z += dt * 0.05;
    if (b.current) b.current.rotation.z -= dt * 0.09;
    if (matA.current) matA.current.opacity = 0.75 + Math.sin(clock.elapsedTime * 1.3) * 0.15;
  });
  return (
    <group position-y={0.04}>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02} receiveShadow>
        <circleGeometry args={[radius * 0.98, 64]} />
        <meshStandardMaterial color="#2a3550" roughness={0.6} metalness={0.2} transparent opacity={0.55} />
      </mesh>
      <mesh ref={a} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[radius * 2, radius * 2]} />
        <meshBasicMaterial ref={matA} map={tex} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={b} rotation-x={-Math.PI / 2} position-y={0.01}>
        <planeGeometry args={[radius * 0.9, radius * 0.9]} />
        <meshBasicMaterial map={inner} transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** Бір нота белгісі (♪) — геометриялық фигуралардан */
function NoteGlyph({ double = false, color = '#ffd977' }) {
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, metalness: 0.4, roughness: 0.3, toneMapped: false }),
    [color],
  );
  return (
    <group>
      <mesh material={mat} rotation-z={-0.45} scale={[1.25, 0.9, 0.6]}>
        <sphereGeometry args={[0.16, 14, 10]} />
      </mesh>
      <mesh material={mat} position={[0.17, 0.42, 0]}>
        <boxGeometry args={[0.035, 0.85, 0.035]} />
      </mesh>
      {double ? (
        <>
          <mesh material={mat} position={[0.67, 0.2, 0]} rotation-z={-0.45} scale={[1.25, 0.9, 0.6]}>
            <sphereGeometry args={[0.16, 14, 10]} />
          </mesh>
          <mesh material={mat} position={[0.84, 0.62, 0]}>
            <boxGeometry args={[0.035, 0.85, 0.035]} />
          </mesh>
          <mesh material={mat} position={[0.505, 0.78, 0]} rotation-z={0.37}>
            <boxGeometry args={[0.72, 0.09, 0.035]} />
          </mesh>
        </>
      ) : (
        <mesh material={mat} position={[0.3, 0.72, 0]} rotation-z={-0.75}>
          <boxGeometry args={[0.3, 0.07, 0.035]} />
        </mesh>
      )}
    </group>
  );
}

/** Домбыраны айнала ұшып жүрген ноталар */
export function FloatingNotes({ count = 16 }) {
  const group = useRef<THREE.Group>(null);
  const notes = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        r: 3.2 + (i % 4) * 1.1 + Math.random() * 0.6,
        a: (i / count) * Math.PI * 2,
        y: 1.2 + Math.random() * 7,
        speed: 0.12 + Math.random() * 0.15,
        bob: Math.random() * Math.PI * 2,
        scale: 0.55 + Math.random() * 0.5,
        double: i % 3 === 0,
        color: i % 5 === 0 ? '#9fe6ff' : '#ffd977',
      })),
    [count],
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    group.current?.children.forEach((child, i) => {
      const n = notes[i];
      const a = n.a + t * n.speed;
      child.position.set(Math.cos(a) * n.r, n.y + Math.sin(t * 0.8 + n.bob) * 0.45, Math.sin(a) * n.r);
    });
  });
  return (
    <group ref={group}>
      {notes.map((n, i) => (
        <Billboard key={i} scale={n.scale}>
          <NoteGlyph double={n.double} color={n.color} />
        </Billboard>
      ))}
    </group>
  );
}

/** Ішек шертілгенде таралатын дыбыс толқындары */
export function SoundWaves({ origin = [0, 2.2, 0.4] as [number, number, number] }) {
  const POOL = 10;
  const waves = useRef(Array.from({ length: POOL }, () => ({ t: 1, strength: 1, color: new THREE.Color('#ffd977') })));
  const meshes = useRef<(THREE.Mesh | null)[]>([]);
  const ground = useRef<(THREE.Mesh | null)[]>([]);
  const next = useRef(0);

  useEffect(
    () =>
      onPluck(({ string, strength }) => {
        const w = waves.current[next.current];
        next.current = (next.current + 1) % POOL;
        w.t = 0;
        w.color.set(string === 0 ? '#ffd977' : '#9fe6ff');
        w.strength = strength;
      }),
    [],
  );

  useFrame((_, dt) => {
    waves.current.forEach((w, i) => {
      w.t = Math.min(1, w.t + dt * 0.75);
      const m = meshes.current[i];
      const g = ground.current[i];
      const s = 0.6 + w.t * 7;
      const op = w.t >= 1 ? 0 : (1 - w.t) * 0.8 * w.strength;
      if (m) {
        m.scale.setScalar(s);
        const mat = m.material as THREE.MeshBasicMaterial;
        mat.opacity = op;
        mat.color.copy(w.color);
        m.visible = op > 0.01;
      }
      if (g) {
        g.scale.setScalar(s * 1.3);
        const mat = g.material as THREE.MeshBasicMaterial;
        mat.opacity = op * 0.7;
        mat.color.copy(w.color);
        g.visible = op > 0.01;
      }
    });
  });

  return (
    <group>
      <Billboard position={origin}>
        {Array.from({ length: POOL }).map((_, i) => (
          <mesh key={i} ref={(m) => (meshes.current[i] = m)} visible={false}>
            <ringGeometry args={[0.92, 1, 64]} />
            <meshBasicMaterial transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        ))}
      </Billboard>
      {Array.from({ length: POOL }).map((_, i) => (
        <mesh key={i} ref={(m) => (ground.current[i] = m)} rotation-x={-Math.PI / 2} position-y={0.08} visible={false}>
          <ringGeometry args={[0.95, 1, 64]} />
          <meshBasicMaterial transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
