import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { ChevronLeft, ChevronRight, MessageCircle, Volume2, VolumeX, X } from 'lucide-react';
import { pluckFreq } from '../audio/engine';
import { speak, stopSpeech, setVoiceEnabled, useVoiceEnabled } from '../audio/speech';

// «Әуенші» — 3D далада жүретін гид қыз: ұлттық киімде, қолында домбыра.
// Сөздері алдын ала жазылған сценарий бойынша көрсетіледі (AI емес).

const SKIN = '#f0c8a0';
const HAIR = '#24140c';
const DRESS = '#b3263a';
const VEST = '#1d3270';
const GOLD = '#e8c264';
const WHITE = '#fbf6ea';
const HAT = '#8a1730';
const WOOD = '#8a5326';

/** Гид сөйлеп тұрғанда камера өздігінен айналмауы үшін */
export const guideState = { talking: false };

const UP = new THREE.Vector3(0, 1, 0);
const _d = new THREE.Vector3();

/** Цилиндрді екі нүктенің арасына орналастыру (қол сүйектері үшін) */
function placeLimb(m: THREE.Object3D | null, a: THREE.Vector3, b: THREE.Vector3) {
  if (!m) return;
  _d.subVectors(b, a);
  const len = _d.length();
  m.position.copy(a).addScaledVector(_d, 0.5);
  m.quaternion.setFromUnitVectors(UP, _d.normalize());
  m.scale.set(1, len, 1);
}

function lathe(points: [number, number][], seg = 28) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}

/** Кішкентай домбыра: +Y осі бойымен мойны, шанағы басында */
function MiniDombyra() {
  const body = useMemo(
    () =>
      lathe([
        [0, -0.17],
        [0.07, -0.165],
        [0.11, -0.1],
        [0.115, -0.02],
        [0.09, 0.07],
        [0.05, 0.13],
        [0.028, 0.16],
      ]),
    [],
  );
  return (
    <group>
      <mesh geometry={body} scale={[1, 1, 0.5]} castShadow>
        <meshStandardMaterial color={WOOD} roughness={0.5} />
      </mesh>
      {/* Қақпақтағы өрнек */}
      <mesh position={[0, -0.05, 0.056]}>
        <circleGeometry args={[0.035, 18]} />
        <meshStandardMaterial color={GOLD} metalness={0.6} roughness={0.35} />
      </mesh>
      {/* Мойын, басы */}
      <mesh position={[0, 0.42, 0.005]} castShadow>
        <boxGeometry args={[0.034, 0.56, 0.026]} />
        <meshStandardMaterial color="#5e3517" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.74, -0.01]} rotation-x={-0.25}>
        <boxGeometry args={[0.044, 0.1, 0.03]} />
        <meshStandardMaterial color="#5e3517" roughness={0.6} />
      </mesh>
      {[0.3, 0.4, 0.5, 0.58].map((y) => (
        <mesh key={y} position={[0, y, 0.019]}>
          <boxGeometry args={[0.036, 0.004, 0.004]} />
          <meshStandardMaterial color="#d8c3a0" />
        </mesh>
      ))}
      {[-0.008, 0.008].map((x) => (
        <mesh key={x} position={[x, 0.27, 0.058 - Math.abs(x)]}>
          <boxGeometry args={[0.0025, 0.86, 0.0025]} />
          <meshStandardMaterial color="#f4ead2" />
        </mesh>
      ))}
    </group>
  );
}

interface Pose {
  walk: number; // қадам фазасы
  moving: number; // 0..1
  strum: number; // 0..1
}

