import { useMemo } from 'react';
import * as THREE from 'three';

/** Киіз үй: кереге (қабырға), уық пен шаңырақ, есік, баскұр */
export function Yurt({ position = [0, 0, 0] as [number, number, number], rotation = 0, scale = 1 }) {
  const domeGeo = useMemo(() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      // Күмбездің иілген сызығы: кереге басынан шаңыраққа дейін
      const r = 3.6 - t * 3.0 - Math.sin(t * Math.PI) * 0.15;
      const y = Math.pow(t, 0.85) * 2.1 + Math.sin(t * Math.PI) * 0.35;
      pts.push(new THREE.Vector2(Math.max(0.6, r), y));
    }
    return new THREE.LatheGeometry(pts, 40);
  }, []);

  const felt = '#efe4cc';
  return (
    <group position={position} rotation-y={rotation} scale={scale}>
      {/* Кереге */}
      <mesh position-y={1} castShadow receiveShadow>
        <cylinderGeometry args={[3.6, 3.6, 2, 40, 1, true]} />
        <meshStandardMaterial color={felt} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      {/* Баскұр — оюлы белдеу */}
      <mesh position-y={1.75}>
        <cylinderGeometry args={[3.63, 3.63, 0.22, 40, 1, true]} />
        <meshStandardMaterial color="#a8322a" roughness={0.7} />
      </mesh>
      <mesh position-y={1.75}>
        <torusGeometry args={[3.645, 0.025, 6, 60]} />
        <meshStandardMaterial color="#e8c264" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh position-y={0.9}>
        <cylinderGeometry args={[3.62, 3.62, 0.08, 40, 1, true]} />
        <meshStandardMaterial color="#8a5a33" />
      </mesh>
      {/* Күмбез */}
      <mesh geometry={domeGeo} position-y={2} castShadow>
        <meshStandardMaterial color={felt} roughness={0.95} side={THREE.DoubleSide} />
      </mesh>
      {/* Күмбездегі арқандар */}
      {[2.3, 3.0].map((y, i) => (
        <mesh key={i} position-y={y} rotation-x={Math.PI / 2}>
          <torusGeometry args={[i === 0 ? 3.3 : 2.35, 0.03, 6, 48]} />
          <meshStandardMaterial color="#6b4423" />
        </mesh>
      ))}
      {/* Шаңырақ */}
      <group position-y={4.42}>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.62, 0.09, 8, 32]} />
          <meshStandardMaterial color="#6b4423" roughness={0.6} />
        </mesh>
        {[0, Math.PI / 2].map((r, i) => (
          <mesh key={i} rotation-y={r} position-y={0.12}>
            <boxGeometry args={[1.2, 0.06, 0.06]} />
            <meshStandardMaterial color="#8a5a33" />
          </mesh>
        ))}
      </group>
      {/* Есік */}
      <group position={[0, 0, 3.58]}>
        <mesh position-y={0.85} castShadow>
          <boxGeometry args={[1.1, 1.7, 0.12]} />
          <meshStandardMaterial color="#9c4a1d" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.85, 0.07]}>
          <boxGeometry args={[0.9, 1.5, 0.02]} />
          <meshStandardMaterial color="#b45d27" roughness={0.5} />
        </mesh>
        {[0.45, 1.25].map((y, i) => (
          <mesh key={i} position={[0, y, 0.09]} rotation-z={Math.PI / 4}>
            <boxGeometry args={[0.22, 0.22, 0.02]} />
            <meshStandardMaterial color="#e8c264" metalness={0.5} roughness={0.35} emissive="#7a5a10" emissiveIntensity={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
