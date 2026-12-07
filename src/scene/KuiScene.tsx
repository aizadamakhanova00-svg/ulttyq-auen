import { Suspense, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { Billboard, Html, OrbitControls, Sparkles, Stars } from '@react-three/drei';
import { Dombyra } from './Dombyra';
import { OrnamentRing, SoundWaves } from './Effects';
import { makeGlowTexture } from './ornament';
import { kuiCategories, type KuiCategoryId } from '../data/kui';
import { chime } from '../audio/engine';

const ORB_R = 5.2;

function CategoryOrb({
  index,
  active,
  onSelect,
}: {
  index: number;
  active: boolean;
  onSelect: (id: KuiCategoryId) => void;
}) {
  const c = kuiCategories[index];
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const glow = useMemo(() => makeGlowTexture(c.color), [c.color]);
  const base = (index / kuiCategories.length) * Math.PI * 2;

  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime;
    const a = base + t * 0.12;
    g.position.set(Math.cos(a) * ORB_R, 3.2 + Math.sin(t * 1.1 + index) * 0.35 + (index % 2) * 1.2, Math.sin(a) * ORB_R);
    const target = active ? 1.5 : hover ? 1.2 : 1;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, target, 6, dt));
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return;
    e.stopPropagation();
    chime(true);
    onSelect(c.id);
  };

  return (
    <group ref={ref}>
      <Billboard>
        <mesh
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
          <circleGeometry args={[0.95, 32]} />
          <meshBasicMaterial map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh>
          <torusGeometry args={[0.62, 0.035, 8, 48]} />
          <meshBasicMaterial color={active ? '#ffffff' : c.color} toneMapped={false} />
        </mesh>
        <Html position={[0, -1.05, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
          <button
            type="button"
            className={`portal-label ${active || hover ? 'is-hover' : ''}`}
            style={{ ['--c' as string]: c.color }}
            onClick={() => {
              chime(true);
              onSelect(c.id);
            }}
          >
            <span>{c.short}</span>
          </button>
        </Html>
      </Billboard>
    </group>
  );
}

function SpinningDombyra() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.35;
  });
  return (
    <group ref={ref} position={[0, 0.4, 0]}>
      <group scale={0.95} rotation-z={-0.08}>
        <Dombyra selected={null} onSelect={() => {}} showLabels={false} />
      </group>
    </group>
  );
}

export default function KuiScene({ active, onSelect }: { active: KuiCategoryId; onSelect: (id: KuiCategoryId) => void }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 4.6, 13], fov: 45 }} gl={{ antialias: true }}>
      <color attach="background" args={['#070f28']} />
      <fog attach="fog" args={['#070f28', 16, 40]} />
      <Suspense fallback={null}>
        <ambientLight intensity={0.5} />
        <hemisphereLight args={['#9fd8f0', '#1a2d63', 0.8]} />
        <spotLight position={[3, 9, 9]} angle={0.5} penumbra={0.8} intensity={90} decay={1.6} color="#ffe2b0" />
        <pointLight position={[-4, 3, -3]} intensity={25} distance={14} color="#a58cff" />
        <Stars radius={60} depth={30} count={2500} factor={3} saturation={0} fade speed={0.6} />
        <mesh rotation-x={-Math.PI / 2} position-y={-0.02}>
          <circleGeometry args={[30, 48]} />
          <meshStandardMaterial color="#0d1a3d" roughness={1} />
        </mesh>
        <OrnamentRing radius={4.4} />
        <SpinningDombyra />
        <SoundWaves origin={[0, 2.2, 0]} />
        <Sparkles count={50} scale={[12, 7, 12]} position={[0, 3.5, 0]} size={2.6} speed={0.3} color="#ffe39a" />
        {kuiCategories.map((c, i) => (
          <CategoryOrb key={c.id} index={i} active={active === c.id} onSelect={onSelect} />
        ))}
      </Suspense>
      <OrbitControls
        enablePan={false}
        enableZoom={false}
        target={[0, 3, 0]}
        maxPolarAngle={Math.PI * 0.5}
        minPolarAngle={Math.PI * 0.25}
        autoRotate
        autoRotateSpeed={0.25}
      />
    </Canvas>
  );
}
