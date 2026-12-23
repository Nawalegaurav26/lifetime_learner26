"use client";

import { Html } from "@react-three/drei";
import { WORLD_ZONES, type WorldZone } from "./worldData";

export interface BuildingColliderSpec {
  pos: [number, number, number];
  halfExtents: [number, number, number];
}

// Exact solid collision boxes matching every building's main structure & pillars
export const BUILDING_COLLIDERS: BuildingColliderSpec[] = [
  // 01 // ABOUT STUDIO [0, 0, -92] -> building sits at z = -98
  { pos: [0, 3.2, -98], halfExtents: [9.0, 3.2, 5.0] },
  { pos: [-7.5, 1.0, -92.5], halfExtents: [0.8, 1.0, 0.8] },
  { pos: [7.5, 1.0, -92.5], halfExtents: [0.8, 1.0, 0.8] },

  // 02 // ENGINEERING LAB [92, 0, 0] -> building sits at x = +99
  { pos: [99, 3.4, 0], halfExtents: [5.5, 3.4, 10.0] },
  { pos: [93.5, 1.0, -8.5], halfExtents: [0.8, 1.0, 0.8] },
  { pos: [93.5, 1.0, 8.5], halfExtents: [0.8, 1.0, 0.8] },

  // 03 // LEADERSHIP HALL [-92, 0, 0] -> building sits at x = -99
  { pos: [-99, 3.6, 0], halfExtents: [5.5, 3.6, 10.5] },
  { pos: [-93.5, 1.0, -8.5], halfExtents: [0.8, 1.0, 0.8] },
  { pos: [-93.5, 1.0, 8.5], halfExtents: [0.8, 1.0, 0.8] },

  // 04 // COMMS HUB [0, 0, 92] -> building sits at z = +99
  { pos: [0, 3.5, 99], halfExtents: [8.0, 3.5, 5.0] },
  { pos: [-7.0, 1.0, 93.5], halfExtents: [0.8, 1.0, 0.8] },
  { pos: [7.0, 1.0, 93.5], halfExtents: [0.8, 1.0, 0.8] },
];

function AboutStudioBuilding({ zone, isNight }: { zone: WorldZone; isNight: boolean }) {
  return (
    <group position={[0, 0, -6]}>
      {/* Ground Foundation Deck */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[18.8, 0.5, 10.8]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.75} />
      </mesh>
      {/* Main Studio Mass */}
      <mesh position={[0, 3.2, 0]} castShadow receiveShadow>
        <boxGeometry args={[17.6, 5.4, 9.6]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.55} />
      </mesh>
      {/* Architectural Glass Facade */}
      <mesh position={[0, 3.4, 4.86]}>
        <boxGeometry args={[14.5, 3.6, 0.15]} />
        <meshPhysicalMaterial
          color={isNight ? "#0284c7" : "#0ea5e9"}
          emissive={isNight ? "#0ea5e9" : "#0369a1"}
          emissiveIntensity={isNight ? 0.8 : 0.2}
          roughness={0.08}
          metalness={0.35}
          clearcoat={1}
        />
      </mesh>
      {/* Roof Overhang & Rooftop Solar/HVAC Details */}
      <mesh position={[0, 6.1, 0.6]} castShadow>
        <boxGeometry args={[19.2, 0.45, 11.4]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.5} />
      </mesh>
      {[-4.5, 0, 4.5].map((sx, idx) => (
        <mesh key={idx} position={[sx, 6.5, 0.2]} rotation={[0.25, 0, 0]} castShadow>
          <boxGeometry args={[3.4, 0.12, 2.6]} />
          <meshStandardMaterial color="#1d4ed8" metalness={0.7} roughness={0.2} />
        </mesh>
      ))}
      {/* Entrance Bollards */}
      {[-7.5, 7.5].map((bx, i) => (
        <mesh key={i} position={[bx, 1.0, 5.5]} castShadow>
          <boxGeometry args={[1.5, 1.8, 1.5]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} />
        </mesh>
      ))}
      <Html position={[0, 7.8, 4.8]} center distanceFactor={34}>
        <div className="pointer-events-none px-4 py-2 rounded-xl bg-slate-950/92 border border-sky-400 text-center whitespace-nowrap shadow-2xl">
          <div className="text-[10px] font-mono font-black tracking-widest text-sky-400">{zone.label}</div>
          <div className="text-xs font-mono font-bold text-white">GAURAV STUDIO HQ</div>
        </div>
      </Html>
    </group>
  );
}

