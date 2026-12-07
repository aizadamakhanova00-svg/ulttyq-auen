import { useMemo } from 'react';
import * as THREE from 'three';
import type { VoiceId } from '../audio/instruments';
import { Dombyra } from './Dombyra';

// Ұлттық аспаптардың геометриялық фигуралардан құрастырылған 3D прототиптері.
// Биіктігі шамамен 2–3 бірлік, табаны y=0 деңгейінде.

const WOOD = '#7a4a24';
const WOOD_DARK = '#4e2c13';
const WOOD_LIGHT = '#c99a62';
const LEATHER = '#d8c19a';
const GOLD = '#e8c264';
const METAL = '#b9b4a8';

function M({ color, metal = 0, rough = 0.5, emissive }: { color: string; metal?: number; rough?: number; emissive?: string }) {
  return <meshStandardMaterial color={color} metalness={metal} roughness={rough} emissive={emissive ?? '#000'} emissiveIntensity={emissive ? 0.25 : 0} />;
}

function lathe(points: [number, number][], seg = 32, phiStart = 0, phiLength = Math.PI * 2) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg, phiStart, phiLength);
}

function Strings({ from, to, xs, z, color = '#f6f0e0', r = 0.006 }: { from: number; to: number; xs: number[]; z: number; color?: string; r?: number }) {
  return (
    <>
      {xs.map((x) => (
        <mesh key={x} position={[x, (from + to) / 2, z]}>
          <cylinderGeometry args={[r, r, to - from, 5]} />
          <meshStandardMaterial color={color} roughness={0.3} metalness={0.3} />
        </mesh>
      ))}
    </>
  );
}

function Qobyz({ orchestral = false, big = false }: { orchestral?: boolean; big?: boolean }) {
  const bowl = useMemo(() => lathe([[0.001, 0], [0.3, 0.05], [0.42, 0.3], [0.4, 0.65], [0.26, 0.95], [0.16, 1.1]], 32, Math.PI / 2, Math.PI), []);
  const s = big ? 1.2 : 1;
  return (
    <group scale={s}>
      <mesh geometry={bowl} scale={[1, 1, 0.8]} castShadow>
        <meshStandardMaterial color={orchestral ? '#5a2e17' : WOOD} roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      {/* Төменгі жарты — тері (қылқобызда), жоғарғысы ашық */}
      <mesh position={[0, 0.3, 0.005]}>
        <circleGeometry args={[0.36, 28]} />
        <M color={orchestral ? '#c98a4b' : LEATHER} rough={0.8} />
      </mesh>
      <mesh position={[0, 1.5, -0.06]} castShadow>
        <boxGeometry args={[0.14, 0.9, 0.1]} />
        <M color={WOOD_DARK} />
      </mesh>
      {/* Басы — иілген */}
      <mesh position={[0, 2.05, -0.12]} rotation-x={-0.35}>
        <boxGeometry args={[0.2, 0.36, 0.1]} />
        <M color={WOOD_DARK} />
      </mesh>
      {!orchestral && (
        <mesh position={[0, 2.22, -0.2]} rotation-x={-0.4}>
          <torusGeometry args={[0.08, 0.025, 8, 16]} />
          <M color={GOLD} metal={0.7} rough={0.3} />
        </mesh>
      )}
      {[-0.07, 0.07].map((x) => (
        <mesh key={x} position={[x * 1.6, 1.88, -0.12]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.022, 0.022, 0.16, 8]} />
          <M color="#2e1a0b" />
        </mesh>
      ))}
      <Strings from={0.15} to={1.95} xs={orchestral ? [-0.045, -0.015, 0.015, 0.045] : [-0.03, 0.03]} z={0.05} color={orchestral ? '#d9d4c8' : '#efe4cc'} r={orchestral ? 0.004 : 0.009} />
      {/* Ысқыш */}
      <group position={[0.55, 1.0, 0.2]} rotation-z={0.9}>
        <mesh>
          <torusGeometry args={[0.6, 0.018, 6, 24, Math.PI * 0.7]} />
          <M color={WOOD_DARK} />
        </mesh>
        <mesh position={[0.21, 0.08, 0]} rotation-z={0.02}>
          <cylinderGeometry args={[0.006, 0.006, 0.98, 4]} />
          <M color="#f4ead2" />
        </mesh>
      </group>
    </group>
  );
}

