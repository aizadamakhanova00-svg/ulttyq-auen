import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type { PartId } from '../data/dombyra';
import { partById } from '../data/dombyra';
import { onPluck, pluckString, FRET_SEMIS } from '../audio/engine';
import { ramHornShape } from './ornament';

// Өлшемдер (сахна бірлігі). Домбыра Y осі бойымен тік тұрады, бет қақпағы +Z жаққа қарайды.
const BODY_LEN = 2.6;
const NUT_Y = 6.2;
const BRIDGE_Y = 0.55;
const SCALE_LEN = NUT_Y - BRIDGE_Y;
const STRING_X: Record<2 | 3, number[]> = { 2: [-0.055, 0.055], 3: [-0.075, 0, 0.075] };

/** Шанақтың сұлбасы: тамшы тәрізді, төменгі жағы жалпақ */
const PROFILE: [number, number][] = [
  [0.0, 0.0],
  [0.36, 0.04],
  [0.6, 0.16],
  [0.76, 0.38],
  [0.84, 0.7],
  [0.84, 1.0],
  [0.78, 1.32],
  [0.66, 1.68],
  [0.5, 2.02],
  [0.32, 2.34],
  [0.17, 2.56],
  [0.15, BODY_LEN],
];

function fretY(semis: number) {
  return NUT_Y - SCALE_LEN * (1 - Math.pow(2, -semis / 12));
}

interface Props {
  selected: PartId | null;
  onSelect: (id: PartId) => void;
  showLabels: boolean;
  /** Ішек саны: 2 (негізгі түрі) немесе 3 */
  strings?: 2 | 3;
  /** false — тек көрсетуге арналған модель (басуға, дірілге жауап бермейді) */
  interactive?: boolean;
}

const LABEL_POS: Record<PartId, [number, number, number]> = {
  shanaq: [1.05, 0.85, -0.25],
  betqaqpaq: [-0.95, 1.45, 0.15],
  tiek: [0.55, BRIDGE_Y, 0.18],
  ishek: [-0.45, 2.85, 0.2],
  perne: [0.5, 3.85, 0.08],
  moiyn: [-0.5, 4.9, 0],
  qulaq: [0.75, 6.6, 0],
};