function EngineeringLabBuilding({ zone, isNight }: { zone: WorldZone; isNight: boolean }) {
  return (
    <group position={[7, 0, 0]}>
      {/* Concrete Plinth */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[11.6, 0.5, 20.6]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.8} />
      </mesh>
      {/* Main Server Lab Block */}
      <mesh position={[0, 3.4, 0]} castShadow receiveShadow>
        <boxGeometry args={[10.6, 5.8, 19.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
      </mesh>
      {/* Glowing Server Rack Windows */}
      {[-5.5, 0, 5.5].map((zOff, i) => (
        <mesh key={i} position={[-5.35, 3.5, zOff]}>
          <boxGeometry args={[0.16, 3.4, 3.6]} />
          <meshStandardMaterial
            color="#6366f1"
            emissive="#6366f1"
            emissiveIntensity={isNight ? 1.1 : 0.45}
          />
        </mesh>
      ))}
      {/* Rooftop Cooling / Server Units & Helipad */}
      <mesh position={[0, 6.8, -4.5]} castShadow>
        <boxGeometry args={[5.5, 1.0, 5.5]} />
        <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 6.32, 4.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[3.2, 3.8, 32]} />
        <meshBasicMaterial color="#facc15" />
      </mesh>
      {[-8.5, 8.5].map((bz, i) => (
        <mesh key={i} position={[-5.5, 1.0, bz]} castShadow>
          <boxGeometry args={[1.5, 1.8, 1.5]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      ))}
      <Html position={[-5.4, 8.0, 0]} center distanceFactor={34}>
        <div className="pointer-events-none px-4 py-2 rounded-xl bg-slate-950/92 border border-indigo-400 text-center whitespace-nowrap shadow-2xl">
          <div className="text-[10px] font-mono font-black tracking-widest text-indigo-400">{zone.label}</div>
          <div className="text-xs font-mono font-bold text-white">CERTIOWN • SDETM • UBA LAB</div>
        </div>
      </Html>
    </group>
  );
}

function LeadershipHallBuilding({ zone, isNight }: { zone: WorldZone; isNight: boolean }) {
  return (
    <group position={[-7, 0, 0]}>
      {/* Grand Terraced Steps */}
      <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
        <boxGeometry args={[11.8, 0.6, 21.8]} />
        <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
      </mesh>
      {/* Main Exhibition Hall */}
      <mesh position={[0, 3.7, 0]} castShadow receiveShadow>
        <boxGeometry args={[10.4, 6.2, 20.2]} />
        <meshStandardMaterial color="#f1f5f9" roughness={0.5} />
      </mesh>
      {/* Emerald Accent Columns */}
      {[-7, -2.5, 2.5, 7].map((cz, i) => (
        <mesh key={i} position={[5.3, 3.7, cz]} castShadow>
          <cylinderGeometry args={[0.38, 0.42, 6.2, 12]} />
          <meshStandardMaterial color="#10b981" metalness={0.4} roughness={0.35} />
        </mesh>
      ))}
      {/* Golden Roof Crown */}
      <mesh position={[0, 7.1, 0]} castShadow>
        <boxGeometry args={[11.2, 0.6, 20.8]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={isNight ? 0.5 : 0.15}
          metalness={0.65}
          roughness={0.25}
        />
      </mesh>
      {[-8.5, 8.5].map((bz, i) => (
        <mesh key={i} position={[5.5, 1.0, bz]} castShadow>
          <boxGeometry args={[1.5, 1.8, 1.5]} />
          <meshStandardMaterial color="#1e293b" />
        </mesh>
      ))}
      <Html position={[5.4, 8.4, 0]} center distanceFactor={34}>
        <div className="pointer-events-none px-4 py-2 rounded-xl bg-slate-950/92 border border-emerald-400 text-center whitespace-nowrap shadow-2xl">
          <div className="text-[10px] font-mono font-black tracking-widest text-emerald-400">{zone.label}</div>
          <div className="text-xs font-mono font-bold text-white">IITB RANK #5 • GSA • ICEM</div>
        </div>
      </Html>
    </group>
  );
}

function CommsHubBuilding({ zone, isNight }: { zone: WorldZone; isNight: boolean }) {
  return (
    <group position={[0, 0, 7]}>
      {/* Base Platform */}
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[16.8, 0.5, 10.6]} />
        <meshStandardMaterial color="#cbd5e1" roughness={0.75} />
      </mesh>
      {/* Main Comms Station */}
      <mesh position={[0, 3.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[15.4, 6.0, 9.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.45} metalness={0.45} />
      </mesh>
      {/* Warm Glowing Glass Strip */}
      <mesh position={[0, 3.5, -4.78]}>
        <boxGeometry args={[12.5, 2.8, 0.14]} />
        <meshStandardMaterial
          color="#f43f5e"
          emissive="#f43f5e"
          emissiveIntensity={isNight ? 0.95 : 0.35}
        />
      </mesh>
      {/* Tall Comms Spire */}
      <mesh position={[0, 9.5, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.45, 6.0, 12]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 12.7, 0]}>
        <sphereGeometry args={[0.42, 14, 14]} />
        <meshBasicMaterial color="#f43f5e" />
      </mesh>
      {[-7.0, 7.0].map((bx, i) => (
        <mesh key={i} position={[bx, 1.0, -5.5]} castShadow>
          <boxGeometry args={[1.5, 1.8, 1.5]} />
          <meshStandardMaterial color="#0f172a" />
        </mesh>
      ))}
      <Html position={[0, 8.2, -4.8]} center distanceFactor={34}>
        <div className="pointer-events-none px-4 py-2 rounded-xl bg-slate-950/92 border border-rose-400 text-center whitespace-nowrap shadow-2xl">
          <div className="text-[10px] font-mono font-black tracking-widest text-rose-400">{zone.label}</div>
          <div className="text-xs font-mono font-bold text-white">CONTACT &amp; UPLINK STATION</div>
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
            {/* Building Campus */}
            <group position={zone.position}>
              {zone.id === "about" && <AboutStudioBuilding zone={zone} isNight={isNight} />}
              {zone.id === "projects" && <EngineeringLabBuilding zone={zone} isNight={isNight} />}
              {zone.id === "experience" && <LeadershipHallBuilding zone={zone} isNight={isNight} />}
              {zone.id === "contact" && <CommsHubBuilding zone={zone} isNight={isNight} />}
            </group>

            {/* Driveway Trigger Pad right in front of the building */}
            <group position={triggerPos}>
              <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[5.2, 5.9, 48]} />
                <meshBasicMaterial color={zone.color} transparent opacity={0.9} />
              </mesh>
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
                <circleGeometry args={[5.2, 48]} />
                <meshBasicMaterial color={zone.color} transparent opacity={0.18} />
              </mesh>
            </group>
          </group>
        );
      })}
    </>
  );
}
