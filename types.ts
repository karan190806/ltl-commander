export enum SimulationStatus {
  IDLE = 'IDLE',
  TRANSLATING = 'TRANSLATING',
  PLANNING = 'PLANNING',
  EXECUTING = 'EXECUTING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export enum Dataset {
  DRONE_NAV = 'Drone Navigation',
  CLEANUP = 'Cleanup World',
  PICK_PLACE = 'Pick-and-Place'
}

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface RoomData {
  id: string;
  name: string;
  color: string;
  position: Vector3; // Center of the room
  size: Vector3; // Dimensions
  floor: number;
}

export interface LTLResult {
  raw: string;
  canonical: string;
  confidence: number;
  tokens: { type: 'operator' | 'atom' | 'misc'; value: string; desc?: string }[];
}

export interface ExecutionPlan {
  waypoints: Vector3[];
  estimatedDuration: number;
  collisions?: number[]; // Indices of waypoints where collision occurs
}

export interface ExampleCommand {
  text: string;
  description: string;
  complexity: 'Basic' | 'Intermediate' | 'Complex';
}
