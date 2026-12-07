import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { AdaptiveDpr, Html, OrbitControls, Sparkles } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Steppe } from './Steppe';
import { Yurt } from './Yurt';
import { InstrumentModel } from './InstrumentModels';
import { traditions, type PropKind } from '../data/traditions';

const R = 16;
const HOME_POS = new THREE.Vector3(0, 19, 33);
const HOME_LOOK = new THREE.Vector3(0, 0, -4.5);

export function yurtPos(i: number) {
  const n = traditions.length;
  const a = Math.PI * 0.97 + (i / (n - 1)) * Math.PI * 1.06;
  return new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R);
}

// ---------------- Дәстүр белгілері (символдық заттар) ----------------

function Mat({ c, e, r = 0.6, m = 0 }: { c: string; e?: string; r?: number; m?: number }) {
  return <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? '#000'} emissiveIntensity={e ? 0.35 : 0} />;
}

function Cradle() {
  return (
    <group>
      <mesh position-y={0.35} castShadow>
        <boxGeometry args={[1.1, 0.4, 0.55]} />
        <Mat c="#8a5a33" />
      </mesh>
      {[-0.5, 0.5].map((x) => (
        <group key={x} position-x={x}>
          <mesh position-y={0.1} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.32, 0.04, 6, 20, Math.PI]} />
            <Mat c="#6b4423" />
          </mesh>
          <mesh position-y={0.75}>
            <boxGeometry args={[0.07, 0.75, 0.07]} />
            <Mat c="#6b4423" />
          </mesh>
        </group>
      ))}
      <mesh position-y={1.1} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.035, 0.035, 1.1, 8]} />
        <Mat c="#e8c264" m={0.5} r={0.35} />
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[0.95, 0.06, 0.45]} />
        <Mat c="#a8322a" />
      </mesh>
    </group>
  );
}

function Rope() {
  // Ала жіп: ақ пен қара жіп өрілген тұсау
  const segs = 14;
  return (
    <group position-y={0.15}>
      {Array.from({ length: segs }).map((_, i) => (
        <mesh key={i} position-x={(i - segs / 2) * 0.1} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.045, 0.045, 0.1, 8]} />
          <Mat c={i % 2 ? '#1a1a1a' : '#f4efe4'} />
        </mesh>
      ))}
      {[-0.75, 0.75].map((x) => (
        <mesh key={x} position={[x, 0.15, 0]}>
          <cylinderGeometry args={[0.05, 0.06, 0.6, 8]} />
          <Mat c="#6b4423" />
        </mesh>
      ))}
      <mesh position={[0, -0.13, 0.5]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[0.7, 1.8]} />
        <meshStandardMaterial color="#ffffff" roughness={0.9} />
      </mesh>
    </group>
  );
}

function Saukele() {
  return (
    <group>
      <mesh position-y={0.45}>
        <cylinderGeometry args={[0.06, 0.08, 0.9, 8]} />
        <Mat c="#6b4423" />
      </mesh>
      <mesh position-y={1.2} castShadow>
        <coneGeometry args={[0.28, 0.9, 24]} />
        <Mat c="#c0392b" />
      </mesh>
      {[0.95, 1.15, 1.35].map((y, i) => (
        <mesh key={y} position-y={y}>
          <torusGeometry args={[0.24 - i * 0.06, 0.02, 6, 24]} />
          <Mat c="#e8c264" m={0.6} r={0.3} e="#7a5a10" />
        </mesh>
      ))}
      <mesh position-y={1.7}>
        <sphereGeometry args={[0.07, 12, 10]} />
        <Mat c="#f4efe4" e="#ffffff" />
      </mesh>
    </group>
  );
}

