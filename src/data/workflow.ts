import { CreativeProcessStep, WorkflowStage } from '../types';

export const CREATIVE_PROCESS_STEPS: CreativeProcessStep[] = [
  {
    number: '01',
    title: 'Discover',
    subtitle: 'Goals, Audience & Direction',
    description: 'We understand your goals, audience, requirements and creative direction.',
    details: [
      'Reviewing brand positioning, target audience, and platform objectives',
      'Curating visual references, pacing benchmarks, and creative moodboards',
      'Aligning on deliverables, format specs, and campaign timeline',
    ],
  },
  {
    number: '02',
    title: 'Plan',
    subtitle: 'Concept & Production Strategy',
    description: 'We develop the concept, editing approach and production strategy.',
    details: [
      'Structuring narrative hooks, storytelling beats, and visual scripts',
      'Defining editing rhythm, motion graphics language, and sound direction',
      'Preparing AI filmmaking storyboards and asset pipelines where needed',
    ],
  },
  {
    number: '03',
    title: 'Create',
    subtitle: 'Editing & AI Production',
    description: 'Our creative production process brings your vision to life.',
    details: [
      'Precision short-form or long-form editing, colour grading, and motion design',
      'AI commercial generation, visual direction, and product film synthesis',
      'Custom sound design, subtitles, and retention-focused visual finishing',
    ],
  },
  {
    number: '04',
    title: 'Deliver',
    subtitle: 'Refine, Review & Publish',
    description: 'We refine, review and deliver the final content ready for publishing.',
    details: [
      'Collaborative review rounds and frame-accurate refinements',
      'Platform-ready exports across 9:16 vertical and 16:9 widescreen formats',
      'Clean final masters ready to publish and scale across channels',
    ],
  },
];

export const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    id: 'discover',
    title: 'Discover',
    subtitle: 'Goals & Direction',
    description: 'We understand your goals, audience, requirements and creative direction.',
    deliverables: ['Creative Brief', 'Audience Alignment', 'Reference Moodboard'],
    contribution: 'Locks in creative direction and campaign clarity from day one.',
  },
  {
    id: 'plan',
    title: 'Plan',
    subtitle: 'Concept & Strategy',
    description: 'We develop the concept, editing approach and production strategy.',
    deliverables: ['Story Structure', 'Editing Treatment', 'Production Roadmap'],
    contribution: 'Ensures every frame serves engagement and brand positioning.',
  },
  {
    id: 'create',
    title: 'Create',
    subtitle: 'Production & Post',
    description: 'Our creative production process brings your vision to life.',
    deliverables: ['Edited Cuts / AI Scenes', 'Sound Design & Mix', 'Colour Grading'],
    contribution: 'Combines storytelling rhythm, visual polish, and AI innovation.',
  },
  {
    id: 'deliver',
    title: 'Deliver',
    subtitle: 'Review & Final Cut',
    description: 'We refine, review and deliver the final content ready for publishing.',
    deliverables: ['Final 4K Masters', '9:16 & 16:9 Exports', 'Publish-Ready Assets'],
    contribution: 'Delivers polished content ready to perform on every platform.',
  },
];