export function Dombyra({ selected, onSelect, showLabels, strings = 2, interactive = true }: Props) {
  const [hover, setHover] = useState<PartId | null>(null);
  const stringRefs = [useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null), useRef<THREE.Mesh>(null)];
  const amp = useRef([0, 0, 0]);
  const SX = STRING_X[strings];

  useEffect(() => {
    if (!interactive) return;
    return onPluck(({ string, strength }) => {
      if (string < 0 || string >= strings) return;
      amp.current[string] = Math.min(1.4, amp.current[string] + strength);
    });
  }, [interactive, strings]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    stringRefs.forEach((r, i) => {
      const m = r.current;
      if (!m) return;
      amp.current[i] *= Math.exp(-dt * 2.2);
      const a = amp.current[i];
      m.position.x = SX[i] + Math.sin(t * (i ? 71 : 53)) * a * 0.03;
      m.scale.x = m.scale.z = 1 + a * 1.6;
      (m.material as THREE.MeshStandardMaterial).emissiveIntensity = (selected === 'ishek' || hover === 'ishek' ? 0.8 : 0) + a * 1.5;
    });
  });

  const geos = useMemo(() => {
    const pts = PROFILE.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
    // Шанақтың арқасы: жарты айналым (артқы жақ), тереңдігі кейін масштабпен азайтылады
    const back = new THREE.LatheGeometry(pts, 48, Math.PI / 2, Math.PI);
    // Бет қақпақ: сұлбаның айна бейнесі
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    PROFILE.forEach(([r, y]) => shape.lineTo(r, y));
    [...PROFILE].reverse().forEach(([r, y]) => shape.lineTo(-r, y));
    const top = new THREE.ShapeGeometry(shape, 24);
    // Шетіндегі жиек
    const rimCurve = new THREE.CatmullRomCurve3([
      ...PROFILE.map(([r, y]) => new THREE.Vector3(r, y, 0)),
      ...[...PROFILE].reverse().map(([r, y]) => new THREE.Vector3(-r, y, 0)),
    ]);
    const rim = new THREE.TubeGeometry(rimCurve, 120, 0.025, 6, false);
    const horn = new THREE.ExtrudeGeometry(ramHornShape(), { depth: 0.02, bevelEnabled: false, curveSegments: 6 });
    return { back, top, rim, horn };
  }, []);

  const frets = useMemo(() => FRET_SEMIS.map((s) => ({ s, y: fretY(s) })), []);

  const glow = (id: PartId) => (selected === id ? 0.55 : hover === id ? 0.35 : 0);

  const handlers = (id: PartId, extra?: (e: ThreeEvent<MouseEvent>) => void) => (!interactive ? {} : {
    onClick: (e: ThreeEvent<MouseEvent>) => {
      if (e.delta > 8) return; // айналдыру кезіндегі басуды елемеу
      e.stopPropagation();
      onSelect(id);
      extra?.(e);
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setHover(id);
      document.body.style.cursor = 'pointer';
    },
    onPointerOut: () => {
      setHover((h) => (h === id ? null : h));
      document.body.style.cursor = '';
    },
  });

  const gold = '#ffcf66';

  return (
    <group>
      {/* ШАНАҚ */}
      <mesh geometry={geos.back} scale={[1, 1, 0.72]} castShadow {...handlers('shanaq')}>
        <meshStandardMaterial color="#6e3f1d" roughness={0.42} metalness={0.05} side={THREE.DoubleSide} emissive={gold} emissiveIntensity={glow('shanaq')} />
      </mesh>
      <mesh geometry={geos.rim} position-z={0.005}>
        <meshStandardMaterial color="#3f230f" roughness={0.5} />
      </mesh>

      {/* БЕТ ҚАҚПАҚ */}
      <group position-z={0.01}>
        <mesh geometry={geos.top} castShadow receiveShadow {...handlers('betqaqpaq')}>
          <meshStandardMaterial color="#d2a36a" roughness={0.55} emissive={gold} emissiveIntensity={glow('betqaqpaq')} />
        </mesh>
        {/* Дыбыс тесіктері */}
        {Array.from({ length: 7 }).map((_, i) => {
          const a = (i / 7) * Math.PI * 2;
          const [x, y] = i === 6 ? [0, 1.78] : [Math.cos(a) * 0.13, 1.78 + Math.sin(a) * 0.13];
          return (
            <mesh key={i} position={[x, y, 0.004]}>
              <circleGeometry args={[0.035, 12]} />
              <meshBasicMaterial color="#1c0f06" />
            </mesh>
          );
        })}
        {/* Алтын оюлы инкрустация */}
        <mesh geometry={geos.horn} position={[0, 1.18, 0.004]} scale={0.32}>
          <meshStandardMaterial color="#e8c264" metalness={0.75} roughness={0.25} emissive="#8a6510" emissiveIntensity={0.35} />
        </mesh>
      </group>

      {/* ТИЕК */}
      <mesh position={[0, BRIDGE_Y, 0.075]} castShadow {...handlers('tiek')}>
        <boxGeometry args={[0.32, 0.05, 0.12]} />
        <meshStandardMaterial color="#f0e6cf" roughness={0.4} emissive={gold} emissiveIntensity={glow('tiek') * 1.4} />
      </mesh>
      {/* Ішек байланатын төменгі ілгек */}
      <mesh position={[0, 0.06, 0.03]}>
        <boxGeometry args={[0.14, 0.08, 0.06]} />
        <meshStandardMaterial color="#3f230f" />
      </mesh>

      {/* МОЙЫН */}
      <mesh position={[0, (BODY_LEN + NUT_Y) / 2 - 0.02, -0.075]} castShadow {...handlers('moiyn')}>
        <boxGeometry args={[0.26, NUT_Y - BODY_LEN + 0.12, 0.16]} />
        <meshStandardMaterial color="#5a3418" roughness={0.45} emissive={gold} emissiveIntensity={glow('moiyn')} />
      </mesh>
      {/* Мойын мен шанақтың түйісі */}
      <mesh position={[0, BODY_LEN - 0.05, -0.12]} scale={[1, 1, 0.8]}>
        <sphereGeometry args={[0.18, 16, 12]} />
        <meshStandardMaterial color="#5a3418" roughness={0.45} />
      </mesh>

      {/* ПЕРНЕЛЕР */}
      {frets.map(({ s, y }, i) => (
        <mesh
          key={s}
          position={[0, y, 0.012]}
          {...handlers('perne', () => pluckString(1, s, 0.9))}
        >
          <boxGeometry args={[0.3, 0.028, 0.03]} />
          <meshStandardMaterial
            color={i % 2 ? '#d9cfb8' : '#cfc3a6'}
            metalness={0.3}
            roughness={0.4}
            emissive={gold}
            emissiveIntensity={glow('perne') * 1.6}
          />
        </mesh>
      ))}
      {/* Басуға жеңіл болу үшін перне аймағының көрінбейтін «нысанасы» */}
      {frets.map(({ s, y }) => (
        <mesh key={`hit-${s}`} position={[0, y - 0.04, 0.03]} {...handlers('perne', () => pluckString(1, s, 0.9))}>
          <boxGeometry args={[0.36, 0.1, 0.04]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      ))}

      {/* Тиекше (жоғарғы) */}
      <mesh position={[0, NUT_Y, 0.03]}>
        <boxGeometry args={[0.28, 0.04, 0.08]} />
        <meshStandardMaterial color="#f0e6cf" />
      </mesh>

      {/* БАС пен ҚҰЛАҚТАР */}
      <group {...handlers('qulaq')}>
        <mesh position={[0, NUT_Y + 0.42, -0.08]} rotation-x={-0.12} castShadow>
          <boxGeometry args={[0.3, 0.86, 0.15]} />
          <meshStandardMaterial color="#4e2c13" roughness={0.45} emissive={gold} emissiveIntensity={glow('qulaq') * 0.6} />
        </mesh>
        {[0, 1].map((i) => {
          const y = NUT_Y + 0.3 + i * 0.32;
          const side = i ? 1 : -1;
          return (
            <group key={i} position={[side * 0.22, y, -0.09]}>
              <mesh rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.035, 0.035, 0.3, 10]} />
                <meshStandardMaterial color="#2e1a0b" emissive={gold} emissiveIntensity={glow('qulaq')} />
              </mesh>
              <mesh position-x={side * 0.17} scale={[0.6, 1, 1]}>
                <sphereGeometry args={[0.09, 14, 10]} />
                <meshStandardMaterial color="#2e1a0b" roughness={0.35} emissive={gold} emissiveIntensity={glow('qulaq')} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* ІШЕКТЕР — шертуге болады */}
      {SX.map((_, i) => {
        const len = Math.hypot(NUT_Y - BRIDGE_Y, 0.06);
        return (
          <group key={i}>
            <mesh ref={stringRefs[i]} position={[SX[i], (NUT_Y + BRIDGE_Y) / 2, 0.11]} rotation-x={0.0106}>
              <cylinderGeometry args={[i ? 0.009 : 0.012, i ? 0.009 : 0.012, len, 6]} />
              <meshStandardMaterial color="#f6f0e0" roughness={0.3} emissive={gold} emissiveIntensity={0} />
            </mesh>
            <mesh
              position={[SX[i] * (strings === 3 ? 1.2 : 1.6), (BRIDGE_Y + BODY_LEN) / 2 + 0.05, 0.13]}
              {...handlers('ishek', () => pluckString(i, 0, 1))}
            >
              {/* Шерту аймағы — шанақтың үсті, перне аймағын жаппайды */}
              <boxGeometry args={[strings === 3 ? 0.075 : 0.11, BODY_LEN - BRIDGE_Y - 0.1, 0.08]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} />
            </mesh>
          </group>
        );
      })}

      {/* АТАУЛАР */}
      {(Object.keys(LABEL_POS) as PartId[]).map((id) =>
        interactive && (showLabels || hover === id || selected === id) ? (
          <Html key={id} position={LABEL_POS[id]} center distanceFactor={13} zIndexRange={[10, 0]} style={{ pointerEvents: 'none' }}>
            <div className={`part-label ${selected === id ? 'is-active' : ''}`}>{partById(id).name}</div>
          </Html>
        ) : null,
      )}
    </group>
  );
}