function Kerchief() {
  return (
    <group>
      {[-0.4, 0.4].map((x) => (
        <mesh key={x} position={[x, 0.55, 0]}>
          <cylinderGeometry args={[0.04, 0.05, 1.1, 8]} />
          <Mat c="#6b4423" />
        </mesh>
      ))}
      <mesh position-y={1.05} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.025, 0.025, 0.9, 8]} />
        <Mat c="#6b4423" />
      </mesh>
      <mesh position={[0, 0.78, 0.02]} rotation-z={Math.PI / 4}>
        <planeGeometry args={[0.5, 0.5]} />
        <meshStandardMaterial color="#efe4ff" side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.78, 0.025]} rotation-z={Math.PI / 4}>
        <ringGeometry args={[0.3, 0.34, 4]} />
        <meshStandardMaterial color="#8e6cd8" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Veil() {
  return (
    <group>
      <mesh position-y={0.8}>
        <cylinderGeometry args={[0.04, 0.05, 1.6, 8]} />
        <Mat c="#6b4423" />
      </mesh>
      <mesh position={[0.35, 1.55, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.025, 0.025, 0.8, 8]} />
        <Mat c="#6b4423" />
      </mesh>
      <mesh position={[0.4, 1.12, 0]}>
        <planeGeometry args={[0.7, 0.85]} />
        <meshStandardMaterial color="#fff3e0" transparent opacity={0.7} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0.4, 0.7, 0.01]}>
        <planeGeometry args={[0.7, 0.05]} />
        <meshStandardMaterial color="#e8c264" side={THREE.DoubleSide} emissive="#7a5a10" emissiveIntensity={0.4} />
      </mesh>
    </group>
  );
}

function Bowl() {
  const geo = useMemo(() => new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), new THREE.Vector2(0.18, 0.02), new THREE.Vector2(0.36, 0.16), new THREE.Vector2(0.4, 0.28)], 28), []);
  return (
    <group>
      <mesh position-y={0.12}>
        <cylinderGeometry args={[0.6, 0.6, 0.06, 32]} />
        <Mat c="#a8322a" />
      </mesh>
      <mesh geometry={geo} position-y={0.15}>
        <meshStandardMaterial color="#efe4cc" side={THREE.DoubleSide} roughness={0.4} />
      </mesh>
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.48, 0.2, Math.sin(a) * 0.48]}>
            <sphereGeometry args={[0.06, 8, 6]} />
            <Mat c="#e8c264" m={0.5} r={0.35} />
          </mesh>
        );
      })}
    </group>
  );
}

function Qazan() {
  const geo = useMemo(() => new THREE.LatheGeometry([new THREE.Vector2(0.001, 0), new THREE.Vector2(0.35, 0.05), new THREE.Vector2(0.5, 0.3), new THREE.Vector2(0.48, 0.5), new THREE.Vector2(0.44, 0.52)], 28), []);
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.45, 0.45, Math.sin(a) * 0.45]} rotation={[Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25]}>
            <cylinderGeometry args={[0.03, 0.03, 0.95, 6]} />
            <Mat c="#3a2a1a" />
          </mesh>
        );
      })}
      <mesh geometry={geo} position-y={0.35} castShadow>
        <meshStandardMaterial color="#2b2b2b" metalness={0.6} roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh position-y={0.82} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.43, 24]} />
        <meshStandardMaterial color="#f2e6c9" roughness={0.6} />
      </mesh>
      <Fire scale={0.55} />
    </group>
  );
}

function Lamp() {
  const flame = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (flame.current) flame.current.scale.y = 1 + Math.sin(clock.elapsedTime * 9) * 0.12;
  });
  return (
    <group>
      <mesh position-y={0.4}>
        <cylinderGeometry args={[0.12, 0.2, 0.8, 16]} />
        <Mat c="#8a7a63" />
      </mesh>
      <mesh position-y={0.85}>
        <cylinderGeometry args={[0.09, 0.09, 0.12, 16]} />
        <Mat c="#f4efe4" />
      </mesh>
      <mesh ref={flame} position-y={1.0}>
        <coneGeometry args={[0.06, 0.2, 12]} />
        <meshBasicMaterial color="#ffd27a" toneMapped={false} />
      </mesh>
      <pointLight position={[0, 1.1, 0]} intensity={2.5} distance={3} color="#ffcf7a" />
    </group>
  );
}

