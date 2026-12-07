import { useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Billboard, Html } from '@react-three/drei';
import { worlds, type World } from '../data/worlds';
import { makeGlowTexture, ramHornShape } from './ornament';
import { chime } from '../audio/engine';

export const PORTAL_RADIUS = 12.5;
export const PORTAL_Y = 3.4;

export function portalPosition(i: number): THREE.Vector3 {
  // Порталдар домбыраның артында доға бойымен тұрады: бастапқы көріністе бәрі көрінеді,
  // ал камера мен домбыраның арасын жаппайды. Биіктігі кезектесіп өзгереді.
  const span = Math.PI * 0.6;
  const a = Math.PI + (Math.PI - span) / 2 + (i / (worlds.length - 1)) * span;
  const r = PORTAL_RADIUS + (i % 2 ? 2.2 : 0);
  return new THREE.Vector3(Math.cos(a) * r, PORTAL_Y + (i % 2 ? 1.5 : 0), Math.sin(a) * r);
}

function Portal({
  world,
  index,
  active,
  visited,
  onEnter,
}: {
  world: World;
  index: number;
  active: boolean;
  visited: boolean;
  onEnter: (w: World) => void;
}) {
  const [hover, setHover] = useState(false);
  const group = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const disc = useRef<THREE.MeshBasicMaterial>(null);
  const pos = useMemo(() => portalPosition(index), [index]);
  const glow = useMemo(() => makeGlowTexture(world.color), [world.color]);
  const horn = useMemo(() => new THREE.ExtrudeGeometry(ramHornShape(), { depth: 0.04, bevelEnabled: false, curveSegments: 5 }), []);
  const color = useMemo(() => new THREE.Color(world.color), [world.color]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    if (group.current) {
      group.current.position.y = pos.y + Math.sin(t * 0.9 + index) * 0.25;
      const target = active ? 1.9 : hover ? 1.15 : 1;
      const s = THREE.MathUtils.damp(group.current.scale.x, target, 6, dt);
      group.current.scale.setScalar(s);
    }
    if (spin.current) spin.current.rotation.z += dt * (hover || active ? 1.2 : 0.3);
    if (disc.current) disc.current.opacity = (hover || active ? 0.95 : 0.6) + Math.sin(t * 2 + index) * 0.08;
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8) return;
    e.stopPropagation();
    onEnter(world);
  };

  return (
    <group ref={group} position={pos}>
      <Billboard>
        <group
          onClick={click}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(true);
            chime();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            setHover(false);
            document.body.style.cursor = '';
          }}
        >
          {/* Жарық дискі */}
          <mesh>
            <circleGeometry args={[1.25, 48]} />
            <meshBasicMaterial ref={disc} map={glow} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          {/* Алтын шеңбер */}
          <mesh>
            <torusGeometry args={[1.3, 0.075, 16, 64]} />
            <meshStandardMaterial color="#e8c264" metalness={0.85} roughness={0.25} emissive={color} emissiveIntensity={hover ? 0.9 : 0.4} />
          </mesh>
          <mesh>
            <torusGeometry args={[1.48, 0.02, 8, 64]} />
            <meshBasicMaterial color={world.color} transparent opacity={0.8} toneMapped={false} />
          </mesh>
          {/* Айналатын қошқар мүйіз өрнегі */}
          <group ref={spin}>
            {Array.from({ length: 4 }).map((_, k) => (
              <group key={k} rotation-z={(k / 4) * Math.PI * 2}>
                <mesh geometry={horn} position={[0, 1.72, -0.02]} scale={0.26}>
                  <meshStandardMaterial color="#f3d98b" metalness={0.7} roughness={0.3} emissive={color} emissiveIntensity={0.5} />
                </mesh>
              </group>
            ))}
          </group>
          {/* Үлкенірек көрінбейтін басу аймағы */}
          <mesh>
            <circleGeometry args={[1.9, 24]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
        <Html position={[0, -2.25, 0]} center distanceFactor={24} zIndexRange={[10, 0]}>
          <button
            type="button"
            className={`portal-label ${hover ? 'is-hover' : ''}`}
            style={{ ['--c' as string]: world.color }}
            onClick={() => onEnter(world)}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
          >
            <span className="portal-num">{world.num}</span>
            <span>{world.short}</span>
            {visited && <span className="portal-check" aria-label="Ашылған">✓</span>}
          </button>
        </Html>
      </Billboard>
    </group>
  );
}

export function Portals({
  activeId,
  visited,
  onEnter,
}: {
  activeId: string | null;
  visited: string[];
  onEnter: (w: World) => void;
}) {
  return (
    <group>
      {worlds.map((w, i) => (
        <Portal key={w.id} world={w} index={i} active={activeId === w.id} visited={visited.includes(w.id)} onEnter={onEnter} />
      ))}
    </group>
  );
}
