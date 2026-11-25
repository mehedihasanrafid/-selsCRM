import { Pipeline } from '../../types';

export const SEED_PIPELINES: Pipeline[] = [
  {
    id: 'pipe-1',
    name: 'Software Projects',
    isDefault: true,
    stages: [
      { id: 'stage-new', name: 'New', color: '#6558DC', order: 1, probability: 20 },
      { id: 'stage-contacted', name: 'Contacted', color: '#3B82F6', order: 2, probability: 40 },
      { id: 'stage-proposal', name: 'Proposal Sent', color: '#0EA5E9', order: 3, probability: 65 },
      { id: 'stage-negotiation', name: 'Negotiation', color: '#14B8A6', order: 4, probability: 85 },
      { id: 'stage-won', name: 'Won', color: '#28A76A', order: 5, probability: 100, isWon: true },
      { id: 'stage-lost', name: 'Lost', color: '#DB5867', order: 6, probability: 0, isLost: true },
    ],
  },
  {
    id: 'pipe-2',
    name: 'Cloud & Infrastructure',
    isDefault: false,
    stages: [
      { id: 'stg-c1', name: 'Inquiry', color: '#6558DC', order: 1, probability: 15 },
      { id: 'stg-c2', name: 'Scoping Call', color: '#3B82F6', order: 2, probability: 35 },
      { id: 'stg-c3', name: 'Architecture Review', color: '#0EA5E9', order: 3, probability: 60 },
      { id: 'stg-c4', name: 'Quote Delivered', color: '#E3A02B', order: 4, probability: 80 },
      { id: 'stg-c5', name: 'Closed Won', color: '#28A76A', order: 5, probability: 100, isWon: true },
      { id: 'stg-c6', name: 'Closed Lost', color: '#DB5867', order: 6, probability: 0, isLost: true },
    ],
  },
  {
    id: 'pipe-3',
    name: 'Annual AMC & Support',
    isDefault: false,
    stages: [
      { id: 'stg-a1', name: 'Renewal Due', color: '#6558DC', order: 1, probability: 50 },
      { id: 'stg-a2', name: 'SLA Audit', color: '#3B82F6', order: 2, probability: 70 },
      { id: 'stg-a3', name: 'Contract Sent', color: '#14B8A6', order: 3, probability: 90 },
      { id: 'stg-a4', name: 'Renewed (Won)', color: '#28A76A', order: 4, probability: 100, isWon: true },
      { id: 'stg-a5', name: 'Churned (Lost)', color: '#DB5867', order: 5, probability: 0, isLost: true },
    ],
  },
];
