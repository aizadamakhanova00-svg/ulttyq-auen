import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { Html, OrbitControls, Sparkles } from '@react-three/drei';
import { Dombyra } from './Dombyra';
import { OrnamentRing } from './Effects';
import type { PartId } from '../data/dombyra';

/** Екі ішекті және үш ішекті домбыраны қатар қойып салыстыру */
export default function CompareScene({ selected, onSelect, showLabels }: { selected: PartId | null; onSelect: (id: PartId) => void; showLabels: boolean }) {
  return (
    <Canvas dpr={[1, 1.75]} camera={{ position: [0, 4.4, 13.5], fov: 42 }}>
      <color attach="background" args={['#0a1430']} />
      <Suspense fallback={null}>
        <ambientLight intensity={0.55} />
        <hemisphereLight args={['#cfe8ff', '#3a2a14', 0.9]} />
        <spotLight position={[0, 10, 9]} angle={0.55} penumbra={0.8} intensity={140} decay={1.6} color="#ffe2b0" />
        <OrnamentRing radius={5.5} />
        <group position={[-1.9, 0.4, 0]} rotation-y={0.18}>
          <Dombyra selected={selected} onSelect={onSelect} showLabels={showLabels} />
          <Html position={[0, -0.25, 0.6]} center distanceFactor={12} zIndexRange={[10, 0]}>
            <span className="part-label is-active">Екі ішекті</span>
          </Html>
        </group>
        <group position={[1.9, 0.4, 0]} rotation-y={-0.18}>
          <Dombyra selected={null} onSelect={() => {}} showLabels={false} strings={3} />
          <Html position={[0, -0.25, 0.6]} center distanceFactor={12} zIndexRange={[10, 0]}>
            <span className="part-label">Үш ішекті</span>
          </Html>
        </group>
        <Sparkles count={40} scale={[10, 7, 6]} position={[0, 3.5, 0]} size={2.4} speed={0.3} color="#ffe39a" />
      </Suspense>
      <OrbitControls target={[0, 3.2, 0]} enablePan={false} minDistance={4} maxDistance={16} maxPolarAngle={Math.PI * 0.55} />
    </Canvas>
  );
}
