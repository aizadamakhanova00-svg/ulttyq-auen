import { Suspense, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Float, OrbitControls, Sparkles, AdaptiveDpr } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { Steppe } from './Steppe';
import { Yurt } from './Yurt';
import { Dombyra } from './Dombyra';
import { FloatingNotes, OrnamentRing, SoundWaves } from './Effects';
import { Portals, portalPosition } from './Portals';
import { GuideGirl, guideState } from './GuideGirl';
import type { PartId } from '../data/dombyra';
import { worlds, type World } from '../data/worlds';

const LOOK = new THREE.Vector3(0, 3.6, 0);
const INTRO_POS = new THREE.Vector3(-38, 26, 62);
const EXPLORE_POS = new THREE.Vector3(0, 6.2, 18.5);

interface Fly {
  from: THREE.Vector3;
  to: THREE.Vector3;
  fromLook: THREE.Vector3;
  toLook: THREE.Vector3;
  t: number;
  dur: number;
  done?: () => void;
}

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function CameraRig({ started, flyTo }: { started: boolean; flyTo: { pos: THREE.Vector3; done: () => void } | null }) {
  const { camera } = useThree();
  const controls = useRef<OrbitControlsImpl>(null);
  const fly = useRef<Fly | null>(null);
  const idle = useRef(0);

  const go = (to: THREE.Vector3, toLook: THREE.Vector3, dur: number, done?: () => void) => {
    const c = controls.current;
    fly.current = {
      from: camera.position.clone(),
      to,
      fromLook: c ? c.target.clone() : LOOK.clone(),
      toLook,
      t: 0,
      dur,
      done,
    };
  };

  useEffect(() => {
    if (started) go(EXPLORE_POS.clone(), LOOK.clone(), 2.4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  useEffect(() => {
    if (!flyTo) return;
    // Порталдың алдына, орталыққа қарай жақындау, сосын порталға «кіру»
    const dir = flyTo.pos.clone().setY(0).normalize();
    const to = flyTo.pos.clone().add(dir.multiplyScalar(-2.2)).setY(flyTo.pos.y + 0.2);
    go(to, flyTo.pos.clone(), 1.25, flyTo.done);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyTo]);

  useFrame((_, dt) => {
    const c = controls.current;
    const f = fly.current;
    if (f && c) {
      f.t = Math.min(1, f.t + dt / f.dur);
      const k = ease(f.t);
      camera.position.lerpVectors(f.from, f.to, k);
      c.target.lerpVectors(f.fromLook, f.toLook, k);
      c.update();
      if (f.t >= 1) {
        fly.current = null;
        f.done?.();
      }
      return;
    }
    if (!started) {
      // Кіріспе: дала үстінен баяу айналып ұшу
      camera.position.applyAxisAngle(THREE.Object3D.DEFAULT_UP, dt * 0.05);
      camera.lookAt(LOOK);
      return;
    }
    if (c) {
      idle.current += dt;
      c.autoRotate = idle.current > 6 && !guideState.talking;
    }
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      target={LOOK}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={6}
      maxDistance={48}
      maxPolarAngle={Math.PI * 0.47}
      minPolarAngle={Math.PI * 0.12}
      autoRotateSpeed={started ? 0.35 : 0.6}
      enabled={started && !flyTo}
      onStart={() => (idle.current = 0)}
      onChange={() => {
        if (!fly.current) idle.current = Math.min(idle.current, 6);
      }}
    />
  );
}

export interface HomeSceneProps {
  started: boolean;
  selectedPart: PartId | null;
  onSelectPart: (id: PartId) => void;
  showLabels: boolean;
  visited: string[];
  flying: World | null;
  onPortal: (w: World) => void;
  onArrive: () => void;
  guideLines: string[];
}

export default function HomeScene(p: HomeSceneProps) {
  const arrive = useRef(p.onArrive);
  arrive.current = p.onArrive;
  const flyTo = useMemo(
    () => (p.flying ? { pos: portalPosition(worlds.findIndex((w) => w.id === p.flying!.id)), done: () => arrive.current() } : null),
    [p.flying],
  );
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ position: INTRO_POS.toArray(), fov: 48, near: 0.1, far: 5000 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 0.95;
      }}
    >
      <AdaptiveDpr pixelated={false} />
      <Suspense fallback={null}>
        <Steppe />
        <Yurt position={[7, 0, -27]} rotation={-0.25} scale={1.25} />
        <Yurt position={[-15, 0, -33]} rotation={0.4} scale={0.95} />
        <Yurt position={[24, 0, -40]} rotation={-0.6} scale={0.85} />
        <OrnamentRing />
        <Float speed={1.2} rotationIntensity={0.12} floatIntensity={0.35} floatingRange={[-0.08, 0.12]}>
          <group position={[0, 0.7, 0]} rotation={[0, 0, -0.14]} scale={1.3}>
            <Dombyra selected={p.selectedPart} onSelect={p.onSelectPart} showLabels={p.showLabels} />
          </group>
        </Float>
        {/* Домбыраға алдыңғы жақтан түсетін жұмсақ жарық */}
        <spotLight position={[3, 9, 11]} angle={0.42} penumbra={0.8} intensity={120} decay={1.6} distance={40} color="#ffe2b0" />
        <pointLight position={[0, 3, -3]} intensity={18} distance={10} color="#9fd8f0" />
        <SoundWaves origin={[-0.15, 2.4, 0.6]} />
        <FloatingNotes />
        <Sparkles count={70} scale={[16, 9, 16]} position={[0, 4.5, 0]} size={3.2} speed={0.35} color="#ffe39a" opacity={0.8} />
        <GuideGirl lines={p.guideLines} active={p.started} hidden={!!p.flying} />
        <Portals activeId={p.flying?.id ?? null} visited={p.visited} onEnter={p.onPortal} />
      </Suspense>
      <CameraRig started={p.started} flyTo={flyTo} />
    </Canvas>
  );
}
