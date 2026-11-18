import React, { createContext, useContext, useState, useMemo } from 'react';
import {
  User, Team, Lead, Contact, Company, Deal, Pipeline, Task, Activity,
  CustomField, AuditLogItem, TrashItem, ImportJob, Notification, UserRole,
  Meeting, Attachment, AutomationRule, DuplicateMatch, DealStage
} from '../types';
import { formatBDT } from '../utils/formatters';

export const INITIAL_USERS: User[] = [
  {
    id: 'u-1',
    name: 'Farhad Islam',
    email: 'farhad@salesdesk.com',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80',
    role: 'manager',
    teamId: 'team-alpha',
    teamName: 'Team Alpha',
    status: 'active',
    targetThisMonth: 2500000,
    phone: '01711-001122',
    designation: 'Sales Manager',
  },
  {
    id: 'u-2',
    name: 'Mitu Ahmed',
    email: 'mitu@salesdesk.com',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=120&auto=format&fit=crop&q=80',
    role: 'executive',
    teamId: 'team-alpha',
    teamName: 'Team Alpha',
    status: 'active',
    targetThisMonth: 1200000,
    phone: '01711-223344',
    designation: 'Senior Sales Executive',
  },
  {
    id: 'u-3',
    name: 'Rafiq Ahmed',
    email: 'rafiq@salesdesk.com',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80',
    role: 'executive',
    teamId: 'team-alpha',
    teamName: 'Team Alpha',
    status: 'active',
    targetThisMonth: 1300000,
    phone: '01711-334455',
    designation: 'Sales Executive',
  },
  {
    id: 'u-4',
    name: 'Sabbir Hossain',
    email: 'sabbir@salesdesk.com',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80',
    role: 'executive',
    teamId: 'team-alpha',
    teamName: 'Team Alpha',
    status: 'active',
    targetThisMonth: 1000000,
    phone: '01711-445566',
    designation: 'Sales Executive',
  },
  {
    id: 'u-admin',
    name: 'Zahir Ahmed',
    email: 'admin@salesdesk.com',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=120&auto=format&fit=crop&q=80',
    role: 'admin',
    teamId: 'team-alpha',
    teamName: 'Executive Office',
    status: 'active',
    targetThisMonth: 6000000,
    phone: '01711-999999',
    designation: 'System Administrator',
  },
  {
    id: 'u-5',
    name: 'Karim Ullah',
    email: 'karim@salesdesk.com',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=120&auto=format&fit=crop&q=80',
    role: 'manager',
    teamId: 'team-bravo',
    teamName: 'Team Bravo',
    status: 'active',
    targetThisMonth: 2000000,
    phone: '01712-112233',
    designation: 'Sales Manager (Bravo)',
  },
  {
    id: 'u-6',
    name: 'Nasrin Akter',
    email: 'nasrin@salesdesk.com',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=120&auto=format&fit=crop&q=80',
    role: 'manager',
    teamId: 'team-charlie',
    teamName: 'Team Charlie',
    status: 'active',
    targetThisMonth: 1500000,
    phone: '01713-112233',
    designation: 'Sales Manager (Charlie)',
  },
];

export const INITIAL_TEAMS: Team[] = [
  {
    id: 'team-alpha',
    name: 'Team Alpha',
    managerId: 'u-1',
    managerName: 'Farhad Islam',
    memberIds: ['u-1', 'u-2', 'u-3', 'u-4'],
    totalTarget: 2500000,
  },
  {
    id: 'team-bravo',
    name: 'Team Bravo',
    managerId: 'u-5',
    managerName: 'Karim Ullah',
    memberIds: ['u-5'],
    totalTarget: 2000000,
  },
  {
    id: 'team-charlie',
    name: 'Team Charlie',
    managerId: 'u-6',
    managerName: 'Nasrin Akter',
    memberIds: ['u-6'],
    totalTarget: 1500000,
  },
];

export const INITIAL_PIPELINES: Pipeline[] = [
  {
    id: 'pipe-1',
    name: 'Software Projects',
    isDefault: true,
    stages: [
      { id: 'stage-new', name: 'New', color: '#6558DC', order: 1 },
      { id: 'stage-contacted', name: 'Contacted', color: '#3B82F6', order: 2 },
      { id: 'stage-proposal', name: 'Proposal Sent', color: '#0EA5E9', order: 3 },
      { id: 'stage-negotiation', name: 'Negotiation', color: '#14B8A6', order: 4 },
      { id: 'stage-won', name: 'Won', color: '#28A76A', order: 5, isWon: true },
      { id: 'stage-lost', name: 'Lost', color: '#DB5867', order: 6, isLost: true },
    ],
  },
  {
    id: 'pipe-2',
    name: 'Cloud & Infrastructure',
    isDefault: false,
    stages: [
      { id: 'stg-c1', name: 'Inquiry', color: '#6558DC', order: 1 },
      { id: 'stg-c2', name: 'Scoping Call', color: '#3B82F6', order: 2 },
      { id: 'stg-c3', name: 'Architecture Review', color: '#0EA5E9', order: 3 },
      { id: 'stg-c4', name: 'Quote Delivered', color: '#E3A02B', order: 4 },
      { id: 'stg-c5', name: 'Closed Won', color: '#28A76A', order: 5, isWon: true },
      { id: 'stg-c6', name: 'Closed Lost', color: '#DB5867', order: 6, isLost: true },
    ],
  },
];

export const INITIAL_LEADS: Lead[] = [
  {
    id: 'lead-1',
    name: 'Tanvir Hasan',
    company: 'Apex Industries Ltd.',
    phone: '01712-345678',
    email: 'tanvir@apex.com',
    source: 'Website',
    status: 'Qualified',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-11-17T10:24:00',
    tags: ['VIP', 'ERP'],
    notes: 'Client is looking for an ERP solution for their manufacturing unit in Gazipur.',
    customFields: { industry_vertical: 'Manufacturing' },
    version: 1,
  },
  {
    id: 'lead-2',
    name: 'Nusrat Jahan',
    company: 'Skyline Group',
    phone: '01678-901234',
    email: 'nusrat@skyline.com',
    source: 'Facebook Ads',
    status: 'Contacted',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-17T10:02:00',
    tags: ['CRM', 'Hot'],
    notes: 'Inquired about multi-branch CRM deployment for 45 sales reps.',
    customFields: { industry_vertical: 'Software/IT' },
    version: 1,
  },
  {
    id: 'lead-3',
    name: 'Arif Chowdhury',
    company: 'GreenTech Solutions',
    phone: '01819-223344',
    email: 'arif@greentech.bd',
    source: 'Referral',
    status: 'New',
    ownerId: 'u-4',
    ownerName: 'Sabbir Hossain',
    created: '2026-11-16T09:48:00',
    tags: ['Cloud'],
    notes: 'Referred by Engr. Tariq. Needs hybrid server setup.',
    version: 1,
  },
  {
    id: 'lead-4',
    name: 'Sadia Rahman',
    company: 'Datacore Systems',
    phone: '01755-667788',
    email: 'sadia@datacore.com',
    source: 'Trade Fair',
    status: 'Qualified',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-16T16:15:00',
    tags: ['Annual Support'],
    notes: 'Met at BASIS SoftExpo 2026 booth.',
    version: 1,
  },
  {
    id: 'lead-5',
    name: 'Imran Hossain',
    company: 'Bridge IT Ltd.',
    phone: '01911-998877',
    email: 'imran@bridgeit.com',
    source: 'Cold Call',
    status: 'Unqualified',
    unqualifiedReason: 'No Budget',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-11-15T15:40:00',
    notes: 'Currently does not have budget approved for this fiscal quarter.',
    version: 1,
  },
  {
    id: 'lead-6',
    name: 'Mahmudur Rahman',
    company: 'City Bank PLC',
    phone: '01722-112233',
    email: 'mahmud@citybank.com.bd',
    source: 'Referral',
    status: 'Qualified',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-14T08:30:00',
    tags: ['Banking', 'High Value'],
    notes: 'Core portal security upgrade.',
    customFields: { industry_vertical: 'Banking' },
    version: 1,
  },
  {
    id: 'lead-7',
    name: 'Farhana Yeasmin',
    company: 'NovoTech Ltd.',
    phone: '01833-445566',
    email: 'farhana@novotech.com',
    source: 'Website',
    status: 'Contacted',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-11-13T13:10:00',
    tags: ['Redesign'],
    version: 1,
  },
  {
    id: 'lead-8',
    name: 'Tariqul Islam',
    company: 'Meghna Textiles Ltd.',
    phone: '01799-887766',
    email: 'tariq@meghnatextiles.bd',
    source: 'Trade Fair',
    status: 'New',
    ownerId: 'u-5',
    ownerName: 'Karim Ullah',
    created: '2026-11-12T11:15:00',
    tags: ['RMG', 'Team Bravo'],
    customFields: { industry_vertical: 'Garments/RMG' },
    version: 1,
  },
];