function Jetigen() {
  return (
    <group rotation-x={-0.35} position-y={0.35}>
      <mesh castShadow>
        <boxGeometry args={[0.55, 2.2, 0.16]} />
        <M color={WOOD} rough={0.45} />
      </mesh>
      <mesh position-z={0.081}>
        <planeGeometry args={[0.5, 2.15]} />
        <M color={WOOD_LIGHT} rough={0.6} />
      </mesh>
      {Array.from({ length: 7 }).map((_, i) => {
        const x = -0.21 + i * 0.07;
        const y = -0.6 + Math.sin(i * 0.9) * 0.25 + i * 0.12;
        return (
          <group key={i}>
            <mesh position={[x, 0, 0.11]}>
              <cylinderGeometry args={[0.004, 0.004, 2.05, 4]} />
              <meshStandardMaterial color="#f6f0e0" roughness={0.3} />
            </mesh>
            {/* асық тиек */}
            <mesh position={[x, y, 0.1]} scale={[1, 0.7, 0.8]}>
              <sphereGeometry args={[0.03, 10, 8]} />
              <M color="#efe4cc" rough={0.4} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.9, 0.12]}>
        <boxGeometry args={[0.5, 0.04, 0.03]} />
        <M color={GOLD} metal={0.6} rough={0.3} />
      </mesh>
    </group>
  );
}

function Sherter() {
  const body = useMemo(() => lathe([[0.001, 0], [0.25, 0.05], [0.33, 0.25], [0.3, 0.5], [0.18, 0.75], [0.1, 0.85]], 28, Math.PI / 2, Math.PI), []);
  return (
    <group position-y={0.1}>
      <mesh geometry={body} scale={[1, 1, 0.7]} castShadow>
        <meshStandardMaterial color={WOOD} roughness={0.45} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.42, 0.004]} scale={[1, 1.3, 1]}>
        <circleGeometry args={[0.3, 24]} />
        <M color={LEATHER} rough={0.85} />
      </mesh>
      <mesh position={[0, 1.25, -0.04]}>
        <boxGeometry args={[0.12, 0.9, 0.08]} />
        <M color={WOOD_DARK} />
      </mesh>
      <mesh position={[0, 1.78, -0.1]} rotation-x={-0.9}>
        <boxGeometry args={[0.13, 0.28, 0.07]} />
        <M color={WOOD_DARK} />
      </mesh>
      <Strings from={0.15} to={1.7} xs={[-0.025, 0.025]} z={0.04} />
    </group>
  );
}

function Sybyzgy() {
  return (
    <group rotation-z={0.12} position-y={0.1}>
      <mesh position-y={1.25} castShadow>
        <cylinderGeometry args={[0.045, 0.055, 2.5, 16]} />
        <M color="#c9b26a" rough={0.55} />
      </mesh>
      {[0.5, 0.75, 1.0, 1.25].map((y) => (
        <mesh key={y} position={[0, y, 0.05]} rotation-x={Math.PI / 2}>
          <circleGeometry args={[0.018, 10]} />
          <meshBasicMaterial color="#2e1a0b" />
        </mesh>
      ))}
      {[0.2, 2.3].map((y) => (
        <mesh key={y} position-y={y}>
          <torusGeometry args={[0.055, 0.012, 6, 16]} />
          <M color={GOLD} metal={0.7} rough={0.3} />
        </mesh>
      ))}
    </group>
  );
}

function Sazsyrnai() {
  return (
    <group position-y={0.55}>
      <mesh scale={[1, 0.75, 0.8]} castShadow>
        <sphereGeometry args={[0.45, 28, 20]} />
        <M color="#b4683a" rough={0.85} />
      </mesh>
      <mesh position={[0.45, 0.05, 0]} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.06, 0.09, 0.25, 12]} />
        <M color="#a85d30" rough={0.85} />
      </mesh>
      {[[-0.18, 0.2], [0, 0.25], [0.15, 0.2], [-0.08, 0.05]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.34]}>
          <circleGeometry args={[0.03, 10]} />
          <meshBasicMaterial color="#2a1306" />
        </mesh>
      ))}
      <mesh position={[0, -0.05, 0.355]} rotation-z={0.3}>
        <torusGeometry args={[0.12, 0.01, 6, 20, Math.PI]} />
        <M color="#f4ead2" rough={0.6} />
      </mesh>
    </group>
  );
}

