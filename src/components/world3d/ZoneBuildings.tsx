"use client";

import { Html } from "@react-three/drei";
import { WORLD_ZONES, type WorldZone } from "./worldData";

export interface BuildingColliderSpec {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

// Compact miniature-scale campus buildings cleanly inside the R = 50m Race Track!
export const BUILDING_COLLIDERS: BuildingColliderSpec[] = [
  // 01 // ABOUT STUDIO [0, 0, -34] -> building centered at z = -38.5
  { pos: [0, 2.4, -38.5], halfExtents: [6.2, 2.4, 3.6] },
  // 02 // ENGINEERING LAB [34, 0, 0] -> building centered at x = +38.5
  { pos: [38.5, 2.6, 0], halfExtents: [3.6, 2.6, 6.4] },
  // 03 // LEADERSHIP HALL [-34, 0, 0] -> building centered at x = -38.5
  { pos: [-38.5, 2.6, 0], halfExtents: [3.6, 2.6, 6.6] },
  // 04 // COMMS HUB [0, 0, 34] -> building centered at z = +38.5
  { pos: [0, 2.6, 38.5], halfExtents: [5.8, 2.6, 3.5] },
];

function AboutStudioBuilding({ zone, isNight }: { zone: WorldZone; isNight: boolean }) {
  return (
    <group position={[0, 0, -4.5]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[13.2, 0.4, 7.8]} />
        <meshStandardMaterial color="#f6eee3" roughness={0.75} />
      </mesh>
      <mesh position={[0, 2.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.2, 4.0, 6.8]} />
        <meshStandardMaterial color="#fff8f0" roughness={0.55} />
      </mesh>
      <mesh position={[0, 2.5, 3.46]}>
        <boxGeometry args={[9.8, 2.5, 0.14]} />
        <meshPhysicalMaterial
          color={isNight ? "#0284c7" : "#38bdf8"}
          emissive={isNight ? "#0ea5e9" : "#0284c7"}
          emissiveIntensity={isNight ? 0.9 : 0.25}
          roughness={0.08}
          metalness={0.35}
          clearcoat={1}
        />
      </mesh>
      <mesh position={[0, 4.55, 0.4]} castShadow>
        <boxGeometry args={[13.4, 0.35, 8.0]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
      </mesh>
      {[-3.2, 0, 3.2].map((sx, idx) => (
        <mesh key={idx} position={[sx, 4.85, 0]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[2.4, 0.1, 1.8]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.7} roughness={0.2} />
        </mesh>
      ))}
      <Html position={[0, 5.8, 3.2]} center distanceFactor={28}>
        <div className="pointer-events-none px-3 py-1.5 rounded-lg bg-slate-950/90 border border-sky-400 text-center whitespace-nowrap shadow-xl">
          <div className="text-[9px] font-mono font-black tracking-widest text-sky-400">{zone.label}</div>
          <div className="text-[11px] font-mono font-bold text-white">GAURAV STUDIO HQ</div>
        </div>
      </Html>
    </group>
  );
}

function EngineeringLabBuilding({ zone, isNight }: { zone: WorldZone; isNight: boolean }) {
  return (
    <group position={[4.5, 0, 0]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.8, 0.4, 13.6]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 4.2, 12.6]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
      </mesh>
      {[-3.6, 0, 3.6].map((zOff, i) => (
        <mesh key={i} position={[-3.56, 2.6, zOff]}>
          <boxGeometry args={[0.14, 2.4, 2.4]} />
          <meshStandardMaterial
            color="#6366f1"
            emissive="#6366f1"
            emissiveIntensity={isNight ? 1.1 : 0.45}
          />
        </mesh>
      ))}
      <mesh position={[0, 4.9, -2.8]} castShadow>
        <boxGeometry args={[3.6, 0.7, 3.6]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 4.65, 2.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.0, 2.4, 28]} />
        <meshBasicMaterial color="#facc15" />
      </mesh>
      <Html position={[-3.5, 6.0, 0]} center distanceFactor={28}>
        <div className="pointer-events-none px-3 py-1.5 rounded-lg bg-slate-950/90 border border-indigo-400 text-center whitespace-nowrap shadow-xl">
          <div className="text-[9px] font-mono font-black tracking-widest text-indigo-400">{zone.label}</div>
          <div className="text-[11px] font-mono font-bold text-white">CERTIOWN • SDETM • UBA</div>
        </div>
      </Html>
    </group>
  );
}