/** Қыздың денесі (биіктігі ≈ 1.8 бірлік, +Z жаққа қарайды) */
function GirlModel({ pose }: { pose: React.MutableRefObject<Pose> }) {
  const root = useRef<THREE.Group>(null);
  const dress = useRef<THREE.Group>(null);
  const footL = useRef<THREE.Mesh>(null);
  const footR = useRef<THREE.Mesh>(null);
  const uR = useRef<THREE.Mesh>(null);
  const fR = useRef<THREE.Mesh>(null);
  const hR = useRef<THREE.Mesh>(null);
  const uL = useRef<THREE.Mesh>(null);
  const fL = useRef<THREE.Mesh>(null);
  const hL = useRef<THREE.Mesh>(null);
  const feathers = useRef<THREE.Group>(null);
  const braidL = useRef<THREE.Group>(null);
  const braidR = useRef<THREE.Group>(null);

  const geo = useMemo(
    () => ({
      skirt: lathe([
        [0.45, 0],
        [0.43, 0.06],
        [0.34, 0.34],
        [0.25, 0.6],
        [0.185, 0.8],
        [0.175, 0.9],
      ]),
      frill: lathe([
        [0.5, 0.0],
        [0.49, 0.07],
        [0.455, 0.16],
        [0.43, 0.2],
      ]),
      vest: lathe([
        [0.18, 0.84],
        [0.19, 0.96],
        [0.195, 1.1],
        [0.18, 1.23],
        [0.14, 1.32],
        [0.06, 1.37],
      ]),
      hair: new THREE.SphereGeometry(0.137, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.56),
    }),
    [],
  );

  // Домбыраның орны мен бағыты (дене координаттарында)
  const dom = useMemo(() => {
    const base = new THREE.Vector3(-0.07, 0.98, 0.27);
    const dir = new THREE.Vector3(0.52, 0.46, 0.04).normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(UP, dir);
    return { base, dir, quat };
  }, []);

  const pts = useMemo(
    () => ({
      shR: new THREE.Vector3(-0.2, 1.29, 0.02),
      elR: new THREE.Vector3(-0.29, 1.04, 0.1),
      shL: new THREE.Vector3(0.2, 1.29, 0.02),
      elL: new THREE.Vector3(0.33, 1.1, 0.12),
      hR: new THREE.Vector3(),
      hL: new THREE.Vector3(),
    }),
    [],
  );

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const p = pose.current;
    const s = Math.sin(p.walk);
    if (root.current) root.current.position.y = Math.abs(s) * 0.035 * p.moving + Math.sin(t * 1.6) * 0.006;
    if (dress.current) dress.current.rotation.z = s * 0.035 * p.moving;
    if (footL.current) footL.current.position.z = 0.36 + s * 0.09 * p.moving;
    if (footR.current) footR.current.position.z = 0.36 - s * 0.09 * p.moving;
    if (feathers.current) feathers.current.rotation.z = Math.sin(t * 2.2) * 0.08 + s * 0.05 * p.moving;
    if (braidL.current) braidL.current.rotation.x = Math.sin(p.walk * 2) * 0.04 * p.moving;
    if (braidR.current) braidR.current.rotation.x = -Math.sin(p.walk * 2) * 0.04 * p.moving;

    // Оң қол — шанақта (шертеді), сол қол — мойында
    const strum = Math.sin(t * 15) * 0.05 * p.strum;
    pts.hR.copy(dom.base).add(_d.set(0.02, 0.04 + strum, 0.08));
    pts.hL.copy(dom.base).addScaledVector(dom.dir, 0.5).add(_d.set(0, -0.02, 0.03));
    placeLimb(uR.current, pts.shR, pts.elR);
    placeLimb(fR.current, pts.elR, pts.hR);
    placeLimb(uL.current, pts.shL, pts.elL);
    placeLimb(fL.current, pts.elL, pts.hL);
    hR.current?.position.copy(pts.hR);
    hL.current?.position.copy(pts.hL);
  });

  const braid = (side: 1 | -1, ref: React.RefObject<THREE.Group>) => (
    <group ref={ref} position={[side * 0.1, 1.46, -0.02]}>
      {Array.from({ length: 8 }, (_, i) => {
        const k = i / 7;
        return (
          <mesh key={i} position={[side * (0.04 * k), -k * 0.44, 0.04 + k * 0.13]} castShadow>
            <sphereGeometry args={[0.034 - k * 0.012, 10, 8]} />
            <meshStandardMaterial color={HAIR} roughness={0.8} />
          </mesh>
        );
      })}
      {/* Шолпы */}
      <mesh position={[side * 0.04, -0.5, 0.18]}>
        <coneGeometry args={[0.025, 0.06, 10]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh position={[side * 0.04, -0.47, 0.175]}>
        <sphereGeometry args={[0.018, 10, 8]} />
        <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} />
      </mesh>
    </group>
  );

  return (
    <group ref={root}>
      {/* Етік */}
      <mesh ref={footL} position={[0.08, 0.035, 0.36]} scale={[0.06, 0.04, 0.11]} castShadow>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#5a1a1a" roughness={0.5} />
      </mesh>
      <mesh ref={footR} position={[-0.08, 0.035, 0.36]} scale={[0.06, 0.04, 0.11]} castShadow>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#5a1a1a" roughness={0.5} />
      </mesh>

      {/* Көйлек пен бұрмалы етек */}
      <group ref={dress}>
        <mesh geometry={geo.skirt} castShadow>
          <meshStandardMaterial color={DRESS} roughness={0.55} side={THREE.DoubleSide} />
        </mesh>
        <mesh geometry={geo.frill} castShadow>
          <meshStandardMaterial color={WHITE} roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh position-y={0.2} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.43, 0.012, 8, 40]} />
          <meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position-y={0.42} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.31, 0.008, 8, 40]} />
          <meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.3} />
        </mesh>
      </group>

      {/* Камзол, белбеу */}
      <mesh geometry={geo.vest} scale={[1, 1, 0.78]} castShadow>
        <meshStandardMaterial color={VEST} roughness={0.45} />
      </mesh>
      <mesh position-y={0.87} rotation-x={Math.PI / 2} scale={[1, 0.8, 1]}>
        <torusGeometry args={[0.185, 0.02, 8, 32]} />
        <meshStandardMaterial color={GOLD} metalness={0.75} roughness={0.3} />
      </mesh>
      {[-0.055, 0.055].map((x) => (
        <mesh key={x} position={[x, 1.1, 0.148]} rotation-x={-0.1}>
          <boxGeometry args={[0.014, 0.42, 0.01]} />
          <meshStandardMaterial color={GOLD} metalness={0.7} roughness={0.3} />
        </mesh>
      ))}
      {/* Ақ жаға */}
      <mesh position-y={1.36} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.06, 0.018, 8, 20]} />
        <meshStandardMaterial color={WHITE} />
      </mesh>

      {/* Қолдар: ақ жең, қолдың басы */}
      {[uR, fR, uL, fL].map((r, i) => (
        <mesh key={i} ref={r} castShadow>
          <cylinderGeometry args={i % 2 ? [0.036, 0.05, 1, 10] : [0.05, 0.045, 1, 10]} />
          <meshStandardMaterial color={i % 2 ? WHITE : VEST} roughness={0.6} />
        </mesh>
      ))}
      <mesh ref={hR}>
        <sphereGeometry args={[0.036, 10, 8]} />
        <meshStandardMaterial color={SKIN} roughness={0.7} />
      </mesh>
      <mesh ref={hL}>
        <sphereGeometry args={[0.036, 10, 8]} />
        <meshStandardMaterial color={SKIN} roughness={0.7} />
      </mesh>

      {/* Домбыра */}
      <group position={dom.base} quaternion={dom.quat}>
        <MiniDombyra />
      </group>

      {/* Мойын мен бас */}
      <mesh position-y={1.4}>
        <cylinderGeometry args={[0.045, 0.05, 0.08, 12]} />
        <meshStandardMaterial color={SKIN} roughness={0.7} />
      </mesh>
      <group position-y={1.53}>
        <mesh scale={[1, 1.08, 1]} castShadow>
          <sphereGeometry args={[0.125, 24, 18]} />
          <meshStandardMaterial color={SKIN} roughness={0.7} />
        </mesh>
        {[-0.045, 0.045].map((x) => (
          <group key={x}>
            <mesh position={[x, 0.01, 0.112]}>
              <sphereGeometry args={[0.015, 10, 8]} />
              <meshStandardMaterial color="#1a0f0a" roughness={0.3} />
            </mesh>
            <mesh position={[x * 1.05, 0.045, 0.112]} rotation-z={x > 0 ? -0.15 : 0.15}>
              <boxGeometry args={[0.04, 0.007, 0.006]} />
              <meshStandardMaterial color={HAIR} />
            </mesh>
            <mesh position={[x * 1.35, -0.03, 0.098]}>
              <sphereGeometry args={[0.018, 10, 8]} />
              <meshStandardMaterial color="#f08a8a" transparent opacity={0.55} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, -0.05, 0.118]} rotation-z={Math.PI} scale={[1, 0.7, 1]}>
          <torusGeometry args={[0.022, 0.005, 6, 12, Math.PI]} />
          <meshStandardMaterial color="#b0404a" />
        </mesh>
        {/* Шаш */}
        <mesh geometry={geo.hair} rotation-x={-0.42} position={[0, 0.005, -0.01]} castShadow>
          <meshStandardMaterial color={HAIR} roughness={0.75} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.03, -0.045]}>
          <sphereGeometry args={[0.118, 18, 14]} />
          <meshStandardMaterial color={HAIR} roughness={0.75} />
        </mesh>
        {/* Үкілі тақия */}
        <group position={[0, 0.125, -0.012]} rotation-x={-0.18}>
          <mesh castShadow>
            <cylinderGeometry args={[0.095, 0.112, 0.09, 24]} />
            <meshStandardMaterial color={HAT} roughness={0.45} />
          </mesh>
          <mesh position-y={-0.035} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.112, 0.012, 8, 28]} />
            <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} />
          </mesh>
          <mesh position-y={0.05}>
            <sphereGeometry args={[0.03, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.25} />
          </mesh>
          <group ref={feathers} position-y={0.06}>
            {[-0.5, -0.25, 0, 0.25, 0.5].map((a, i) => (
              <mesh key={a} position={[Math.sin(a) * 0.06, 0.08 + (i % 2) * 0.015, 0]} rotation-z={-a} scale={[0.028, 0.09, 0.028]}>
                <sphereGeometry args={[1, 8, 8]} />
                <meshStandardMaterial color={WHITE} roughness={0.95} />
              </mesh>
            ))}
          </group>
        </group>
      </group>
      {braid(1, braidL)}
      {braid(-1, braidR)}
    </group>
  );
}