export const INITIAL_CONTACTS: Contact[] = [
  {
    id: 'cnt-1',
    name: 'Tanvir Hasan',
    phone: '01712-345678',
    email: 'tanvir@apex.com',
    companyId: 'comp-1',
    companyName: 'Apex Industries Ltd.',
    designation: 'Managing Director',
    tags: ['Decision Maker', 'VIP'],
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-11-17T10:24:00',
    notes: 'Prefers afternoon calls after 3 PM.',
  },
  {
    id: 'cnt-2',
    name: 'Nusrat Jahan',
    phone: '01678-901234',
    email: 'nusrat@skyline.com',
    companyId: 'comp-2',
    companyName: 'Skyline Group',
    designation: 'Head of IT',
    tags: ['Technical Evaluator'],
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-17T09:15:00',
  },
  {
    id: 'cnt-3',
    name: 'Arif Chowdhury',
    phone: '01819-223344',
    email: 'arif@greentech.bd',
    companyId: 'comp-3',
    companyName: 'GreenTech Solutions',
    designation: 'CTO',
    tags: ['Sustainability', 'Cloud'],
    ownerId: 'u-4',
    ownerName: 'Sabbir Hossain',
    created: '2026-11-16T14:40:00',
  },
  {
    id: 'cnt-4',
    name: 'Mahmudur Rahman',
    phone: '01722-112233',
    email: 'mahmud@citybank.com.bd',
    companyId: 'comp-4',
    companyName: 'City Bank PLC',
    designation: 'VP of Digital Banking',
    tags: ['Banking', 'VIP'],
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-14T08:30:00',
  },
  {
    id: 'cnt-5',
    name: 'Sadia Rahman',
    phone: '01755-667788',
    email: 'sadia@datacore.com',
    companyId: 'comp-6',
    companyName: 'Datacore Systems',
    designation: 'Operations Lead',
    tags: ['Operations'],
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-16T11:20:00',
  },
];

export const INITIAL_COMPANIES: Company[] = [
  {
    id: 'comp-1',
    name: 'Apex Industries Ltd.',
    phone: '01712-345678',
    email: 'info@apex.com',
    website: 'https://apex.com.bd',
    address: 'Tejgaon I/A, Dhaka 1208',
    industry: 'Manufacturing',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    contactsCount: 3,
    dealsCount: 1,
    created: '2026-10-12T10:00:00',
    customFields: { tin_number: 'BIN-001928374-0101' },
  },
  {
    id: 'comp-2',
    name: 'Skyline Group',
    phone: '01678-901234',
    email: 'contact@skyline.com',
    website: 'https://skyline-group.bd',
    address: 'Gulshan 2, Dhaka 1212',
    industry: 'Real Estate & Hospitality',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    contactsCount: 2,
    dealsCount: 1,
    created: '2026-10-18T11:30:00',
  },
  {
    id: 'comp-3',
    name: 'GreenTech Solutions',
    phone: '01819-223344',
    email: 'hello@greentech.bd',
    website: 'https://greentech.bd',
    address: 'Banani C/A, Dhaka 1213',
    industry: 'Renewable Energy',
    ownerId: 'u-4',
    ownerName: 'Sabbir Hossain',
    contactsCount: 1,
    dealsCount: 1,
    created: '2026-11-01T09:00:00',
  },
  {
    id: 'comp-4',
    name: 'City Bank PLC',
    phone: '01722-112233',
    email: 'it-procure@citybank.com.bd',
    website: 'https://citybank.com.bd',
    address: 'Motijheel C/A, Dhaka 1000',
    industry: 'Banking & Financial',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    contactsCount: 4,
    dealsCount: 1,
    created: '2026-09-10T14:00:00',
  },
  {
    id: 'comp-6',
    name: 'Datacore Systems',
    phone: '01755-667788',
    email: 'support@datacore.com',
    website: 'https://datacore.com.bd',
    address: 'Uttara Sector 4, Dhaka 1230',
    industry: 'IT & Cloud Services',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    contactsCount: 2,
    dealsCount: 1,
    created: '2026-10-05T11:00:00',
  },
];

export const INITIAL_DEALS: Deal[] = [
  {
    id: 'deal-1',
    title: 'Apex ERP Implementation',
    pipelineId: 'pipe-1',
    stageId: 'stage-new',
    companyId: 'comp-1',
    companyName: 'Apex Industries Ltd.',
    contactId: 'cnt-1',
    contactName: 'Tanvir Hasan',
    value: 1200000,
    expectedClose: '2026-12-15',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-11-10T10:00:00',
    tags: ['ERP', 'Manufacturing'],
    customFields: { contract_duration_months: 24 },
    stageHistory: [
      { stageId: 'stage-new', stageName: 'New', changedAt: '2026-11-10T10:00:00', changedBy: 'Rafiq Ahmed' },
    ],
    version: 1,
  },
  {
    id: 'deal-2',
    title: 'NovoTech Website Redesign',
    pipelineId: 'pipe-1',
    stageId: 'stage-new',
    companyId: 'comp-5',
    companyName: 'NovoTech Ltd.',
    contactId: 'cnt-5',
    contactName: 'Farhana Yeasmin',
    value: 800000,
    expectedClose: '2026-12-20',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-11-12T11:00:00',
    stageHistory: [
      { stageId: 'stage-new', stageName: 'New', changedAt: '2026-11-12T11:00:00', changedBy: 'Rafiq Ahmed' },
    ],
    version: 1,
  },
  {
    id: 'deal-3',
    title: 'Skyline CRM Project',
    pipelineId: 'pipe-1',
    stageId: 'stage-contacted',
    companyId: 'comp-2',
    companyName: 'Skyline Group',
    contactId: 'cnt-2',
    contactName: 'Nusrat Jahan',
    value: 1000000,
    expectedClose: '2026-12-05',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-08T14:30:00',
    stageHistory: [
      { stageId: 'stage-new', stageName: 'New', changedAt: '2026-11-08T14:30:00', changedBy: 'Mitu Ahmed' },
      { stageId: 'stage-contacted', stageName: 'Contacted', changedAt: '2026-11-14T11:00:00', changedBy: 'Mitu Ahmed' },
    ],
    version: 1,
  },
  {
    id: 'deal-4',
    title: 'Datacore Support Contract',
    pipelineId: 'pipe-1',
    stageId: 'stage-contacted',
    companyId: 'comp-6',
    companyName: 'Datacore Systems',
    contactId: 'cnt-5',
    contactName: 'Sadia Rahman',
    value: 500000,
    expectedClose: '2026-11-30',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-05T09:40:00',
    stageHistory: [
      { stageId: 'stage-contacted', stageName: 'Contacted', changedAt: '2026-11-05T09:40:00', changedBy: 'Mitu Ahmed' },
    ],
    version: 1,
  },
  {
    id: 'deal-5',
    title: 'GreenTech IT Infrastructure',
    pipelineId: 'pipe-1',
    stageId: 'stage-proposal',
    companyId: 'comp-3',
    companyName: 'GreenTech Solutions',
    contactId: 'cnt-3',
    contactName: 'Arif Chowdhury',
    value: 1500000,
    expectedClose: '2026-11-28',
    ownerId: 'u-4',
    ownerName: 'Sabbir Hossain',
    created: '2026-11-02T16:00:00',
    stageHistory: [
      { stageId: 'stage-new', stageName: 'New', changedAt: '2026-11-02T16:00:00', changedBy: 'Sabbir Hossain' },
      { stageId: 'stage-proposal', stageName: 'Proposal Sent', changedAt: '2026-11-16T17:32:00', changedBy: 'Sabbir Hossain' },
    ],
    version: 1,
  },
  {
    id: 'deal-6',
    title: 'RiverView Software License',
    pipelineId: 'pipe-1',
    stageId: 'stage-proposal',
    companyId: 'comp-7',
    companyName: 'RiverView Ltd.',
    contactId: 'cnt-1',
    contactName: 'Zahid Karim',
    value: 800000,
    expectedClose: '2026-12-10',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-01T15:20:00',
    version: 1,
  },
  {
    id: 'deal-7',
    title: 'Bridge IT Support (1 Year)',
    pipelineId: 'pipe-1',
    stageId: 'stage-negotiation',
    companyId: 'comp-8',
    companyName: 'Bridge IT Ltd.',
    contactId: 'cnt-1',
    contactName: 'Imran Hossain',
    value: 1800000,
    expectedClose: '2026-11-25',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-10-25T13:00:00',
    version: 1,
  },
  {
    id: 'deal-8',
    title: 'City Bank Portal Upgrade',
    pipelineId: 'pipe-1',
    stageId: 'stage-negotiation',
    companyId: 'comp-4',
    companyName: 'City Bank PLC',
    contactId: 'cnt-4',
    contactName: 'Mahmudur Rahman',
    value: 1550000,
    expectedClose: '2026-11-22',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-10-20T10:30:00',
    version: 1,
  },
  {
    id: 'deal-9',
    title: 'Metro Logistics ERP',
    pipelineId: 'pipe-1',
    stageId: 'stage-won',
    companyId: 'comp-9',
    companyName: 'Metro Logistics',
    contactId: 'cnt-1',
    contactName: 'Ashiqur Rahman',
    value: 2000000,
    expectedClose: '2026-11-15',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-10-15T12:00:00',
    closedAt: '2026-11-15T16:00:00',
    version: 1,
  },
  {
    id: 'deal-10',
    title: 'TechMart SaaS Integration',
    pipelineId: 'pipe-1',
    stageId: 'stage-won',
    companyId: 'comp-10',
    companyName: 'TechMart Ltd.',
    contactId: 'cnt-2',
    contactName: 'Shahed Kamal',
    value: 2200000,
    expectedClose: '2026-11-14',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-10-12T14:15:00',
    closedAt: '2026-11-14T11:00:00',
    version: 1,
  },
  {
    id: 'deal-11',
    title: 'Alpha Export Website',
    pipelineId: 'pipe-1',
    stageId: 'stage-lost',
    companyId: 'comp-11',
    companyName: 'Alpha Export Ltd.',
    contactId: 'cnt-3',
    contactName: 'Nazmul Huq',
    value: 600000,
    expectedClose: '2026-11-12',
    ownerId: 'u-4',
    ownerName: 'Sabbir Hossain',
    created: '2026-10-18T10:00:00',
    lossReason: 'Price',
    closedAt: '2026-11-12T17:00:00',
    version: 1,
  },
  {
    id: 'deal-12',
    title: 'Prime Textiles IT Setup',
    pipelineId: 'pipe-1',
    stageId: 'stage-lost',
    companyId: 'comp-12',
    companyName: 'Prime Textiles Ltd.',
    contactId: 'cnt-1',
    contactName: 'Mustafa Kamal',
    value: 500000,
    expectedClose: '2026-11-10',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-10-22T11:45:00',
    lossReason: 'Competitor',
    closedAt: '2026-11-10T15:30:00',
    version: 1,
  },
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Call Mr. Rahman about proposal',
    description: 'Discuss discount terms requested for ERP implementation.',
    dueTime: 'Yesterday, 5:00 PM',
    dueDate: '2026-11-17',
    status: 'overdue',
    priority: 'high',
    type: 'call',
    assigneeId: 'u-3',
    assigneeName: 'Rafiq Ahmed',
    relatedRecord: { type: 'lead', id: 'lead-1', title: 'Apex Industries Ltd.' },
  },
  {
    id: 'task-2',
    title: 'Send proposal to Datacore',
    description: 'Send annual support SLA breakdown.',
    dueTime: 'Nov 16, 4:00 PM',
    dueDate: '2026-11-16',
    status: 'overdue',
    priority: 'high',
    type: 'email',
    assigneeId: 'u-2',
    assigneeName: 'Mitu Ahmed',
    relatedRecord: { type: 'deal', id: 'deal-4', title: 'Datacore Support Contract' },
  },
  {
    id: 'task-3',
    title: 'Follow up with Apex Industries',
    description: 'Check technical readiness for server integration.',
    dueTime: 'Today, 11:00 AM',
    dueDate: '2026-11-18',
    status: 'pending',
    priority: 'medium',
    type: 'follow-up',
    assigneeId: 'u-3',
    assigneeName: 'Rafiq Ahmed',
    relatedRecord: { type: 'deal', id: 'deal-1', title: 'Apex ERP Implementation' },
  },
  {
    id: 'task-4',
    title: 'Send revised quotation to Skyline Group',
    description: 'Updated quote with 3-year multi-site SLA pricing.',
    dueTime: 'Today, 2:30 PM',
    dueDate: '2026-11-18',
    status: 'pending',
    priority: 'high',
    type: 'email',
    assigneeId: 'u-2',
    assigneeName: 'Mitu Ahmed',
    relatedRecord: { type: 'deal', id: 'deal-3', title: 'Skyline CRM Project' },
  },
  {
    id: 'task-5',
    title: 'Team meeting (Team Alpha)',
    description: 'Weekly pipeline and targets review with manager Farhad Islam.',
    dueTime: 'Today, 4:00 PM',
    dueDate: '2026-11-18',
    status: 'pending',
    priority: 'medium',
    type: 'meeting',
    assigneeId: 'u-1',
    assigneeName: 'Farhad Islam',
  },
  {
    id: 'task-6',
    title: 'Follow up — GreenTech Solutions',
    description: 'Address CTO concerns regarding data residency.',
    dueTime: 'Today, 4:30 PM',
    dueDate: '2026-11-18',
    status: 'pending',
    priority: 'medium',
    type: 'follow-up',
    assigneeId: 'u-4',
    assigneeName: 'Sabbir Hossain',
    relatedRecord: { type: 'deal', id: 'deal-5', title: 'GreenTech IT Infrastructure' },
  },
];