function Fire({ scale = 1 }: { scale?: number }) {
  const g = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (g.current) g.current.children.forEach((c, i) => (c.scale.y = 1 + Math.sin(t * 7 + i * 1.7) * 0.18));
    if (light.current) light.current.intensity = (22 + Math.sin(t * 13) * 3 + Math.sin(t * 5.3) * 2) * scale;
  });
  return (
    <group scale={scale}>
      <group ref={g}>
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.15, 0.4, Math.sin(a) * 0.15]}>
              <coneGeometry args={[0.2, 0.8, 8]} />
              <meshBasicMaterial color={i % 2 ? '#ff9a3c' : '#ffd27a'} toneMapped={false} transparent opacity={0.9} />
            </mesh>
          );
        })}
      </group>
      <pointLight ref={light} position={[0, 1, 0]} distance={14} color="#ffae5c" />
    </group>
  );
}

function Duet() {
  return (
    <group>
      <group position={[-0.45, 0.15, 0]} rotation={[0, 0.5, -0.2]} scale={0.7}>
        <InstrumentModel id="dombyra" />
      </group>
      <group position={[0.45, 0.15, 0]} rotation={[0, -0.5, 0.2]} scale={0.7}>
        <InstrumentModel id="dombyra" />
      </group>
    </group>
  );
}

function Prop({ kind }: { kind: PropKind }) {
  switch (kind) {
    case 'cradle': return <Cradle />;
    case 'rope': return <Rope />;
    case 'dombyra': return <group position-y={0.1} scale={0.8}><InstrumentModel id="dombyra" /></group>;
    case 'saukele': return <Saukele />;
    case 'kerchief': return <Kerchief />;
    case 'veil': return <Veil />;
    case 'bowl': return <Bowl />;
    case 'qazan': return <Qazan />;
    case 'lamp': return <Lamp />;
    case 'duet': return <Duet />;
  }
}

// ---------------- Киіз үй-сахна ----------------

function Station({ index, selected, seen, focus, onSelect }: { index: number; selected: boolean; seen: boolean; focus: boolean; onSelect: (id: string) => void }) {
  const t = traditions[index];
  const pos = useMemo(() => yurtPos(index), [index]);
  const face = Math.atan2(-pos.x, -pos.z);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const [hover, setHover] = useState(false);
  useFrame(({ clock }) => {
    if (glow.current) glow.current.opacity = selected ? 0.75 + Math.sin(clock.elapsedTime * 3) * 0.2 : hover ? 0.6 : 0.3;
  });
  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return;
    e.stopPropagation();
    onSelect(t.id);
  };
  return (
    <group position={pos} rotation-y={face}>
      <group
        onClick={click}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = '';
        }}
      >
        <Yurt scale={0.62} />
        <group position={[0, 0, 3.6]}>
          <Prop kind={t.prop} />
        </group>
        <mesh position={[0, 0.03, 3.4]} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[1.05, 1.25, 40]} />
          <meshBasicMaterial ref={glow} color={t.color} transparent toneMapped={false} depthWrite={false} />
        </mesh>
        {/* Басу аймағы */}
        <mesh position={[0, 1.6, 1.4]}>
          <boxGeometry args={[4.6, 3.4, 5]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      {!focus && (
      <Html position={[0, 3.6, 0]} center distanceFactor={22} zIndexRange={[10, 0]}>
        <button type="button" onClick={() => onSelect(t.id)} className={`portal-label ${selected || hover ? 'is-hover' : ''}`} style={{ ['--c' as string]: t.color }}>
          <span className="portal-num">{seen ? '✓' : index + 1}</span>
          <span>{t.name}</span>
        </button>
      </Html>
      )}
    </group>
  );
}

