import { TargetDifficultyTier } from '../types/academic';

const TARGET_PHRASES: Record<TargetDifficultyTier, string[]> = {
  achieved: [
    'Target mathematically secured! Still pass your courses though—backlogs are not a vibe.',
    'You could practically cruise from here on autopilot and still clear your target CGPA.',
    'Target locked! Your future self just sent a thank-you note.',
  ],
  comfortable: [
    'Smooth sailing ahead. Keep showing up to labs and do not let Verilog eat your soul.',
    'Cruising altitude reached. Your biggest risk now is oversleeping an 8 AM quiz.',
    'Steady ECE equilibrium—you even have room for a guilt-free weekend or two.',
  ],
  moderate: [
    'Totally doable—just keep Quizzes and Midsems out of the danger zone and hug your 3-credit courses.',
    'Solid push required: fewer "I will start studying tomorrow" promises, more past-paper runs.',
    'Very achievable! Protect those 3-credit core courses like they are gold bullion.',
  ],
  ambitious: [
    'Full Demon Mode unlocked: sleep is now an optional 0-credit audit course.',
    'Time to make the library your permanent mailing address and coffee your main electrolyte.',
    'High-altitude climb! Every single +1 grade on a 3-credit subject matters now.',
  ],
  impossible: [
    'Time-travel module not included in the ECE syllabus. Adjust target or invent an 11-point scale.',
    'Even straight A+s from here will not reach that target—unless you rewrite the university ordinance.',
    'The laws of weighted averages politely decline this request. Try tweaking your target or current grades.',
  ],
  'final-semester': [
    'Final boss semester! Your Major Project and current grades decide the final scoreboard.',
    'Last stretch—no future semesters left to average out, so finish strong!',
    'Endgame unlocked: every point this semester goes straight onto the degree transcript.',
  ],
};

const SGPA_PHRASES: Array<{ min: number; phrases: string[] }> = [
  {
    min: 9.4,
    phrases: [
      'Dean-level numbers detected. Are you secretly an LLM trained on the ECE textbook?',
      'Gold-medal trajectory! Do not forget to touch grass occasionally.',
    ],
  },
  {
    min: 8.5,
    phrases: [
      'Strong Honors territory (remember: >= 8.0 CGPI & zero backlogs!).',
      'Clean execution—this semester is carrying your cumulative average nicely.',
    ],
  },
  {
    min: 7.5,
    phrases: [
      'Respectable ECE balance. One or two grade bumps in 3-credit courses could push you past 8.5.',
      'Solid footing! Check the Simulator tab to see which subject gives the biggest lift.',
    ],
  },
  {
    min: 0,
    phrases: [
      'Turbulence ahead—open the Simulator tab and hunt down the highest-impact credit swings.',
      'Survival mode engaged. Prioritize high-credit core subjects first.',
    ],
  },
];

export function getTargetFunnyPhrase(tier: TargetDifficultyTier, index = 0): string {
  const list = TARGET_PHRASES[tier];
  return list[Math.abs(index) % list.length];
}

export function getSgpaFunnyPhrase(medianSgpa: number, index = 0): string {
  const bucket = SGPA_PHRASES.find((b) => medianSgpa >= b.min) ?? SGPA_PHRASES[SGPA_PHRASES.length - 1];
  return bucket.phrases[Math.abs(index) % bucket.phrases.length];
}