export const INITIAL_MEETINGS: Meeting[] = [
  {
    id: 'mtg-1',
    title: 'Team Alpha — Daily Sync',
    date: '2026-11-18',
    startTime: '11:00 AM',
    endTime: '11:30 AM',
    location: 'Google Meet / Conference Room 4B',
    attendeeName: 'Team Alpha (All 8 Reps)',
    companyName: 'SalesDesk Internal',
    ownerId: 'u-1',
    ownerName: 'Farhad Islam',
    status: 'scheduled',
  },
  {
    id: 'mtg-2',
    title: 'Client Meeting — Skyline Group',
    date: '2026-11-18',
    startTime: '04:00 PM',
    endTime: '05:00 PM',
    location: 'Skyline HQ, Gulshan 2, Dhaka',
    attendeeName: 'Nusrat Jahan (Head of IT)',
    companyName: 'Skyline Group',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    status: 'scheduled',
    relatedRecord: { type: 'deal', id: 'deal-3', title: 'Skyline CRM Project' },
  },
  {
    id: 'mtg-3',
    title: 'ERP Architecture Walkthrough — Apex Industries',
    date: '2026-11-19',
    startTime: '02:30 PM',
    endTime: '03:30 PM',
    location: 'Tejgaon I/A, Dhaka',
    attendeeName: 'Tanvir Hasan (MD)',
    companyName: 'Apex Industries Ltd.',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    status: 'scheduled',
    relatedRecord: { type: 'deal', id: 'deal-1', title: 'Apex ERP Implementation' },
  },
];

export const INITIAL_ACTIVITIES: Activity[] = [
  {
    id: 'act-0',
    type: 'call',
    title: 'Call — Spoke with Apex Industries',
    description: 'Discussed project requirements and next steps.',
    actorId: 'u-3',
    actorName: 'Rafiq Ahmed',
    timestamp: 'Nov 17, 2026, 11:20 AM',
    callOutcome: 'Interested and asked for proposal',
    relatedRecord: { type: 'lead', id: 'lead-1', title: 'Tanvir Hasan' },
  },
  {
    id: 'act-1',
    type: 'stage_change',
    title: 'Stage changed to Qualified',
    description: 'Client is interested in our ERP solution. Plan to send proposal.',
    actorId: 'u-2',
    actorName: 'Mitu Ahmed',
    timestamp: 'Nov 17, 2026, 10:24 AM',
    relatedRecord: { type: 'lead', id: 'lead-1', title: 'Tanvir Hasan' },
  },
  {
    id: 'act-2',
    type: 'call',
    title: 'Call — Interested and asked for a proposal',
    description: 'Discussed initial timeline and module requirements. They want accounting and inventory.',
    actorId: 'u-2',
    actorName: 'Mitu Ahmed',
    timestamp: 'Nov 17, 2026, 10:20 AM',
    callOutcome: 'Interested and asked for proposal',
    relatedRecord: { type: 'lead', id: 'lead-1', title: 'Tanvir Hasan' },
  },
  {
    id: 'act-3',
    type: 'stage_change',
    title: 'Deal stage changed',
    description: 'GreenTech Solutions: Contacted → Proposal Sent',
    actorId: 'u-4',
    actorName: 'Sabbir Hossain',
    timestamp: 'Nov 16, 2026, 05:32 PM',
    relatedRecord: { type: 'deal', id: 'deal-5', title: 'GreenTech IT Infrastructure' },
  },
  {
    id: 'act-4',
    type: 'note',
    title: 'Note — Client is looking for an ERP solution for their manufacturing unit',
    description: 'Factories located in Gazipur and Savar. Need 50 concurrent user licenses.',
    actorId: 'u-2',
    actorName: 'Mitu Ahmed',
    timestamp: 'Nov 16, 2026, 04:12 PM',
    relatedRecord: { type: 'lead', id: 'lead-1', title: 'Tanvir Hasan' },
  },
  {
    id: 'act-5',
    type: 'meeting',
    title: 'Meeting — With Skyline Group',
    description: 'Product demo completed. They will share feedback by Friday.',
    actorId: 'u-2',
    actorName: 'Mitu Ahmed',
    timestamp: 'Nov 16, 2026, 04:10 PM',
    relatedRecord: { type: 'deal', id: 'deal-3', title: 'Skyline CRM Project' },
  },
  {
    id: 'act-6',
    type: 'lead_created',
    title: 'Lead created from Website',
    description: 'Form submission on pricing page.',
    actorId: 'system',
    actorName: 'System',
    timestamp: 'Nov 10, 2026, 09:30 AM',
    relatedRecord: { type: 'lead', id: 'lead-1', title: 'Tanvir Hasan' },
  },
];