function Center() {
  return (
    <group position={[0, 0, -2]}>
      {/* Ошақ: тастар мен от */}
      {Array.from({ length: 9 }).map((_, i) => {
        const a = (i / 9) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.95, 0.12, Math.sin(a) * 0.95]} castShadow>
            <dodecahedronGeometry args={[0.22, 0]} />
            <meshStandardMaterial color="#6f6a63" roughness={0.95} />
          </mesh>
        );
      })}
      {[0, 1, 2].map((i) => (
        <mesh key={i} position-y={0.12} rotation={[0, (i / 3) * Math.PI, Math.PI / 2]}>
          <cylinderGeometry args={[0.07, 0.07, 1.3, 6]} />
          <meshStandardMaterial color="#3b2412" roughness={1} />
        </mesh>
      ))}
      <Fire />
      <Sparkles count={30} scale={[1.2, 3, 1.2]} position={[0, 1.8, 0]} size={4} speed={1.2} color="#ffb35c" />
    </group>
  );
}

/** Тар экранда (телефон) бүкіл ауыл көрінуі үшін камера алысырақ тұрады */
function homePos(aspect: number) {
  const k = aspect < 1 ? 2.1 : aspect < 1.25 ? 1.3 : 1;
  return HOME_LOOK.clone().add(HOME_POS.clone().sub(HOME_LOOK).multiplyScalar(k));
}

function Rig({ selected }: { selected: string | null }) {
  const { camera, size } = useThree();
  const aspect = size.width / Math.max(1, size.height);
  const controls = useRef<OrbitControlsImpl>(null);
  const anim = useRef<{ from: THREE.Vector3; to: THREE.Vector3; fl: THREE.Vector3; tl: THREE.Vector3; t: number } | null>(null);

  useEffect(() => {
    const c = controls.current;
    let to = homePos(aspect);
    let tl = HOME_LOOK.clone();
    if (selected) {
      const i = traditions.findIndex((x) => x.id === selected);
      const p = yurtPos(i);
      const dir = p.clone().negate().setY(0).normalize();
      tl = p.clone().add(dir.clone().multiplyScalar(3)).setY(1);
      to = p.clone().add(dir.multiplyScalar(11.5)).setY(4.6);
    }
    anim.current = { from: camera.position.clone(), to, fl: c ? c.target.clone() : HOME_LOOK.clone(), tl, t: 0 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, camera]);

  useFrame((_, dt) => {
    const a = anim.current;
    const c = controls.current;
    if (!a || !c) return;
    a.t = Math.min(1, a.t + dt / 1.3);
    const k = a.t < 0.5 ? 4 * a.t ** 3 : 1 - Math.pow(-2 * a.t + 2, 3) / 2;
    camera.position.lerpVectors(a.from, a.to, k);
    c.target.lerpVectors(a.fl, a.tl, k);
    c.update();
    if (a.t >= 1) anim.current = null;
  });

  return <OrbitControls ref={controls} makeDefault target={HOME_LOOK} enablePan={false} minDistance={4} maxDistance={95} maxPolarAngle={Math.PI * 0.46} enableDamping />;
}

export default function VillageScene({ selected, seen, onSelect }: { selected: string | null; seen: string[]; onSelect: (id: string) => void }) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: HOME_POS.toArray(), fov: 45, near: 0.1, far: 5000 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.95;
      }}
    >
      <AdaptiveDpr pixelated={false} />
      <Suspense fallback={null}>
        <Steppe />
        <Center />
        {traditions.map((t, i) => (
          <Station key={t.id} index={i} selected={selected === t.id} seen={seen.includes(t.id)} focus={selected !== null} onSelect={onSelect} />
        ))}
      </Suspense>
      <Rig selected={selected} />
    </Canvas>
  );
}
