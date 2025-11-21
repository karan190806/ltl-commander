import { GoogleGenAI, Type } from "@google/genai";
import { ROOMS, LANDMARKS, FLOORS, LTL_OPERATORS } from '../constants';
import { ExecutionPlan, LTLResult } from '../types';

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Helper to tokenize LTL string for the visualizer
 */
const tokenizeLTL = (ltl: string) => {
  const tokens: { type: 'operator' | 'atom' | 'misc'; value: string; desc?: string }[] = [];
  
  // Normalize spaces around operators for splitting
  const normalized = ltl
    .replace(/([&|!->()])/g, " $1 ")
    .replace(/\s+/g, " ")
    .trim();

  const parts = normalized.split(" ");
  
  parts.forEach(p => {
    if (LTL_OPERATORS[p]) {
      tokens.push({ type: 'operator', value: p, desc: LTL_OPERATORS[p] });
    } else if (['F', 'G', 'X', 'U', 'R', 'W', '(', ')'].includes(p)) {
       // Fallback for standard LTL operators not in the specific map
       tokens.push({ type: 'operator', value: p, desc: 'Temporal Logic Operator' });
    } else {
       // Check if it matches a room/landmark ID or generic term
       const isEntity = ROOMS.some(r => r.id === p) 
                     || LANDMARKS.some(l => l.id === p) 
                     || p.toLowerCase().includes('floor')
                     || p.startsWith('Pos_');
       tokens.push({ type: isEntity ? 'atom' : 'misc', value: p });
    }
  });
  return tokens;
};

/**
 * Generates a complete mission (LTL + Waypoints) using Gemini
 */
export const generateMission = async (text: string): Promise<{ ltl: LTLResult, plan: ExecutionPlan }> => {
    // 1. Prepare Context
    const mapContext = {
        rooms: ROOMS.map(r => ({ id: r.id, name: r.name, position: r.position, floor: r.floor })),
        landmarks: LANDMARKS.map(l => ({ id: l.id, name: l.name, position: l.position })),
        floors: FLOORS.map(f => ({ id: f.id, name: f.name, height: f.height }))
    };

    const systemPrompt = `
    You are an autonomous drone mission planner. 
    
    ENVIRONMENT DATA:
    ${JSON.stringify(mapContext, null, 2)}
    
    TASK:
    Convert the user's natural language command into two things:
    1. A Linear Temporal Logic (LTL) formula describing the logical constraints.
    2. A physical flight path (array of 3D waypoints) for the drone to execute.

    GUIDELINES:
    - World Bounds: The environment is 16x16 units (x: -8 to 8, z: -8 to 8).
    - Start Position: {x:0, y:0.5, z:0}.
    - Floor Heights: Floor 1 is at y=0, Floor 2 is at y=4, Floor 3 is at y=8. 
    - Travel Altitude: When moving, hover about 2 units above the floor level (e.g., y=2 for Floor 1, y=6 for Floor 2, y=10 for Floor 3).
    - Vertical Transitions: ALWAYS use the central elevator shaft at {x:0, z:0} when changing floors to avoid collisions.
    - "Survey" / "Explore" Commands: If asked to survey a floor (e.g. "Survey Floor 2"), generate a path that visits roughly the 4 corners of that floor (e.g. x:±6, z:±6) or a zigzag pattern to cover the area. Do not just fly to the center.
    - "Survey" specific room: Enter the room, move around inside, and exit.
    - Avoidance: If told to "avoid" an area/room, strictly ensure NO waypoints fall within its x/z bounds.
    
    LTL LOGIC:
    - Use standard operators: F (Eventually), G (Globally), U (Until), X (Next), & (And), | (Or), ! (Not), -> (Implies).
    - Atoms: Use room_ids (e.g. 'red_room'), landmark_ids, or 'floor_N' (e.g., 'floor_2').
    - "Swing by", "go to", "visit" -> Eventually (F).
    - "Stay away", "avoid" -> Globally Not (G !).
    `;

    // 2. Call Gemini
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: text,
        config: {
            systemInstruction: systemPrompt,
            temperature: 0.2, // Low temperature for deterministic planning
            responseMimeType: 'application/json',
            responseSchema: {
                type: Type.OBJECT,
                properties: {
                    ltl_formula: { 
                        type: Type.STRING, 
                        description: "The LTL formula (e.g., 'F(red_room) & G(!blue_room)')" 
                    },
                    natural_language: { 
                        type: Type.STRING, 
                        description: "A canonical English summary of the logic." 
                    },
                    waypoints: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                x: { type: Type.NUMBER },
                                y: { type: Type.NUMBER },
                                z: { type: Type.NUMBER }
                            },
                            required: ['x', 'y', 'z']
                        },
                        description: "The sequence of coordinates for the drone to fly."
                    }
                },
                required: ['ltl_formula', 'natural_language', 'waypoints']
            }
        }
    });

    // 3. Parse & Return
    const result = JSON.parse(response.text);
    
    return {
        ltl: {
            raw: result.ltl_formula,
            canonical: result.natural_language,
            confidence: 0.95, // Gemini 2.5 is generally highly confident on this task
            tokens: tokenizeLTL(result.ltl_formula)
        },
        plan: {
            waypoints: result.waypoints,
            estimatedDuration: result.waypoints.length * 0.8 // Rough estimate
        }
    };
};