// ---------------- Мінез-құлық: жүру, тоқтау, сөйлеу ----------------

const PENTA = [196, 220, 261.63, 293.66, 329.63, 392];

function playPhrase() {
  const n = 4 + Math.floor(Math.random() * 2);
  let idx = 2 + Math.floor(Math.random() * 2);
  for (let k = 0; k < n; k++) {
    window.setTimeout(() => {
      pluckFreq(PENTA[idx], { strength: 0.45, gain: 0.32, pan: 0 });
      if (k % 2 === 0) pluckFreq(PENTA[0] * 0.75, { strength: 0.3, gain: 0.22 });
    }, k * 210);
    idx = Math.max(0, Math.min(PENTA.length - 1, idx + (Math.random() < 0.5 ? -1 : 1)));
  }
}

/** Тар экранда (телефон) гид ортаға жақын жүреді, әйтпесе кадрдан шығып кетеді */
const isNarrow = () => typeof window !== 'undefined' && window.innerWidth / window.innerHeight < 0.85;

function waypoint(prevAngle: number) {
  const [lo, hi] = isNarrow() ? [0.45, 0.55] : [0.14, 0.86];
  const a = Math.min(Math.PI * hi, Math.max(Math.PI * lo, prevAngle + (Math.random() - 0.5) * Math.PI * (isNarrow() ? 0.2 : 0.5)));
  const r = 7.0 + Math.random() * 0.8;
  return { a, p: new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r) };
}