function Dauylpaz() {
  const pot = useMemo(() => lathe([[0.001, 0], [0.3, 0.02], [0.46, 0.2], [0.5, 0.45], [0.48, 0.55]], 32), []);
  return (
    <group position-y={0.05}>
      <mesh geometry={pot} castShadow>
        <M color="#8a5a33" rough={0.5} />
      </mesh>
      <mesh position-y={0.55} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.48, 32]} />
        <M color={LEATHER} rough={0.85} />
      </mesh>
      <mesh position-y={0.52} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.49, 0.02, 8, 40]} />
        <M color={WOOD_DARK} />
      </mesh>
      {Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.47, 0.35, Math.sin(a) * 0.47]} rotation-y={-a}>
            <boxGeometry args={[0.01, 0.35, 0.01]} />
            <M color="#3f230f" />
          </mesh>
        );
      })}
      <mesh position={[0.35, 0.75, 0.2]} rotation-z={-0.6}>
        <cylinderGeometry args={[0.015, 0.015, 0.6, 6]} />
        <M color={WOOD_LIGHT} />
      </mesh>
    </group>
  );
}

function Dangyra() {
  return (
    <group position-y={1.05} rotation-y={0.4}>
      <mesh castShadow>
        <torusGeometry args={[0.7, 0.06, 10, 48]} />
        <M color={WOOD} rough={0.5} />
      </mesh>
      <mesh>
        <circleGeometry args={[0.68, 40]} />
        <meshStandardMaterial color={LEATHER} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.5, Math.sin(a) * 0.5, -0.05]}>
            <torusGeometry args={[0.05, 0.012, 6, 12]} />
            <M color={METAL} metal={0.8} rough={0.3} />
          </mesh>
        );
      })}
      <mesh position-z={-0.03}>
        <boxGeometry args={[1.3, 0.04, 0.03]} />
        <M color={WOOD_DARK} />
      </mesh>
    </group>
  );
}

function Asatayaq() {
  return (
    <group rotation-z={0.08}>
      <mesh position-y={1.3} castShadow>
        <cylinderGeometry args={[0.035, 0.045, 2.6, 10]} />
        <M color={WOOD} rough={0.5} />
      </mesh>
      <mesh position-y={2.6}>
        <sphereGeometry args={[0.09, 16, 12]} />
        <M color={GOLD} metal={0.7} rough={0.3} />
      </mesh>
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return (
          <group key={i} position={[Math.cos(a) * 0.12, 2.25 - (i % 2) * 0.12, Math.sin(a) * 0.12]}>
            <mesh>
              <torusGeometry args={[0.06, 0.012, 6, 14]} />
              <M color={METAL} metal={0.85} rough={0.25} />
            </mesh>
          </group>
        );
      })}
      <mesh position-y={2.38}>
        <torusGeometry args={[0.13, 0.01, 6, 20]} />
        <M color={METAL} metal={0.8} />
      </mesh>
    </group>
  );
}

function Shanqobyz() {
  return (
    <group position-y={0.9} rotation-z={Math.PI} scale={1.3}>
      <mesh>
        <torusGeometry args={[0.18, 0.025, 10, 32, Math.PI * 1.35]} />
        <M color={METAL} metal={0.85} rough={0.25} />
      </mesh>
      {[-0.045, 0.045].map((x) => (
        <mesh key={x} position={[x, -0.45, 0]}>
          <boxGeometry args={[0.02, 0.6, 0.02]} />
          <M color={METAL} metal={0.85} rough={0.25} />
        </mesh>
      ))}
      <mesh position={[0, -0.35, 0.02]}>
        <boxGeometry args={[0.012, 0.85, 0.01]} />
        <M color={GOLD} metal={0.8} rough={0.2} />
      </mesh>
      <mesh position={[0, -0.8, 0.05]} rotation-x={0.6}>
        <boxGeometry args={[0.03, 0.06, 0.03]} />
        <M color={GOLD} metal={0.8} rough={0.2} />
      </mesh>
    </group>
  );
}

export function InstrumentModel({ id }: { id: VoiceId }) {
  switch (id) {
    case 'dombyra':
      return (
        <group scale={0.38} position-y={0.05} rotation-z={-0.1}>
          <Dombyra selected={null} onSelect={() => {}} showLabels={false} interactive={false} />
        </group>
      );
    case 'qylqobyz':
      return <Qobyz />;
    case 'qobyz':
      return <Qobyz orchestral />;
    case 'narqobyz':
      return <Qobyz big />;
    case 'jetigen':
      return <Jetigen />;
    case 'sherter':
      return <Sherter />;
    case 'sybyzgy':
      return <Sybyzgy />;
    case 'sazsyrnai':
      return <Sazsyrnai />;
    case 'dauylpaz':
      return <Dauylpaz />;
    case 'dangyra':
      return <Dangyra />;
    case 'asatayaq':
      return <Asatayaq />;
    case 'shanqobyz':
      return <Shanqobyz />;
  }
}
