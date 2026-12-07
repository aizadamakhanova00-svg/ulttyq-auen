import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { terrainHeight, WATER_LEVEL, fbm } from './terrain';

/** Күн оң жақ алдыңғы жоғарыда: домбыра мен киіз үйлер камераға қарай жарықталады */
export const SUN_POS: [number, number, number] = [110, 95, 60];
const HORIZON = '#d3e6ef';

/** Көк аспан: градиентті күмбез + күннің жұмсақ шұғыласы */
function SkyDome() {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color('#1f5fae') },
          mid: { value: new THREE.Color('#6fb3e0') },
          horizon: { value: new THREE.Color(HORIZON) },
          sunDir: { value: new THREE.Vector3(...SUN_POS).normalize() },
        },
        vertexShader: `varying vec3 vDir;
          void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
        fragmentShader: `uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunDir; varying vec3 vDir;
          void main(){
            float h = clamp(vDir.y, 0.0, 1.0);
            vec3 c = mix(horizon, mid, smoothstep(0.0, 0.18, h));
            c = mix(c, top, smoothstep(0.18, 0.75, h));
            float s = max(dot(normalize(vDir), sunDir), 0.0);
            c += vec3(1.0, 0.86, 0.6) * (pow(s, 600.0) * 2.5 + pow(s, 12.0) * 0.25);
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    [],
  );
  return (
    <mesh material={mat} renderOrder={-1}>
      <sphereGeometry args={[2000, 32, 16]} />
    </mesh>
  );
}


function Terrain() {
  const geo = useMemo(() => {
    const size = 520;
    const seg = 170;
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const grass = new THREE.Color('#7f9a4a');
    const grassDark = new THREE.Color('#5e7a39');
    const golden = new THREE.Color('#c9b26a');
    const sand = new THREE.Color('#bba77a');
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = terrainHeight(x, z);
      pos.setY(i, h);
      const n = fbm(x * 0.05, z * 0.05, 3);
      tmp.copy(grass).lerp(grassDark, n);
      tmp.lerp(golden, Math.min(1, Math.max(0, fbm(x * 0.012 + 9, z * 0.012, 3) * 1.6 - 0.55)));
      if (h < WATER_LEVEL + 0.35) tmp.lerp(sand, Math.min(1, (WATER_LEVEL + 0.35 - h) * 2));
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
    </mesh>
  );
}

function Water() {
  const mat = useRef<THREE.MeshStandardMaterial>(null);
  useFrame(({ clock }) => {
    if (mat.current) mat.current.emissiveIntensity = 0.18 + Math.sin(clock.elapsedTime * 0.8) * 0.04;
  });
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={WATER_LEVEL}>
      <planeGeometry args={[520, 520]} />
      <meshStandardMaterial
        ref={mat}
        color="#4a9cc4"
        emissive="#6cc3e8"
        emissiveIntensity={0.18}
        roughness={0.12}
        metalness={0.55}
        transparent
        opacity={0.9}
      />
    </mesh>
  );
}