export const INITIAL_ATTACHMENTS: Attachment[] = [
  {
    id: 'att-1',
    fileName: 'Apex_ERP_Technical_Proposal_v2.pdf',
    fileSize: 2450000, // 2.45 MB
    fileType: 'application/pdf',
    uploadedBy: 'Rafiq Ahmed',
    uploadedAt: 'Nov 17, 2026, 03:15 PM',
    entityType: 'deal',
    entityId: 'deal-1',
  },
  {
    id: 'att-2',
    fileName: 'Apex_Factory_Requirements_Sheet.xlsx',
    fileSize: 640000, // 640 KB
    fileType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    uploadedBy: 'Mitu Ahmed',
    uploadedAt: 'Nov 16, 2026, 11:00 AM',
    entityType: 'lead',
    entityId: 'lead-1',
  },
  {
    id: 'att-3',
    fileName: 'Apex_Trade_License_BIN_2026.pdf',
    fileSize: 1120000,
    fileType: 'application/pdf',
    uploadedBy: 'Rafiq Ahmed',
    uploadedAt: 'Nov 12, 2026, 10:30 AM',
    entityType: 'company',
    entityId: 'comp-1',
  },
];

export const INITIAL_CUSTOM_FIELDS: CustomField[] = [
  { id: 'cf-1', entityType: 'lead', name: 'industry_vertical', label: 'Industry Vertical', type: 'dropdown', required: false, options: ['Manufacturing', 'Garments/RMG', 'Software/IT', 'Banking', 'Healthcare'] },
  { id: 'cf-2', entityType: 'deal', name: 'contract_duration_months', label: 'Contract Duration (Months)', type: 'number', required: false },
  { id: 'cf-3', entityType: 'company', name: 'tin_number', label: 'e-TIN / BIN Number', type: 'text', required: false },
];