const _p = new THREE.Vector3();
/** Сөз терезесі экраннан шығып кетпеуі үшін орнын шектеу */
function clampToScreen(el: THREE.Object3D, cam: THREE.Camera, size: { width: number; height: number }) {
  _p.setFromMatrixPosition(el.matrixWorld).project(cam);
  const x = (_p.x * 0.5 + 0.5) * size.width;
  const y = (-_p.y * 0.5 + 0.5) * size.height;
  const half = Math.min(150, size.width * 0.35) + 10;
  const right = 62;
  return [Math.min(size.width - half - right, Math.max(half, x)), Math.max(250, Math.min(size.height - 110, y))];
}

export interface GuideGirlProps {
  lines: string[];
  active: boolean;
  hidden?: boolean;
  name?: string;
  scale?: number;
}

export function GuideGirl({ lines, active, hidden = false, name = 'Әуенші', scale = 1.6 }: GuideGirlProps) {
  const { camera } = useThree();
  const group = useRef<THREE.Group>(null);
  const pose = useRef<Pose>({ walk: 0, moving: 0, strum: 0 });
  const st = useRef({
    pos: isNarrow() ? new THREE.Vector3(0.7, 0, 7.2) : new THREE.Vector3(3.2, 0, 6.6),
    angle: isNarrow() ? Math.atan2(7.2, 0.7) : Math.atan2(6.6, 3.2),
    target: null as THREE.Vector3 | null,
    wait: 2,
    heading: 0,
    strumUntil: 0,
  });
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(0);
  const openRef = useRef(false);
  openRef.current = open;
  guideState.talking = open && active && !hidden;
  const text = lines[i] ?? '';
  const typing = shown < text.length;

  const sing = () => {
    st.current.strumUntil = performance.now() / 1000 + 1.2;
    playPhrase();
  };

  // Саяхат басталғанда бір рет өзі сәлемдеседі
  useEffect(() => {
    if (!active) return;
    const id = window.setTimeout(() => {
      setI(0);
      setOpen(true);
      sing();
    }, 2800);
    return () => window.clearTimeout(id);
  }, [active]);

  useEffect(() => {
    if (!open) return;
    setShown(0);
    const id = window.setInterval(() => setShown((s) => (s >= text.length ? s : s + 2)), 24);
    return () => window.clearInterval(id);
  }, [text, open]);

  // Қазақша дауыс: домбыра шертіліп біткен соң сөйлейді
  const voiceOn = useVoiceEnabled();
  useEffect(() => {
    if (!open || !voiceOn) return stopSpeech();
    speak(text, 650);
  }, [open, text, voiceOn]);
  useEffect(() => () => stopSpeech(), []);

  useEffect(() => {
    if (hidden) setOpen(false);
  }, [hidden]);

  const next = () => {
    if (typing) return setShown(text.length);
    if (i >= lines.length - 1) {
      setOpen(false);
      setI(0);
      return;
    }
    setI(i + 1);
    sing();
  };

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (!active) return;
    if (open) next();
    else {
      setOpen(true);
      sing();
    }
  };

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const s = st.current;
    const p = pose.current;
    const now = performance.now() / 1000;
    let faceAngle: number | null = null;
    let moving = false;

    if (!active || openRef.current) {
      faceAngle = Math.atan2(camera.position.x - s.pos.x, camera.position.z - s.pos.z);
      s.wait = 1.5;
    } else if (s.target) {
      const d = _d.subVectors(s.target, s.pos);
      d.y = 0;
      const dist = d.length();
      if (dist < 0.05) {
        s.target = null;
        s.wait = 2 + Math.random() * 3;
      } else {
        const step = Math.min(dist, 1.05 * dt);
        s.pos.addScaledVector(d.normalize(), step);
        faceAngle = Math.atan2(d.x, d.z);
        moving = true;
      }
    } else {
      s.wait -= dt;
      faceAngle = Math.atan2(camera.position.x - s.pos.x, camera.position.z - s.pos.z);
      if (s.wait <= 0) {
        const w = waypoint(s.angle);
        s.angle = w.a;
        s.target = w.p;
      }
    }

    if (faceAngle !== null) {
      let diff = faceAngle - s.heading;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      s.heading += diff * Math.min(1, dt * 5);
    }
    p.moving += ((moving ? 1 : 0) - p.moving) * Math.min(1, dt * 6);
    if (moving) p.walk += dt * 7.5;
    p.strum += ((now < s.strumUntil ? 1 : 0) - p.strum) * Math.min(1, dt * 10);
    g.position.copy(s.pos);
    g.rotation.y = s.heading;
  });

  const headY = 1.95 * scale;

  return (
    <group visible={!hidden}>
      <group ref={group}>
        <group
          scale={scale}
          onClick={onClick}
          onPointerOver={(e) => {
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => (document.body.style.cursor = '')}
        >
          <GirlModel pose={pose} />
          {/* Басуға ыңғайлы көрінбейтін аймақ */}
          <mesh position-y={0.95}>
            <cylinderGeometry args={[0.42, 0.5, 1.95, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} />
          </mesh>
        </group>
        {active && !hidden && (
          <Html position={[0, headY, 0]} zIndexRange={[18, 0]} style={{ pointerEvents: 'none' }} calculatePosition={open ? clampToScreen : undefined}>
            <div style={{ position: 'absolute', bottom: 0, left: 0, transform: 'translateX(-50%)', pointerEvents: 'auto' }}>
              {open ? (
                <div className="glass w-[min(70vw,300px)] rounded-2xl p-3 text-left shadow-glow" role="dialog" aria-label={`${name} — гид`}>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-base text-gold-300" title="Гидтің сөздері алдын ала дайындалған">
                      {name}
                    </p>
                    <button
                      type="button"
                      onClick={() => setVoiceEnabled(!voiceOn)}
                      className="ml-auto rounded-full p-1 text-cream-100/60 hover:text-gold-300"
                      aria-pressed={voiceOn}
                      aria-label={voiceOn ? 'Дауысты өшіру' : 'Дауыспен оқу'}
                      title={voiceOn ? 'Дауысты өшіру' : 'Дауыспен оқу'}
                    >
                      {voiceOn ? <Volume2 size={15} /> : <VolumeX size={15} />}
                    </button>
                    <button type="button" onClick={() => setOpen(false)} className="rounded-full p-1 text-cream-100/60 hover:text-cream-50" aria-label="Жабу">
                      <X size={14} />
                    </button>
                  </div>
                  <p className="mt-1 min-h-[3rem] cursor-pointer text-sm leading-snug text-cream-50" onClick={() => setShown(text.length)}>
                    {text.slice(0, shown)}
                  </p>
                  <div className="mt-2 flex items-center gap-1">
                    <span className="text-[11px] text-cream-100/50">
                      {i + 1}/{lines.length}
                    </span>
                    <button type="button" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0} className="icon-btn ml-auto !h-8 !w-8" aria-label="Алдыңғы">
                      <ChevronLeft size={16} />
                    </button>
                    <button type="button" onClick={next} className="btn-gold !px-3 !py-1 text-sm">
                      {typing ? 'Өткізу' : i === lines.length - 1 ? 'Рақмет' : 'Әрі қарай'}
                      {!typing && i < lines.length - 1 && <ChevronRight size={15} />}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setOpen(true);
                    sing();
                  }}
                  className="glass flex animate-bounce items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold text-gold-300"
                  aria-label={`${name} гидпен сөйлесу`}
                >
                  <MessageCircle size={13} /> {name}
                </button>
              )}
            </div>
          </Html>
        )}
      </group>
    </group>
  );
}