function Mountains() {
  const peaks = useMemo(() => {
    const arr: { pos: [number, number, number]; h: number; r: number; snow: boolean }[] = [];
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 46; i++) {
      // Негізінен артқы жақта (солтүстік) — Алатаудың бейнесі
      const a = Math.PI * (1.02 + rnd() * 0.96);
      const R = 250 + rnd() * 70;
      const h = 34 + rnd() * 50;
      arr.push({ pos: [Math.cos(a) * R, -2, Math.sin(a) * R], h, r: h * (0.85 + rnd() * 0.5), snow: h > 54 });
    }
    return arr;
  }, []);
  return (
    <group>
      {peaks.map((p, i) => (
        <group key={i} position={p.pos}>
          <mesh position-y={p.h / 2}>
            <coneGeometry args={[p.r, p.h, 7]} />
            <meshStandardMaterial color="#7d8fa8" flatShading roughness={1} />
          </mesh>
          {p.snow && (
            <mesh position-y={p.h * 0.83}>
              <coneGeometry args={[p.r * 0.36, p.h * 0.36, 7]} />
              <meshStandardMaterial color="#f4f7fb" flatShading roughness={0.9} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/** Даланың шөбі мен селеуі (instanced) */
function Grass() {
  const { grass, flowers } = useMemo(() => {
    const grass: THREE.Matrix4[] = [];
    const flowers: { m: THREE.Matrix4; c: THREE.Color }[] = [];
    const dummy = new THREE.Object3D();
    let seed = 42;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    const palette = ['#f4d35e', '#e9724c', '#f7f3e3', '#c05570'].map((c) => new THREE.Color(c));
    for (let i = 0; i < 3200; i++) {
      const r = 8 + Math.sqrt(rnd()) * 95;
      const a = rnd() * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const h = terrainHeight(x, z);
      if (h < WATER_LEVEL + 0.2) continue;
      dummy.position.set(x, h, z);
      dummy.rotation.set((rnd() - 0.5) * 0.4, rnd() * Math.PI, (rnd() - 0.5) * 0.4);
      const s = 0.5 + rnd() * 0.9;
      dummy.scale.set(s, s * (0.8 + rnd()), s);
      dummy.updateMatrix();
      grass.push(dummy.matrix.clone());
      if (rnd() < 0.12) {
        dummy.position.y += 0.5 * s;
        dummy.scale.setScalar(0.5 + rnd() * 0.5);
        dummy.updateMatrix();
        flowers.push({ m: dummy.matrix.clone(), c: palette[Math.floor(rnd() * palette.length)] });
      }
    }
    return { grass, flowers };
  }, []);

  const setGrass = (m: THREE.InstancedMesh | null) => {
    if (!m) return;
    grass.forEach((mat, i) => m.setMatrixAt(i, mat));
    m.instanceMatrix.needsUpdate = true;
  };
  const setFlowers = (m: THREE.InstancedMesh | null) => {
    if (!m) return;
    flowers.forEach((f, i) => {
      m.setMatrixAt(i, f.m);
      m.setColorAt(i, f.c);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  };

  return (
    <group>
      <instancedMesh ref={setGrass} args={[undefined, undefined, grass.length]} frustumCulled={false}>
        <coneGeometry args={[0.07, 0.9, 3]} />
        <meshStandardMaterial color="#a8b46a" roughness={1} />
      </instancedMesh>
      <instancedMesh ref={setFlowers} args={[undefined, undefined, flowers.length]} frustumCulled={false}>
        <sphereGeometry args={[0.12, 6, 5]} />
        <meshStandardMaterial roughness={0.8} />
      </instancedMesh>
    </group>
  );
}

function Clouds() {
  const group = useRef<THREE.Group>(null);
  const clouds = useMemo(() => {
    const out: { pos: [number, number, number]; puffs: [number, number, number, number][] }[] = [];
    let seed = 99;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.9 + rnd() * 1.2);
      const R = 70 + rnd() * 80;
      const puffs: [number, number, number, number][] = [];
      const n = 5 + Math.floor(rnd() * 4);
      for (let j = 0; j < n; j++) puffs.push([(j - n / 2) * 3.2 + rnd() * 2, rnd() * 2, rnd() * 3, 3 + rnd() * 2.5]);
      out.push({ pos: [Math.cos(a) * R, 34 + rnd() * 16, Math.sin(a) * R], puffs });
    }
    return out;
  }, []);
  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.004;
  });
  return (
    <group ref={group}>
      {clouds.map((c, i) => (
        <group key={i} position={c.pos}>
          {c.puffs.map((p, j) => (
            <mesh key={j} position={[p[0], p[1], p[2]]} scale={[p[3], p[3] * 0.62, p[3]]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshLambertMaterial color="#ffffff" transparent opacity={0.88} fog={false} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

export function Steppe() {
  return (
    <group>
      <SkyDome />
      <fog attach="fog" args={[HORIZON, 80, 420]} />
      <hemisphereLight args={['#d7ecff', '#7a6a45', 1.1]} />
      <directionalLight
        position={SUN_POS}
        intensity={2.4}
        color="#fff1d6"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-22}
        shadow-camera-right={22}
        shadow-camera-top={22}
        shadow-camera-bottom={-22}
        shadow-camera-near={10}
        shadow-camera-far={400}
        shadow-bias={-0.0004}
      />
      <Terrain />
      <Water />
      <Mountains />
      <Grass />
      <Clouds />
    </group>
  );
}