export const INITIAL_AUTOMATIONS: AutomationRule[] = [
  {
    id: 'auto-1',
    name: 'High-Value Deal Alert to Manager',
    entityType: 'deal',
    whenTrigger: 'Deal Created or Updated',
    ifCondition: 'Deal Value >= ৳ 15,00,000',
    thenAction: 'Send In-App Notification to Team Manager',
    enabled: true,
    createdBy: 'Zahir Ahmed',
  },
  {
    id: 'auto-2',
    name: 'Auto-Create Follow-up Task on Website Lead',
    entityType: 'lead',
    whenTrigger: 'New Lead Created',
    ifCondition: 'Lead Source = Website',
    thenAction: 'Create Call Task due in 2 hours for Assigned Owner',
    enabled: true,
    createdBy: 'Zahir Ahmed',
  },
  {
    id: 'auto-3',
    name: 'Stale Negotiation Reminder',
    entityType: 'deal',
    whenTrigger: 'Stage Unchanged for 7 Days',
    ifCondition: 'Stage = Negotiation',
    thenAction: 'Create High-Priority Follow-up Task',
    enabled: false,
    createdBy: 'Farhad Islam',
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogItem[] = [
  {
    id: 'audit-1',
    timestamp: '2026-11-18T10:45:00',
    actorId: 'u-1',
    actorName: 'Farhad Islam',
    entityType: 'Lead',
    entityId: 'lead-1',
    entityTitle: 'Tanvir Hasan (Apex Industries)',
    action: 'reassign',
    fieldChanged: 'owner',
    oldValue: 'Mitu Ahmed',
    newValue: 'Rafiq Ahmed',
  },
  {
    id: 'audit-2',
    timestamp: '2026-11-17T16:20:00',
    actorId: 'u-2',
    actorName: 'Mitu Ahmed',
    entityType: 'Deal',
    entityId: 'deal-3',
    entityTitle: 'Skyline CRM Project',
    action: 'stage_change',
    fieldChanged: 'stage',
    oldValue: 'New',
    newValue: 'Contacted',
  },
  {
    id: 'audit-3',
    timestamp: '2026-11-16T17:32:00',
    actorId: 'u-4',
    actorName: 'Sabbir Hossain',
    entityType: 'Deal',
    entityId: 'deal-5',
    entityTitle: 'GreenTech IT Infrastructure',
    action: 'stage_change',
    fieldChanged: 'stage',
    oldValue: 'Contacted',
    newValue: 'Proposal Sent',
  },
];

interface ToastItem {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
}

interface CRMContextType {
  isAuthenticated: boolean;
  login: (email: string, role?: UserRole) => boolean;
  logout: () => void;
  currentUser: User;
  setCurrentUser: (u: User) => void;
  switchRole: (role: UserRole) => void;
  users: User[];
  teams: Team[];
  pipelines: Pipeline[];
  customFields: CustomField[];
  notifications: Notification[];
  auditLogs: AuditLogItem[];
  trashItems: TrashItem[];
  importJobs: ImportJob[];
  attachments: Attachment[];
  automations: AutomationRule[];
  toasts: ToastItem[];
  showToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: string) => void;

  // Role-filtered records
  visibleLeads: Lead[];
  visibleDeals: Deal[];
  visibleContacts: Contact[];
  visibleCompanies: Company[];
  visibleTasks: Task[];
  visibleMeetings: Meeting[];
  visibleActivities: Activity[];

  // Aliases
  contacts: Contact[];
  companies: Company[];
  rawLeads: Lead[];
  rawDeals: Deal[];
  rawContacts: Contact[];

  // Duplicate check
  checkDuplicate: (phone: string, email: string, excludeId?: string) => DuplicateMatch | null;

  // Lead Actions
  addLead: (lead: Omit<Lead, 'id' | 'created'>) => { success: boolean; duplicate?: DuplicateMatch | null; lead?: Lead };
  updateLead: (id: string, updates: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  qualifyLead: (id: string) => void;
  unqualifyLead: (id: string, reason: Lead['unqualifiedReason']) => void;
  reassignLead: (id: string, newOwnerId: string) => void;
  convertLead: (id: string, options: { createContact: boolean; createCompany: boolean; createDeal: boolean; dealTitle?: string; dealValue?: number; pipelineId?: string }) => { contactId?: string; companyId?: string; dealId?: string };

  // Contact & Company Actions
  addContact: (contact: Omit<Contact, 'id' | 'created'>) => Contact;
  updateContact: (id: string, updates: Partial<Contact>) => void;
  deleteContact: (id: string) => void;
  mergeContacts: (primaryId: string, secondaryId: string, survivingData: Partial<Contact>) => void;

  addCompany: (company: Omit<Company, 'id' | 'created' | 'contactsCount' | 'dealsCount'>) => Company;
  updateCompany: (id: string, updates: Partial<Company>) => void;
  deleteCompany: (id: string) => void;

  // Deal Actions
  addDeal: (deal: Omit<Deal, 'id' | 'created'>) => Deal;
  updateDeal: (id: string, updates: Partial<Deal>) => void;
  moveDealStage: (id: string, newStageId: string) => { success: boolean; error?: string };
  markDealWon: (id: string) => void;
  markDealLost: (id: string, reason: Deal['lossReason']) => void;
  deleteDeal: (id: string) => void;

  // Task & Meeting Actions
  addTask: (task: Omit<Task, 'id'>) => void;
  updateTask: (id: string, updates: Partial<Task>) => void;
  toggleTaskComplete: (id: string) => void;
  deleteTask: (id: string) => void;
  addMeeting: (mtg: Omit<Meeting, 'id'>) => void;
  logMeetingOutcome: (id: string, outcome: string) => void;

  // Activity & Attachment Actions
  logActivity: (act: Omit<Activity, 'id' | 'timestamp'>) => void;
  uploadAttachment: (att: Omit<Attachment, 'id' | 'uploadedAt' | 'uploadedBy'>) => { success: boolean; error?: string };
  deleteAttachment: (id: string) => void;

  // Notifications
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Admin & Config Actions
  restoreTrashItem: (id: string) => void;
  permanentDeleteTrashItem: (id: string) => void;
  addCustomField: (field: Omit<CustomField, 'id'>) => void;
  deleteCustomField: (id: string) => void;
  addUser: (user: Omit<User, 'id'>) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  deactivateUser: (userId: string, reassignToUserId: string) => void;
  addTeam: (team: Omit<Team, 'id'>) => void;
  updateTeam: (id: string, updates: Partial<Team>) => void;
  addPipeline: (name: string, stages: Omit<DealStage, 'id'>[]) => void;
  updatePipelineStages: (pipelineId: string, stages: DealStage[]) => void;
  runBulkImport: (fileName: string, policy: 'skip' | 'update' | 'create_anyway', sampleRowsCount?: number) => ImportJob;
  toggleAutomation: (id: string) => void;
  addAutomation: (rule: Omit<AutomationRule, 'id' | 'createdBy'>) => void;
}

const CRMContext = createContext<CRMContextType | undefined>(undefined);

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(true);
  const [currentUser, setCurrentUser] = useState<User>(INITIAL_USERS[0]);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [teams, setTeams] = useState<Team[]>(INITIAL_TEAMS);
  const [pipelines, setPipelines] = useState<Pipeline[]>(INITIAL_PIPELINES);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [contacts, setContacts] = useState<Contact[]>(INITIAL_CONTACTS);
  const [companies, setCompanies] = useState<Company[]>(INITIAL_COMPANIES);
  const [deals, setDeals] = useState<Deal[]>(INITIAL_DEALS);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [meetings, setMeetings] = useState<Meeting[]>(INITIAL_MEETINGS);
  const [activities, setActivities] = useState<Activity[]>(INITIAL_ACTIVITIES);
  const [attachments, setAttachments] = useState<Attachment[]>(INITIAL_ATTACHMENTS);
  const [customFields, setCustomFields] = useState<CustomField[]>(INITIAL_CUSTOM_FIELDS);
  const [automations, setAutomations] = useState<AutomationRule[]>(INITIAL_AUTOMATIONS);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);
  const [trashItems, setTrashItems] = useState<TrashItem[]>([
    {
      id: 'trash-demo-1',
      entityType: 'lead',
      recordData: {
        id: 'lead-del-1',
        name: 'Kamrul Hasan',
        company: 'Padma Agro Ltd.',
        phone: '01788-112244',
        email: 'kamrul@padmaagro.com',
        source: 'Cold Call',
        status: 'Unqualified',
        unqualifiedReason: 'No Response',
        ownerId: 'u-3',
        ownerName: 'Rafiq Ahmed',
        created: '2026-11-05T11:00:00',
      },
      title: 'Kamrul Hasan (Padma Agro Ltd.)',
      deletedAt: '2026-11-16T14:20:00',
      deletedBy: 'Farhad Islam',
      daysRemaining: 28,
    },
  ]);
  const [importJobs, setImportJobs] = useState<ImportJob[]>([
    {
      id: 'job-1',
      fileName: 'leads_basis_expo_2026.csv',
      startedAt: 'Nov 17, 2026, 2:00 PM',
      status: 'completed',
      policy: 'skip',
      totalRows: 540,
      importedRows: 512,
      updatedRows: 20,
      skippedRows: 6,
      failedRows: 2,
      errors: [
        { row: 44, reason: 'Invalid BD phone format', rawData: 'Rahim,ABC Corp,12345,rahim@abc.com' },
        { row: 198, reason: 'Missing required Name & Company', rawData: ',,01711000000,test@mail.com' },
      ],
    },
  ]);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: 'n-1',
      title: 'New lead assigned to you',
      message: 'Apex Industries Ltd. (Tanvir Hasan) assigned by Farhad Islam.',
      timestamp: '10 min ago',
      read: false,
      type: 'assignment',
      link: '/leads/lead-1',
    },
    {
      id: 'n-2',
      title: 'Task reminder (30 min before due)',
      message: 'Follow up with Skyline Group is due in 30 minutes.',
      timestamp: '25 min ago',
      read: false,
      type: 'reminder',
      link: '/my-day',
    },
    {
      id: 'n-3',
      title: 'You were mentioned',
      message: '@farhad in a note on Apex ERP Implementation: "Please approve 5% SLA discount."',
      timestamp: '2 hours ago',
      read: false,
      type: 'mention',
      link: '/deals/deal-1',
    },
    {
      id: 'n-4',
      title: 'Deal stage changed',
      message: 'GreenTech IT Infrastructure moved to Proposal Sent (৳ 15,00,000).',
      timestamp: 'Yesterday',
      read: true,
      type: 'system',
      link: '/deals/deal-5',
    },
  ]);

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const showToast = (message: string, type: ToastItem['type'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const login = (email: string, role?: UserRole) => {
    const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.status === 'active');
    if (found) {
      setCurrentUser(found);
      setIsAuthenticated(true);
      showToast(`Signed in as ${found.name} (${found.role.toUpperCase()})`, 'info');
      return true;
    }
    if (role) {
      switchRole(role);
      setIsAuthenticated(true);
      return true;
    }
    return false;
  };

  const logout = () => {
    setIsAuthenticated(false);
    showToast('Signed out of SalesDesk CRM', 'info');
  };

  const switchRole = (role: UserRole) => {
    let targetUser: User;
    if (role === 'admin') {
      targetUser = users.find((u) => u.role === 'admin') || INITIAL_USERS[4];
    } else if (role === 'manager') {
      targetUser = users.find((u) => u.role === 'manager') || INITIAL_USERS[0];
    } else {
      targetUser = users.find((u) => u.role === 'executive') || INITIAL_USERS[1];
    }
    setCurrentUser(targetUser);
    showToast(`Switched active role to ${targetUser.name} (${role.toUpperCase()})`, 'info');
  };

  // Helper: check if user is in current user's scope
  const allowedOwnerIds = useMemo(() => {
    if (currentUser.role === 'admin') return users.map((u) => u.id);
    if (currentUser.role === 'manager') {
      const team = teams.find((t) => t.id === currentUser.teamId);
      return team ? team.memberIds : [currentUser.id];
    }
    return [currentUser.id];
  }, [currentUser, users, teams]);

  const visibleLeads = useMemo(
    () => (currentUser.role === 'admin' ? leads : leads.filter((l) => allowedOwnerIds.includes(l.ownerId))),
    [leads, currentUser.role, allowedOwnerIds]
  );

  const visibleDeals = useMemo(
    () => (currentUser.role === 'admin' ? deals : deals.filter((d) => allowedOwnerIds.includes(d.ownerId))),
    [deals, currentUser.role, allowedOwnerIds]
  );

  const visibleContacts = useMemo(
    () => (currentUser.role === 'admin' ? contacts : contacts.filter((c) => allowedOwnerIds.includes(c.ownerId))),
    [contacts, currentUser.role, allowedOwnerIds]
  );

  const visibleCompanies = useMemo(
    () => (currentUser.role === 'admin' ? companies : companies.filter((c) => allowedOwnerIds.includes(c.ownerId))),
    [companies, currentUser.role, allowedOwnerIds]
  );

  const visibleTasks = useMemo(
    () => (currentUser.role === 'admin' ? tasks : tasks.filter((t) => allowedOwnerIds.includes(t.assigneeId))),
    [tasks, currentUser.role, allowedOwnerIds]
  );

  const visibleMeetings = useMemo(
    () => (currentUser.role === 'admin' ? meetings : meetings.filter((m) => allowedOwnerIds.includes(m.ownerId))),
    [meetings, currentUser.role, allowedOwnerIds]
  );

  const visibleActivities = useMemo(() => {
    if (currentUser.role === 'admin') return activities;
    return activities.filter(
      (a) => allowedOwnerIds.includes(a.actorId) || a.actorId === 'system'
    );
  }, [activities, currentUser.role, allowedOwnerIds]);

  // Cross-lead and Cross-contact Duplicate Detector (I04)
  const checkDuplicate = (phone: string, email: string, excludeId?: string): DuplicateMatch | null => {
    const cleanPhone = phone.replace(/[^\d]/g, '').slice(-10);
    const cleanEmail = email.trim().toLowerCase();

    if (cleanPhone.length >= 8) {
      const matchedLead = leads.find(
        (l) => l.id !== excludeId && l.phone.replace(/[^\d]/g, '').slice(-10) === cleanPhone
      );
      if (matchedLead) {
        return {
          entityType: 'Lead',
          id: matchedLead.id,
          name: matchedLead.name,
          company: matchedLead.company,
          matchedField: 'phone',
          matchedValue: matchedLead.phone,
          ownerName: matchedLead.ownerName,
        };
      }
      const matchedContact = contacts.find(
        (c) => c.id !== excludeId && c.phone.replace(/[^\d]/g, '').slice(-10) === cleanPhone
      );
      if (matchedContact) {
        return {
          entityType: 'Contact',
          id: matchedContact.id,
          name: matchedContact.name,
          company: matchedContact.companyName,
          matchedField: 'phone',
          matchedValue: matchedContact.phone,
          ownerName: matchedContact.ownerName,
        };
      }
    }

    if (cleanEmail.length >= 5) {
      const matchedLead = leads.find(
        (l) => l.id !== excludeId && l.email && l.email.toLowerCase() === cleanEmail
      );
      if (matchedLead) {
        return {
          entityType: 'Lead',
          id: matchedLead.id,
          name: matchedLead.name,
          company: matchedLead.company,
          matchedField: 'email',
          matchedValue: matchedLead.email,
          ownerName: matchedLead.ownerName,
        };
      }
      const matchedContact = contacts.find(
        (c) => c.id !== excludeId && c.email && c.email.toLowerCase() === cleanEmail
      );
      if (matchedContact) {
        return {
          entityType: 'Contact',
          id: matchedContact.id,
          name: matchedContact.name,
          company: matchedContact.companyName,
          matchedField: 'email',
          matchedValue: matchedContact.email,
          ownerName: matchedContact.ownerName,
        };
      }
    }

    return null;
  };

  // Lead Actions
  const addLead = (newLeadData: Omit<Lead, 'id' | 'created'>) => {
    const duplicate = checkDuplicate(newLeadData.phone, newLeadData.email);
    const id = `lead-${Date.now()}`;
    const newLead: Lead = {
      ...newLeadData,
      id,
      created: new Date().toISOString(),
      version: 1,
    };

    setLeads((prev) => [newLead, ...prev]);

    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Lead',
        entityId: id,
        entityTitle: `${newLead.name} (${newLead.company})`,
        action: 'create',
        newValue: newLead.name,
      },
      ...prev,
    ]);

    logActivity({
      type: 'lead_created',
      title: `Lead created from ${newLead.source}`,
      description: `Created by ${currentUser.name} and assigned to ${newLead.ownerName}.`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      relatedRecord: { type: 'lead', id, title: newLead.name },
    });

    showToast(`Lead "${newLead.name}" created successfully`);
    return { success: true, duplicate, lead: newLead };
  };

  const updateLead = (id: string, updates: Partial<Lead>) => {
    const existing = leads.find((l) => l.id === id);
    if (!existing) return;
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...updates, version: (l.version || 1) + 1 } : l))
    );
    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Lead',
        entityId: id,
        entityTitle: existing.name,
        action: 'update',
        fieldChanged: Object.keys(updates).join(', '),
      },
      ...prev,
    ]);
    showToast(`Updated lead "${existing.name}"`);
  };

  const deleteLead = (id: string) => {
    const target = leads.find((l) => l.id === id);
    if (!target) return;
    setLeads((prev) => prev.filter((l) => l.id !== id));
    setTrashItems((prev) => [
      {
        id: `trash-${Date.now()}`,
        entityType: 'lead',
        recordData: target,
        title: `${target.name} (${target.company})`,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.name,
        daysRemaining: 30,
      },
      ...prev,
    ]);
    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Lead',
        entityId: id,
        entityTitle: target.name,
        action: 'delete',
        oldValue: 'Active',
        newValue: 'Soft-Deleted (30d Trash)',
      },
      ...prev,
    ]);
    showToast(`Lead "${target.name}" moved to Trash (recoverable for 30 days)`, 'warning');
  };

  const qualifyLead = (id: string) => {
    const target = leads.find((l) => l.id === id);
    if (!target) return;
    updateLead(id, { status: 'Qualified', unqualifiedReason: undefined });
    logActivity({
      type: 'stage_change',
      title: 'Stage changed to Qualified',
      description: `Lead qualified by ${currentUser.name}`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      relatedRecord: { type: 'lead', id: target.id, title: target.name },
    });
  };

  const unqualifyLead = (id: string, reason: Lead['unqualifiedReason']) => {
    const target = leads.find((l) => l.id === id);
    if (!target) return;
    updateLead(id, { status: 'Unqualified', unqualifiedReason: reason });
    logActivity({
      type: 'stage_change',
      title: `Lead marked Unqualified (${reason})`,
      description: `Marked unqualified by ${currentUser.name} with mandatory reason: ${reason}`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      relatedRecord: { type: 'lead', id: target.id, title: target.name },
    });
  };

  const reassignLead = (id: string, newOwnerId: string) => {
    const newOwner = users.find((u) => u.id === newOwnerId);
    if (!newOwner) return;
    const oldLead = leads.find((l) => l.id === id);
    if (!oldLead) return;
    const oldOwnerName = oldLead.ownerName;

    setLeads((prev) =>
      prev.map((l) =>
        l.id === id
          ? { ...l, ownerId: newOwner.id, ownerName: newOwner.name, version: (l.version || 1) + 1 }
          : l
      )
    );

    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Lead',
        entityId: id,
        entityTitle: oldLead.name,
        action: 'reassign',
        fieldChanged: 'owner',
        oldValue: oldOwnerName,
        newValue: newOwner.name,
      },
      ...prev,
    ]);

    setNotifications((prev) => [
      {
        id: `n-${Date.now()}`,
        title: 'Lead Reassigned',
        message: `${oldLead.name} (${oldLead.company}) was assigned to ${newOwner.name} by ${currentUser.name}.`,
        timestamp: 'Just now',
        read: false,
        type: 'assignment',
        link: `/leads/${id}`,
      },
      ...prev,
    ]);

    showToast(`Reassigned "${oldLead.name}" to ${newOwner.name}`);
  };

  const convertLead = (
    id: string,
    options: {
      createContact: boolean;
      createCompany: boolean;
      createDeal: boolean;
      dealTitle?: string;
      dealValue?: number;
      pipelineId?: string;
    }
  ) => {
    const lead = leads.find((l) => l.id === id);
    if (!lead) return {};

    let companyId = companies.find((c) => c.name.toLowerCase() === lead.company.toLowerCase())?.id || `comp-${Date.now()}`;
    if (options.createCompany && !companies.some((c) => c.id === companyId)) {
      const newCompany: Company = {
        id: companyId,
        name: lead.company,
        phone: lead.phone,
        email: lead.email,
        website: `https://${lead.company.toLowerCase().replace(/[^a-z0-9]/g, '')}.com.bd`,
        address: 'Dhaka, Bangladesh',
        industry: lead.customFields?.industry_vertical || 'Enterprise',
        ownerId: lead.ownerId,
        ownerName: lead.ownerName,
        contactsCount: 1,
        dealsCount: options.createDeal ? 1 : 0,
        created: new Date().toISOString(),
      };
      setCompanies((prev) => [newCompany, ...prev]);
    }

    let contactId = `cnt-${Date.now()}`;
    if (options.createContact) {
      const newContact: Contact = {
        id: contactId,
        name: lead.name,
        phone: lead.phone,
        email: lead.email,
        companyId,
        companyName: lead.company,
        designation: 'Primary Contact',
        tags: [...(lead.tags || []), 'Converted Lead'],
        ownerId: lead.ownerId,
        ownerName: lead.ownerName,
        created: new Date().toISOString(),
        notes: lead.notes,
      };
      setContacts((prev) => [newContact, ...prev]);
    }

    let dealId: string | undefined;
    if (options.createDeal) {
      dealId = `deal-${Date.now()}`;
      const pipeId = options.pipelineId || pipelines[0].id;
      const pipe = pipelines.find((p) => p.id === pipeId) || pipelines[0];
      const firstStage = pipe.stages[0];
      const newDeal: Deal = {
        id: dealId,
        title: options.dealTitle || `${lead.company} Opportunity`,
        pipelineId: pipe.id,
        stageId: firstStage.id,
        companyId,
        companyName: lead.company,
        contactId,
        contactName: lead.name,
        value: options.dealValue || 1000000,
        expectedClose: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split('T')[0],
        ownerId: lead.ownerId,
        ownerName: lead.ownerName,
        created: new Date().toISOString(),
        tags: lead.tags,
        stageHistory: [
          {
            stageId: firstStage.id,
            stageName: firstStage.name,
            changedAt: new Date().toISOString(),
            changedBy: currentUser.name,
          },
        ],
      };
      setDeals((prev) => [newDeal, ...prev]);
    }

    updateLead(id, {
      status: 'Qualified',
      convertedAt: new Date().toISOString(),
      tags: Array.from(new Set([...(lead.tags || []), 'Converted'])),
    });

    logActivity({
      type: 'stage_change',
      title: `Lead converted to Contact, Company${options.createDeal ? ' & Deal' : ''}`,
      description: `Converted by ${currentUser.name}. Historical timeline preserved.`,
      actorId: currentUser.id,
      actorName: currentUser.name,
      relatedRecord: { type: 'lead', id: lead.id, title: lead.name },
    });

    showToast(`Converted "${lead.name}" into Contact, Company${options.createDeal ? ' & Deal' : ''}!`);
    return { contactId, companyId, dealId };
  };

  // Contact & Company Actions
  const addContact = (contactData: Omit<Contact, 'id' | 'created'>) => {
    const id = `cnt-${Date.now()}`;
    const newContact: Contact = { ...contactData, id, created: new Date().toISOString() };
    setContacts((prev) => [newContact, ...prev]);
    showToast(`Contact "${newContact.name}" created`);
    return newContact;
  };

  const updateContact = (id: string, updates: Partial<Contact>) => {
    setContacts((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    showToast('Contact updated');
  };

  const deleteContact = (id: string) => {
    const target = contacts.find((c) => c.id === id);
    if (!target) return;
    setContacts((prev) => prev.filter((c) => c.id !== id));
    setTrashItems((prev) => [
      {
        id: `trash-${Date.now()}`,
        entityType: 'contact',
        recordData: target,
        title: `${target.name} (${target.companyName})`,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.name,
        daysRemaining: 30,
      },
      ...prev,
    ]);
    showToast(`Contact "${target.name}" moved to Trash`, 'warning');
  };

  const mergeContacts = (primaryId: string, secondaryId: string, survivingData: Partial<Contact>) => {
    const primary = contacts.find((c) => c.id === primaryId);
    const secondary = contacts.find((c) => c.id === secondaryId);
    if (!primary || !secondary) return;

    const mergedTags = Array.from(new Set([...primary.tags, ...secondary.tags]));
    setContacts((prev) =>
      prev
        .filter((c) => c.id !== secondaryId)
        .map((c) => (c.id === primaryId ? { ...c, ...survivingData, tags: mergedTags } : c))
    );

    // Re-point any deals or activities from secondary to primary
    setDeals((prev) =>
      prev.map((d) =>
        d.contactId === secondaryId ? { ...d, contactId: primaryId, contactName: survivingData.name || primary.name } : d
      )
    );

    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Contact',
        entityId: primaryId,
        entityTitle: primary.name,
        action: 'merge',
        oldValue: `${secondary.name} (${secondary.phone})`,
        newValue: `Merged into ${survivingData.name || primary.name}`,
      },
      ...prev,
    ]);

    showToast(`Merged "${secondary.name}" into "${survivingData.name || primary.name}"`);
  };

  const addCompany = (companyData: Omit<Company, 'id' | 'created' | 'contactsCount' | 'dealsCount'>) => {
    const id = `comp-${Date.now()}`;
    const newComp: Company = {
      ...companyData,
      id,
      contactsCount: 0,
      dealsCount: 0,
      created: new Date().toISOString(),
    };
    setCompanies((prev) => [newComp, ...prev]);
    showToast(`Company "${newComp.name}" added`);
    return newComp;
  };

  const updateCompany = (id: string, updates: Partial<Company>) => {
    setCompanies((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
    showToast('Company profile updated');
  };

  const deleteCompany = (id: string) => {
    const target = companies.find((c) => c.id === id);
    if (!target) return;
    setCompanies((prev) => prev.filter((c) => c.id !== id));
    setTrashItems((prev) => [
      {
        id: `trash-${Date.now()}`,
        entityType: 'company',
        recordData: target,
        title: target.name,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.name,
        daysRemaining: 30,
      },
      ...prev,
    ]);
    showToast(`Company "${target.name}" moved to Trash`, 'warning');
  };

  // Deal Actions
  const addDeal = (dealData: Omit<Deal, 'id' | 'created'>) => {
    const id = `deal-${Date.now()}`;
    const stageName =
      pipelines.flatMap((p) => p.stages).find((s) => s.id === dealData.stageId)?.name || 'New';
    const newDeal: Deal = {
      ...dealData,
      id,
      created: new Date().toISOString(),
      stageHistory: [
        {
          stageId: dealData.stageId,
          stageName,
          changedAt: new Date().toISOString(),
          changedBy: currentUser.name,
        },
      ],
      version: 1,
    };
    setDeals((prev) => [newDeal, ...prev]);
    showToast(`Deal "${newDeal.title}" (${formatBDT(newDeal.value)}) created`);
    return newDeal;
  };

  const updateDeal = (id: string, updates: Partial<Deal>) => {
    setDeals((prev) =>
      prev.map((d) => (d.id === id ? { ...d, ...updates, version: (d.version || 1) + 1 } : d))
    );
  };

  const moveDealStage = (id: string, newStageId: string): { success: boolean; error?: string } => {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return { success: false, error: 'Deal not found' };
    if (deal.stageId === newStageId) return { success: true };

    const allStages = pipelines.flatMap((p) => p.stages);
    const currentStage = allStages.find((s) => s.id === deal.stageId);
    const targetStage = allStages.find((s) => s.id === newStageId);

    // Client Business Rule: Non-admins cannot reopen Won/Lost deals!
    if ((currentStage?.isWon || currentStage?.isLost) && currentUser.role !== 'admin') {
      const msg = 'Permission Denied: Only Administrators can reopen closed Won/Lost deals.';
      showToast(msg, 'error');
      return { success: false, error: msg };
    }

    const stageName = targetStage ? targetStage.name : newStageId;
    const historyEntry = {
      stageId: newStageId,
      stageName,
      changedAt: new Date().toISOString(),
      changedBy: currentUser.name,
    };

    updateDeal(id, {
      stageId: newStageId,
      lossReason: targetStage?.isLost ? deal.lossReason : undefined,
      stageHistory: [...(deal.stageHistory || []), historyEntry],
      ...(targetStage?.isWon ? { closedAt: new Date().toISOString() } : {}),
    });

    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Deal',
        entityId: id,
        entityTitle: deal.title,
        action: 'stage_change',
        fieldChanged: 'stage',
        oldValue: currentStage?.name || deal.stageId,
        newValue: stageName,
      },
      ...prev,
    ]);

    showToast(`Moved "${deal.title}" to ${stageName}`);
    return { success: true };
  };

  const markDealWon = (id: string) => {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return;
    const pipe = pipelines.find((p) => p.id === deal.pipelineId) || pipelines[0];
    const wonStage = pipe.stages.find((s) => s.isWon) || { id: 'stage-won', name: 'Won' };
    moveDealStage(id, wonStage.id);
    showToast(`Congratulations! "${deal.title}" marked as WON (${formatBDT(deal.value)})!`, 'success');
  };

  const markDealLost = (id: string, reason: Deal['lossReason']) => {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return;
    const pipe = pipelines.find((p) => p.id === deal.pipelineId) || pipelines[0];
    const lostStage = pipe.stages.find((s) => s.isLost) || { id: 'stage-lost', name: 'Lost' };

    updateDeal(id, {
      stageId: lostStage.id,
      lossReason: reason,
      closedAt: new Date().toISOString(),
      stageHistory: [
        ...(deal.stageHistory || []),
        {
          stageId: lostStage.id,
          stageName: `Lost (${reason})`,
          changedAt: new Date().toISOString(),
          changedBy: currentUser.name,
        },
      ],
    });

    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Deal',
        entityId: id,
        entityTitle: deal.title,
        action: 'stage_change',
        fieldChanged: 'stage (Lost)',
        oldValue: deal.stageId,
        newValue: `Lost — Reason: ${reason}`,
      },
      ...prev,
    ]);

    showToast(`Deal "${deal.title}" marked Lost (Reason: ${reason})`, 'warning');
  };

  const deleteDeal = (id: string) => {
    const deal = deals.find((d) => d.id === id);
    if (!deal) return;
    setDeals((prev) => prev.filter((d) => d.id !== id));
    setTrashItems((prev) => [
      {
        id: `trash-${Date.now()}`,
        entityType: 'deal',
        recordData: deal,
        title: `${deal.title} (${formatBDT(deal.value)})`,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.name,
        daysRemaining: 30,
      },
      ...prev,
    ]);
    showToast(`Deal "${deal.title}" moved to Trash`, 'warning');
  };

  // Task & Meeting Actions
  const addTask = (taskData: Omit<Task, 'id'>) => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`,
    };
    setTasks((prev) => [newTask, ...prev]);
    showToast(`Task "${newTask.title}" scheduled`);
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    showToast('Task updated');
  };

  const toggleTaskComplete = (id: string) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: t.status === 'completed' ? 'pending' : 'completed' } : t
      )
    );
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    showToast('Task removed', 'info');
  };

  const addMeeting = (mtgData: Omit<Meeting, 'id'>) => {
    const newMtg: Meeting = { ...mtgData, id: `mtg-${Date.now()}` };
    setMeetings((prev) => [newMtg, ...prev]);
    showToast(`Meeting "${newMtg.title}" scheduled`);
  };

  const logMeetingOutcome = (id: string, outcome: string) => {
    const mtg = meetings.find((m) => m.id === id);
    setMeetings((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: 'completed', outcome } : m))
    );
    if (mtg) {
      logActivity({
        type: 'meeting',
        title: `Meeting Completed — ${mtg.title}`,
        description: outcome,
        actorId: currentUser.id,
        actorName: currentUser.name,
        relatedRecord: mtg.relatedRecord || { type: 'company', id: 'comp-1', title: mtg.companyName },
      });
    }
    showToast('Meeting outcome logged to timeline');
  };

  // Activity & Attachment Actions
  const logActivity = (actData: Omit<Activity, 'id' | 'timestamp'>) => {
    const newAct: Activity = {
      ...actData,
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
    };
    setActivities((prev) => [newAct, ...prev]);
  };

  const uploadAttachment = (
    attData: Omit<Attachment, 'id' | 'uploadedAt' | 'uploadedBy'>
  ): { success: boolean; error?: string } => {
    const MAX_BYTES = 10 * 1024 * 1024; // 10 MB business rule
    if (attData.fileSize > MAX_BYTES) {
      const err = 'File exceeds maximum 10 MB attachment limit.';
      showToast(err, 'error');
      return { success: false, error: err };
    }
    const newAtt: Attachment = {
      ...attData,
      id: `att-${Date.now()}`,
      uploadedBy: currentUser.name,
      uploadedAt: new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
    };
    setAttachments((prev) => [newAtt, ...prev]);
    showToast(`Uploaded "${attData.fileName}"`);
    return { success: true };
  };

  const deleteAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
    showToast('Attachment removed', 'info');
  };

  // Notifications
  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked as read', 'info');
  };

  // Trash & Admin
  const restoreTrashItem = (id: string) => {
    const item = trashItems.find((t) => t.id === id);
    if (!item) return;

    if (item.entityType === 'lead') {
      setLeads((prev) => [item.recordData, ...prev]);
    } else if (item.entityType === 'deal') {
      setDeals((prev) => [item.recordData, ...prev]);
    } else if (item.entityType === 'contact') {
      setContacts((prev) => [item.recordData, ...prev]);
    } else if (item.entityType === 'company') {
      setCompanies((prev) => [item.recordData, ...prev]);
    }

    setTrashItems((prev) => prev.filter((t) => t.id !== id));
    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: item.entityType.toUpperCase(),
        entityId: item.recordData.id || id,
        entityTitle: item.title,
        action: 'restore',
        oldValue: 'Trash',
        newValue: 'Restored Active',
      },
      ...prev,
    ]);
    showToast(`Restored "${item.title}" from Trash`);
  };

  const permanentDeleteTrashItem = (id: string) => {
    setTrashItems((prev) => prev.filter((t) => t.id !== id));
    showToast('Record permanently purged', 'warning');
  };

  const addCustomField = (field: Omit<CustomField, 'id'>) => {
    setCustomFields((prev) => [...prev, { ...field, id: `cf-${Date.now()}` }]);
    showToast(`Custom field "${field.label}" added to ${field.entityType}s`);
  };

  const deleteCustomField = (id: string) => {
    setCustomFields((prev) => prev.filter((f) => f.id !== id));
    showToast('Custom field removed', 'info');
  };

  const addUser = (userData: Omit<User, 'id'>) => {
    const newUser: User = { ...userData, id: `u-${Date.now()}` };
    setUsers((prev) => [...prev, newUser]);
    // Add to team memberIds
    setTeams((prev) =>
      prev.map((t) =>
        t.id === newUser.teamId ? { ...t, memberIds: [...t.memberIds, newUser.id] } : t
      )
    );
    showToast(`User "${newUser.name}" added to ${newUser.teamName}`);
  };

  const updateUser = (id: string, updates: Partial<User>) => {
    setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, ...updates } : u)));
    if (currentUser.id === id) {
      setCurrentUser((prev) => ({ ...prev, ...updates }));
    }
    showToast('User account updated');
  };

  const deactivateUser = (userId: string, reassignToUserId: string) => {
    const targetUser = users.find((u) => u.id === userId);
    const reassignee = users.find((u) => u.id === reassignToUserId);
    if (!targetUser || !reassignee) return;

    setLeads((prev) =>
      prev.map((l) =>
        l.ownerId === userId ? { ...l, ownerId: reassignee.id, ownerName: reassignee.name } : l
      )
    );
    setDeals((prev) =>
      prev.map((d) =>
        d.ownerId === userId ? { ...d, ownerId: reassignee.id, ownerName: reassignee.name } : d
      )
    );
    setTasks((prev) =>
      prev.map((t) =>
        t.assigneeId === userId
          ? { ...t, assigneeId: reassignee.id, assigneeName: reassignee.name }
          : t
      )
    );
    updateUser(userId, { status: 'deactivated' });
    setAuditLogs((prev) => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'User',
        entityId: userId,
        entityTitle: targetUser.name,
        action: 'reassign',
        fieldChanged: 'status & open records',
        oldValue: `Active (owned by ${targetUser.name})`,
        newValue: `Deactivated (reassigned to ${reassignee.name})`,
      },
      ...prev,
    ]);
    showToast(`Deactivated ${targetUser.name} and reassigned open records to ${reassignee.name}`, 'warning');
  };

  const addTeam = (teamData: Omit<Team, 'id'>) => {
    const newTeam: Team = { ...teamData, id: `team-${Date.now()}` };
    setTeams((prev) => [...prev, newTeam]);
    showToast(`Team "${newTeam.name}" created`);
  };

  const updateTeam = (id: string, updates: Partial<Team>) => {
    setTeams((prev) => prev.map((t) => (t.id === id ? { ...t, ...updates } : t)));
    showToast('Team settings updated');
  };

  const addPipeline = (name: string, stages: Omit<DealStage, 'id'>[]) => {
    const newPipe: Pipeline = {
      id: `pipe-${Date.now()}`,
      name,
      isDefault: false,
      stages: stages.map((s, idx) => ({ ...s, id: `stg-${Date.now()}-${idx}` })),
    };
    setPipelines((prev) => [...prev, newPipe]);
    showToast(`Pipeline "${name}" created`);
  };

  const updatePipelineStages = (pipelineId: string, stages: DealStage[]) => {
    setPipelines((prev) =>
      prev.map((p) => (p.id === pipelineId ? { ...p, stages } : p))
    );
    showToast('Pipeline stages updated');
  };

  const runBulkImport = (
    fileName: string,
    policy: 'skip' | 'update' | 'create_anyway',
    sampleRowsCount = 250
  ): ImportJob => {
    const newLeadSample: Lead = {
      id: `lead-imp-${Date.now()}`,
      name: 'Ziaur Rahman (Imported)',
      company: 'Bengal Logistics Ltd.',
      phone: '01766-554433',
      email: 'zia@bengallogistics.bd',
      source: 'Trade Fair',
      status: 'New',
      ownerId: currentUser.id,
      ownerName: currentUser.name,
      created: new Date().toISOString(),
      tags: ['Imported Batch'],
    };
    setLeads((prev) => [newLeadSample, ...prev]);

    const job: ImportJob = {
      id: `job-${Date.now()}`,
      fileName,
      startedAt: new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
      status: 'completed',
      policy,
      totalRows: sampleRowsCount,
      importedRows: policy === 'create_anyway' ? sampleRowsCount - 1 : sampleRowsCount - 14,
      updatedRows: policy === 'update' ? 12 : 0,
      skippedRows: policy === 'skip' ? 12 : 0,
      failedRows: 2,
      errors: [
        { row: 19, reason: 'Invalid BD Phone Number (+880 check failed)', rawData: 'Karim,Delta Group,999123,karim@delta.com' },
        { row: 104, reason: 'Missing Mandatory Lead Name', rawData: ',Orion Pharma,01711223344,info@orion.com' },
      ],
    };
    setImportJobs((prev) => [job, ...prev]);
    showToast(`Import job "${fileName}" completed (${job.importedRows} imported)`);
    return job;
  };

  const toggleAutomation = (id: string) => {
    setAutomations((prev) =>
      prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a))
    );
    showToast('Automation rule status updated');
  };

  const addAutomation = (ruleData: Omit<AutomationRule, 'id' | 'createdBy'>) => {
    const newRule: AutomationRule = {
      ...ruleData,
      id: `auto-${Date.now()}`,
      createdBy: currentUser.name,
    };
    setAutomations((prev) => [newRule, ...prev]);
    showToast(`Automation rule "${newRule.name}" created`);
  };

  return (
    <CRMContext.Provider
      value={{
        isAuthenticated,
        login,
        logout,
        currentUser,
        setCurrentUser,
        switchRole,
        users,
        teams,
        pipelines,
        customFields,
        notifications,
        auditLogs,
        trashItems,
        importJobs,
        attachments,
        automations,
        toasts,
        showToast,
        dismissToast,
        visibleLeads,
        visibleDeals,
        visibleContacts,
        visibleCompanies,
        visibleTasks,
        visibleMeetings,
        visibleActivities,
        contacts: visibleContacts,
        companies: visibleCompanies,
        rawLeads: leads,
        rawDeals: deals,
        rawContacts: contacts,
        checkDuplicate,
        addLead,
        updateLead,
        deleteLead,
        qualifyLead,
        unqualifyLead,
        reassignLead,
        convertLead,
        addContact,
        updateContact,
        deleteContact,
        mergeContacts,
        addCompany,
        updateCompany,
        deleteCompany,
        addDeal,
        updateDeal,
        moveDealStage,
        markDealWon,
        markDealLost,
        deleteDeal,
        addTask,
        updateTask,
        toggleTaskComplete,
        deleteTask,
        addMeeting,
        logMeetingOutcome,
        logActivity,
        uploadAttachment,
        deleteAttachment,
        markNotificationRead,
        markAllNotificationsRead,
        restoreTrashItem,
        permanentDeleteTrashItem,
        addCustomField,
        deleteCustomField,
        addUser,
        updateUser,
        deactivateUser,
        addTeam,
        updateTeam,
        addPipeline,
        updatePipelineStages,
        runBulkImport,
        toggleAutomation,
        addAutomation,
      }}
    >
      {children}
    </CRMContext.Provider>
  );
};

export const useCRM = () => {
  const context = useContext(CRMContext);
  if (!context) throw new Error('useCRM must be used within CRMProvider');
  return context;
};
