import React, { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Grid, Text, Trail, Float, Environment, SoftShadows, useCursor } from '@react-three/drei';
import * as THREE from 'three';
import { ROOMS, LANDMARKS, FLOORS } from '../constants';
import { SimulationStatus, Vector3 } from '../types';

// --- Sub-Components ---

const Drone = ({ 
  targetPosition, 
  status,
  speed = 1
}: { 
  targetPosition: Vector3; 
  status: SimulationStatus;
  speed?: number;
}) => {
  const meshRef = useRef<THREE.Group>(null);
  // Default safe position to prevent crash if undefined passed
  const safeTarget = targetPosition || { x: 0, y: 0.5, z: 0 };

  useFrame((state, delta) => {
    if (!meshRef.current) return;
    
    const currentPos = meshRef.current.position;
    const targetVec = new THREE.Vector3(safeTarget.x, safeTarget.y, safeTarget.z);
    
    // Execute
    if (status === SimulationStatus.EXECUTING) {
      // 1. Move
      const step = delta * 3 * speed;
      currentPos.lerp(targetVec, step);

      // 2. Tilt based on velocity
      const velocity = new THREE.Vector3().subVectors(targetVec, currentPos);
      const tiltX = velocity.z * -0.5; // Tilt forward/back
      const tiltZ = velocity.x * 0.5;  // Tilt left/right
      
      // Smooth rotation
      meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, tiltX, 0.1);
      meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, tiltZ, 0.1);
      
      // Face direction
      if (velocity.length() > 0.1) {
          const targetRotY = Math.atan2(velocity.x, velocity.z);
          meshRef.current.rotation.y = THREE.MathUtils.lerp(meshRef.current.rotation.y, targetRotY, 0.1);
      }

    } else {
      // Idle Hover
      meshRef.current.position.y += Math.sin(state.clock.elapsedTime * 3) * 0.001;
      // Level out
      meshRef.current.rotation.x = THREE.MathUtils.lerp(meshRef.current.rotation.x, 0, 0.1);
      meshRef.current.rotation.z = THREE.MathUtils.lerp(meshRef.current.rotation.z, 0, 0.1);
    }
  });

  // Propeller animation
  const Propeller = ({ position, direction = 1 }: { position: [number, number, number], direction?: number }) => {
    const ref = useRef<THREE.Mesh>(null);
    useFrame((_, delta) => {
        if(ref.current) ref.current.rotation.y += delta * 20 * direction * (status === SimulationStatus.EXECUTING ? 2 : 1);
    });
    return (
        <mesh ref={ref} position={position}>
            <boxGeometry args={[0.6, 0.02, 0.05]} />
            <meshStandardMaterial color="#27272a" />
        </mesh>
    );
  };

  return (
    <group ref={meshRef} position={[0, 0.5, 0]}>
        <Trail width={0.2} length={8} color="#ffffff" attenuation={(t) => t * t}>
            <group>
                {/* Main Body */}
                <mesh>
                    <boxGeometry args={[0.3, 0.1, 0.3]} />
                    <meshStandardMaterial color="#e4e4e7" />
                </mesh>
                {/* Arms */}
                <mesh rotation={[0, Math.PI/4, 0]}>
                    <boxGeometry args={[0.8, 0.05, 0.05]} />
                    <meshStandardMaterial color="#a1a1aa" />
                </mesh>
                <mesh rotation={[0, -Math.PI/4, 0]}>
                    <boxGeometry args={[0.8, 0.05, 0.05]} />
                    <meshStandardMaterial color="#a1a1aa" />
                </mesh>
                
                {/* Props */}
                <Propeller position={[0.3, 0.05, 0.3]} direction={1} />
                <Propeller position={[-0.3, 0.05, -0.3]} direction={1} />
                <Propeller position={[0.3, 0.05, -0.3]} direction={-1} />
                <Propeller position={[-0.3, 0.05, 0.3]} direction={-1} />

                {/* Status Light */}
                <pointLight position={[0, 0.1, 0]} distance={1} intensity={2} color={status === SimulationStatus.FAILED ? "#ef4444" : "#ffffff"} />
                <mesh position={[0, 0.05, 0]}>
                    <sphereGeometry args={[0.08]} />
                    <meshBasicMaterial color={status === SimulationStatus.FAILED ? "#ef4444" : "#ffffff"} toneMapped={false} />
                </mesh>
            </group>
        </Trail>
    </group>
  );
};

const Room: React.FC<{ data: typeof ROOMS[0] }> = ({ data }) => {
  const [hovered, setHover] = useState(false);
  useCursor(hovered);

  return (
    <group position={[data.position.x, data.position.y + data.size.y/2 - 0.1, data.position.z]}>
      {/* Floor Plate */}
      <mesh 
        position={[0, -data.size.y/2 + 0.1, 0]} 
        rotation={[-Math.PI/2, 0, 0]}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      >
        <planeGeometry args={[data.size.x, data.size.z]} />
        <meshStandardMaterial 
            color={data.color} 
            opacity={0.4} 
            transparent 
            side={THREE.DoubleSide} 
            emissive={data.color}
            emissiveIntensity={hovered ? 0.5 : 0.1}
        />
      </mesh>
      
      {/* Wireframe Cage */}
      <lineSegments>
        <edgesGeometry args={[new THREE.BoxGeometry(data.size.x, data.size.y, data.size.z)]} />
        <lineBasicMaterial color={data.color} transparent opacity={0.5} />
      </lineSegments>

      {/* Label */}
      <Text 
        position={[0, data.size.y/2 + 0.2, 0]} 
        fontSize={0.4} 
        color="white"
        anchorX="center" 
        anchorY="middle"
        outlineWidth={0.04}
        outlineColor={data.color}
        rotation={[0, Math.PI/4, 0]}
      >
        {data.name}
      </Text>
    </group>
  );
};