function LeadershipHallBuilding({ zone, isNight }: { zone: WorldZone; isNight: boolean }) {
  return (
    <group position={[-4.5, 0, 0]}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[8.0, 0.5, 14.0]} />
        <meshStandardMaterial color="#f6eee3" roughness={0.7} />
      </mesh>
      <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
        <boxGeometry args={[7.0, 4.4, 12.8]} />
        <meshStandardMaterial color="#fff8f0" roughness={0.5} />
      </mesh>
      {[-4.4, -1.5, 1.5, 4.4].map((cz, i) => (
        <mesh key={i} position={[3.6, 2.6, cz]} castShadow>
          <cylinderGeometry args={[0.28, 0.32, 4.4, 12]} />
          <meshStandardMaterial color="#10b981" metalness={0.4} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={[0, 5.0, 0]} castShadow>
        <boxGeometry args={[7.6, 0.45, 13.4]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={isNight ? 0.5 : 0.15}
          metalness={0.65}
          roughness={0.25}
        />
      </mesh>
      <Html position={[3.5, 6.2, 0]} center distanceFactor={28}>
        <div className="pointer-events-none px-3 py-1.5 rounded-lg bg-slate-950/90 border border-emerald-400 text-center whitespace-nowrap shadow-xl">
          <div className="text-[9px] font-mono font-black tracking-widest text-emerald-400">{zone.label}</div>
          <div className="text-[11px] font-mono font-bold text-white">IITB RANK #5 • GSA • ICEM</div>
        </div>
      </Html>
    </group>
  );
}

function CommsHubBuilding({ zone, isNight }: { zone: WorldZone; isNight: boolean }) {
  return (
    <group position={[0, 0, 4.5]}>
      <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[12.4, 0.4, 7.6]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
      </mesh>
      <mesh position={[0, 2.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[11.4, 4.2, 6.8]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
      </mesh>
      <mesh position={[0, 2.5, -3.45]}>
        <boxGeometry args={[9.0, 2.0, 0.14]} />
        <meshStandardMaterial
          color="#f43f5e"
          emissive="#f43f5e"
          emissiveIntensity={isNight ? 0.95 : 0.35}
        />
      </mesh>
      <mesh position={[0, 6.8, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.34, 4.4, 12]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 9.1, 0]}>
        <sphereGeometry args={[0.32, 14, 14]} />
        <meshBasicMaterial color="#f43f5e" />
      </mesh>
      <Html position={[0, 5.8, -3.3]} center distanceFactor={28}>
        <div className="pointer-events-none px-3 py-1.5 rounded-lg bg-slate-950/90 border border-rose-400 text-center whitespace-nowrap shadow-xl">
          <div className="text-[9px] font-mono font-black tracking-widest text-rose-400">{zone.label}</div>
          <div className="text-[11px] font-mono font-bold text-white">CONTACT STATION</div>
        </div>
      </Html>
    </group>
  );
}

export function ZoneBuildings({ isNight }: { isNight: boolean }) {
  return (
    <>
      {WORLD_ZONES.map((zone) => {
        const triggerPos: [number, number, number] = [
          zone.position[0] + zone.triggerOffset[0],
          0.03,
          zone.position[2] + zone.triggerOffset[2],
        ];
        return (
          <group key={zone.id}>
            <group position={zone.position}>
              {zone.id === "about" && <AboutStudioBuilding zone={zone} isNight={isNight} />}
              {zone.id === "projects" && <EngineeringLabBuilding zone={zone} isNight={isNight} />}
              {zone.id === "experience" && <LeadershipHallBuilding zone={zone} isNight={isNight} />}
              {zone.id === "contact" && <CommsHubBuilding zone={zone} isNight={isNight} />}
            </group>

            <group position={triggerPos}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[3.4, 3.9, 40]} />
                <meshBasicMaterial color={zone.color} transparent opacity={0.9} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
                <circleGeometry args={[3.4, 40]} />
                <meshBasicMaterial color={zone.color} transparent opacity={0.18} />
              </mesh>
            </group>
          </group>
        );
      })}
    </>
  );
}
