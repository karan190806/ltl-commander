import { ExampleCommand, RoomData, Dataset } from './types';

export const FLOORS = [
  { id: 1, height: 0, color: '#52525b', name: 'Floor 1 (Start)' },
  { id: 2, height: 4, color: '#71717a', name: 'Floor 2' },
  { id: 3, height: 8, color: '#a1a1aa', name: 'Floor 3' },
];

export const ROOMS: RoomData[] = [
  // Floor 1
  { id: 'red_room', name: 'Red Room', color: '#ef4444', position: { x: -4, y: 0.1, z: -4 }, size: { x: 3.5, y: 2.5, z: 3.5 }, floor: 1 },
  { id: 'blue_room', name: 'Blue Room', color: '#3b82f6', position: { x: 4, y: 0.1, z: 4 }, size: { x: 3.5, y: 2.5, z: 3.5 }, floor: 1 },
  { id: 'green_room', name: 'Green Room', color: '#22c55e', position: { x: -4, y: 0.1, z: 4 }, size: { x: 3.5, y: 2.5, z: 3.5 }, floor: 1 },
  // Floor 2
  { id: 'yellow_room', name: 'Yellow Room', color: '#eab308', position: { x: 4, y: 4.1, z: -4 }, size: { x: 3.5, y: 2.5, z: 3.5 }, floor: 2 },
  { id: 'purple_room', name: 'Purple Room', color: '#a855f7', position: { x: 0, y: 4.1, z: 0 }, size: { x: 3, y: 2.5, z: 3 }, floor: 2 },
];

export const LANDMARKS = [
  { id: 'landmark_1', name: 'Landmark 1', color: '#f97316', position: { x: 5, y: 5.5, z: 0 }, type: 'sphere' }, // Orange Sphere
  { id: 'landmark_2', name: 'Landmark 2', color: '#10b981', position: { x: -5, y: 9.5, z: 0 }, type: 'box' },   // Green Cube (Floor 3 equivalent)
];

export const LTL_OPERATORS: Record<string, string> = {
  'F': 'Eventually (Future)',
  'G': 'Globally (Always)',
  'U': 'Until',
  'X': 'Next State',
  '&': 'AND (Logical Conjunction)',
  '|': 'OR (Logical Disjunction)',
  '!': 'NOT (Negation)',
  '->': 'IMPLIES'
};

export const DATASETS = [
  { id: Dataset.DRONE_NAV, label: 'Drone Navigation', icon: 'Plane' }
];

export const SUGGESTIONS = [
  ...ROOMS.map(r => ({ text: r.id, type: 'room' })),
  ...LANDMARKS.map(l => ({ text: l.id, type: 'landmark' })),
  { text: 'first_floor', type: 'floor' },
  { text: 'second_floor', type: 'floor' },
  { text: 'third_floor', type: 'floor' },
];

export const EXAMPLES: ExampleCommand[] = [
  {
    text: "Go to the blue room",
    description: "Basic navigation",
    complexity: "Basic"
  },
  {
    text: "Go to red room, then visit landmark 1",
    description: "Sequential ordering",
    complexity: "Intermediate"
  },
  {
    text: "Visit landmark 1 and landmark 2, but avoid the red room",
    description: "Avoidance constraint",
    complexity: "Complex"
  },
  {
    text: "Patrol between yellow room and blue room infinitely",
    description: "LTL Recurrence",
    complexity: "Complex"
  }
];