const Landmark: React.FC<{ data: typeof LANDMARKS[0] }> = ({ data }) => {
  return (
    <Float speed={2} rotationIntensity={1} floatIntensity={1}>
      <group position={[data.position.x, data.position.y, data.position.z]}>
        {data.type === 'sphere' ? (
          <mesh castShadow>
            <sphereGeometry args={[0.5, 32, 32]} />
            <meshStandardMaterial color={data.color} roughness={0.2} metalness={0.8} emissive={data.color} emissiveIntensity={0.2} />
          </mesh>
        ) : (
          <mesh castShadow>
            <boxGeometry args={[0.8, 0.8, 0.8]} />
            <meshStandardMaterial color={data.color} roughness={0.2} metalness={0.8} emissive={data.color} emissiveIntensity={0.2} />
          </mesh>
        )}
        <Text 
          position={[0, 1.2, 0]} 
          fontSize={0.3} 
          color="white"
          outlineWidth={0.05}
          outlineColor="#000"
          rotation={[0, Math.PI/4, 0]} // Face camera roughly
        >
          {data.name}
        </Text>
      </group>
    </Float>
  );
};

// --- Main Component ---

interface World3DProps {
  status: SimulationStatus;
  waypoints: Vector3[];
  speed: number;
}

const World3D: React.FC<World3DProps> = ({ status, waypoints, speed }) => {
  const [targetIdx, setTargetIdx] = useState(0);
  const [dronePos, setDronePos] = useState<Vector3>({ x: 0, y: 0.5, z: 0 });

  // Reset when waypoints change to avoid index out of bounds
  useEffect(() => {
    setTargetIdx(0);
    if (waypoints && waypoints.length > 0) {
      setDronePos(waypoints[0]);
    } else {
      setDronePos({ x: 0, y: 0.5, z: 0 });
    }
  }, [waypoints]);

  // Logic to advance drone through waypoints
  useEffect(() => {
    if (status !== SimulationStatus.EXECUTING || !waypoints || waypoints.length === 0) {
        return;
    }

    // Adjust interval based on speed multiplier
    const baseInterval = 600; // ms per waypoint
    const intervalTime = baseInterval / speed;

    const interval = setInterval(() => {
      setTargetIdx((prev) => {
        // Don't advance past the end
        if (prev < waypoints.length - 1) {
            // Update internal position for debug or separate logic
            setDronePos(waypoints[prev + 1]);
            return prev + 1;
        }
        return prev; // Stay at end
      });
    }, intervalTime); 

    return () => clearInterval(interval);
  }, [status, waypoints, speed]);

  // Safety calculation for current target to prevent crash
  // We ensure index never exceeds array bounds, even if waypoints shrink
  const safeIndex = Math.min(targetIdx, Math.max(0, (waypoints?.length || 0) - 1));
  const currentTarget = (waypoints && waypoints.length > 0) ? waypoints[safeIndex] : { x: 0, y: 0.5, z: 0 };

  return (
    <div className="w-full h-full bg-black overflow-hidden shadow-inner relative">
      <Canvas shadows camera={{ position: [12, 12, 12], fov: 35 }}>
        <fog attach="fog" args={['#000000', 50, 400]} />
        
        {/* Lighting */}
        <ambientLight intensity={0.4} />
        <spotLight 
            position={[10, 20, 10]} 
            angle={0.3} 
            penumbra={0.5} 
            intensity={2} 
            castShadow 
            shadow-bias={-0.0001}
        />
        <pointLight position={[-10, 10, -10]} intensity={0.5} color="#ffffff" />

        {/* Environment */}
        <Grid 
            infiniteGrid 
            fadeDistance={200} 
            fadeStrength={5} 
            sectionColor="#333333" 
            cellColor="#111111" 
            position={[0, -0.01, 0]}
        />
        
        {/* Transparent Glass Floors */}
        {FLOORS.map(f => (
            <group key={f.id} position={[0, f.height, 0]}>
                <mesh rotation={[-Math.PI/2, 0, 0]} receiveShadow>
                    <planeGeometry args={[16, 16]} />
                    <meshPhysicalMaterial 
                        color={f.color} 
                        opacity={0.1} 
                        transparent 
                        transmission={0.2} 
                        roughness={0.1} 
                        metalness={0}
                        side={THREE.DoubleSide}
                    />
                </mesh>
                <gridHelper args={[16, 16, f.color, f.color]} rotation={[0, 0, 0]} position={[0, 0.01, 0]} />
                <Text 
                    position={[-7.5, 0.2, 7.5]} 
                    rotation={[-Math.PI/2, 0, 0]} 
                    fontSize={0.4} 
                    color={f.color}
                    fillOpacity={0.6}
                >
                    {f.name}
                </Text>
            </group>
        ))}

        {/* Objects */}
        {ROOMS.map(room => <Room key={room.id} data={room} />)}
        {LANDMARKS.map(lm => <Landmark key={lm.id} data={lm} />)}

        {/* Drone */}
        <Drone targetPosition={currentTarget} status={status} speed={speed} />

        <OrbitControls 
            maxPolarAngle={Math.PI / 2 - 0.1} 
            minDistance={1}
            maxDistance={200}
            enableDamping
        />
      </Canvas>
    </div>
  );
};

export default World3D;