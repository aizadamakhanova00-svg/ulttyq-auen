import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html, OrbitControls, Sparkles } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { instruments, GROUP_COLORS } from '../data/instruments';
import { InstrumentModel } from './InstrumentModels';
import { makeOrnamentRingTexture } from './ornament';
import type { VoiceId } from '../audio/instruments';

const R = 9;
const HOME_POS = new THREE.Vector3(0, 7.5, 19.5);
const HOME_LOOK = new THREE.Vector3(0, 1.3, -2.5);

export function exhibitPos(i: number) {
  const n = instruments.length;
  const a = Math.PI * 1.08 + (i / (n - 1)) * Math.PI * 0.84;
  return new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R + 2);
}

function Exhibit({ index, selected, onSelect }: { index: number; selected: boolean; onSelect: (id: VoiceId) => void }) {
  const inst = instruments[index];
  const pos = useMemo(() => exhibitPos(index), [index]);
  const color = GROUP_COLORS[inst.group];
  const model = useRef<THREE.Group>(null);
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const [hover, setHover] = useState(false);
  const faceY = Math.atan2(-pos.x, -pos.z + 8);

  useFrame(({ clock }, dt) => {
    if (model.current) {
      if (selected) model.current.rotation.y += dt * 0.6;
      else model.current.rotation.y = THREE.MathUtils.damp(model.current.rotation.y, Math.sin(clock.elapsedTime * 0.4 + index) * 0.3, 2, dt);
      model.current.position.y = 1.05 + (selected ? Math.sin(clock.elapsedTime * 1.5) * 0.05 + 0.1 : 0);
    }
    if (ring.current) ring.current.opacity = selected ? 1 : hover ? 0.85 : 0.5;
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return;
    e.stopPropagation();
    onSelect(inst.id);
  };

  return (
    <group position={pos} rotation-y={faceY}>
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
        {/* Тұғыр */}
        <mesh position-y={0.5} castShadow receiveShadow>
          <cylinderGeometry args={[0.62, 0.7, 1, 32]} />
          <meshStandardMaterial color="#1a2d63" roughness={0.35} metalness={0.4} />
        </mesh>
        <mesh position-y={1.005} rotation-x={-Math.PI / 2}>
          <ringGeometry args={[0.5, 0.6, 40]} />
          <meshBasicMaterial ref={ring} color={color} transparent toneMapped={false} />
        </mesh>
        <mesh position-y={0.25}>
          <torusGeometry args={[0.66, 0.015, 6, 40]} />
          <meshStandardMaterial color="#e8c264" metalness={0.8} roughness={0.3} />
        </mesh>
        <group ref={model} position-y={1.05}>
          <InstrumentModel id={inst.id} />
        </group>
        {/* Басу аймағы */}
        <mesh position-y={1.6}>
          <cylinderGeometry args={[0.75, 0.75, 3.2, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
      {selected && <pointLight position={[0, 3.2, 1.2]} intensity={14} distance={6} color="#fff1d6" />}
      <Html position={[0, -0.15, 0.8]} center distanceFactor={11} zIndexRange={[10, 0]}>
        <button
          type="button"
          onClick={() => onSelect(inst.id)}
          className={`portal-label ${selected || hover ? 'is-hover' : ''}`}
          style={{ ['--c' as string]: color }}
        >
          <span className="portal-num">{index + 1}</span>
          <span>{inst.name}</span>
        </button>
      </Html>
    </group>
  );
}

function Rig({ selected }: { selected: VoiceId | null }) {
  const { camera } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const anim = useRef<{ from: THREE.Vector3; to: THREE.Vector3; fl: THREE.Vector3; tl: THREE.Vector3; t: number } | null>(null);

  useEffect(() => {
    const c = controls.current;
    let to = HOME_POS.clone();
    let tl = HOME_LOOK.clone();
    if (selected) {
      const i = instruments.findIndex((x) => x.id === selected);
      const p = exhibitPos(i);
      tl = p.clone().setY(1.7);
      const dir = new THREE.Vector3(0, 0, 8).sub(p).setY(0).normalize();
      to = p.clone().add(dir.multiplyScalar(5)).setY(2.9);
    }
    anim.current = { from: camera.position.clone(), to, fl: c ? c.target.clone() : HOME_LOOK.clone(), tl, t: 0 };
  }, [selected, camera]);

  useFrame((_, dt) => {
    const a = anim.current;
    const c = controls.current;
    if (!a || !c) return;
    a.t = Math.min(1, a.t + dt / 1.1);
    const k = a.t < 0.5 ? 4 * a.t ** 3 : 1 - Math.pow(-2 * a.t + 2, 3) / 2;
    camera.position.lerpVectors(a.from, a.to, k);
    c.target.lerpVectors(a.fl, a.tl, k);
    c.update();
    if (a.t >= 1) anim.current = null;
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={HOME_LOOK}
      enablePan={false}
      minDistance={2.5}
      maxDistance={26}
      maxPolarAngle={Math.PI * 0.48}
      enableDamping
    />
  );
}

function Hall() {
  const tex = useMemo(() => makeOrnamentRingTexture('#e8c264'), []);
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[30, 64]} />
        <meshStandardMaterial color="#0d1838" roughness={0.25} metalness={0.5} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.01, 2]}>
        <planeGeometry args={[11, 11]} />
        <meshBasicMaterial map={tex} transparent opacity={0.55} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Артқы доғал қабырға және оюлы белдеу */}
      <mesh position={[0, 4, 2]}>
        <cylinderGeometry args={[13, 13, 8, 64, 1, true, Math.PI * 0.5, Math.PI]} />
        <meshStandardMaterial color="#11204a" side={THREE.BackSide} roughness={0.9} />
      </mesh>
      <mesh position={[0, 5.2, 2]}>
        <cylinderGeometry args={[12.95, 12.95, 0.35, 64, 1, true, Math.PI * 0.5, Math.PI]} />
        <meshStandardMaterial color="#a8322a" side={THREE.BackSide} emissive="#a8322a" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 5.42, 2]}>
        <cylinderGeometry args={[12.94, 12.94, 0.05, 64, 1, true, Math.PI * 0.5, Math.PI]} />
        <meshBasicMaterial color="#e8c264" side={THREE.BackSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

export default function MuseumScene({ selected, onSelect }: { selected: VoiceId | null; onSelect: (id: VoiceId) => void }) {
  return (
    <Canvas shadows dpr={[1, 1.75]} camera={{ position: HOME_POS.toArray(), fov: 45 }}>
      <color attach="background" args={['#070f28']} />
      <fog attach="fog" args={['#070f28', 18, 40]} />
      <Suspense fallback={null}>
        <ambientLight intensity={0.45} />
        <hemisphereLight args={['#cfe8ff', '#1a2d63', 0.7]} />
        <spotLight position={[0, 12, 8]} angle={0.8} penumbra={0.9} intensity={260} decay={1.6} color="#ffe2b0" castShadow />
        <pointLight position={[-7, 5, -2]} intensity={30} distance={14} color="#9fd8f0" />
        <pointLight position={[7, 5, -2]} intensity={30} distance={14} color="#ffb46b" />
        <Hall />
        {instruments.map((x, i) => (
          <Exhibit key={x.id} index={i} selected={selected === x.id} onSelect={onSelect} />
        ))}
        <Sparkles count={60} scale={[22, 6, 14]} position={[0, 3, -2]} size={2.2} speed={0.25} color="#ffe39a" />
      </Suspense>
      <Rig selected={selected} />
    </Canvas>
  );
}
