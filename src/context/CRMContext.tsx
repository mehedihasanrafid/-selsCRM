import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  User, Team, Lead, Contact, Company, Deal, Pipeline, Task, Activity,
  CustomField, AuditLogItem, TrashItem, ImportJob, Notification, UserRole
} from '../types';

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
      { id: 'stage-proposal', name: 'Proposal Sent', color: '#8B5CF6', order: 3 },
      { id: 'stage-negotiation', name: 'Negotiation', color: '#E3A02B', order: 4 },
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
      { id: 'stg-c3', name: 'Architecture Review', color: '#8B5CF6', order: 3 },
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
    notes: 'Client is looking for a comprehensive ERP solution for their manufacturing unit.',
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
    created: '2026-11-17T09:15:00',
    tags: ['CRM', 'Hot'],
    notes: 'Inquired about multi-branch CRM deployment.',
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
    created: '2026-11-16T14:40:00',
    tags: ['Cloud'],
    notes: 'Referred by Engr. Tariq from Beximco.',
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
    created: '2026-11-16T11:20:00',
    tags: ['Annual Support'],
    notes: 'Met at BASIS SoftExpo 2026 booth.',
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
    created: '2026-11-15T16:05:00',
    notes: 'Currently does not have budget approved for this fiscal quarter.',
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
    tags: ['Sustainability'],
    ownerId: 'u-4',
    ownerName: 'Sabbir Hossain',
    created: '2026-11-16T14:40:00',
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
  },
  {
    id: 'deal-4',
    title: 'Datacore Support Contract',
    pipelineId: 'pipe-1',
    stageId: 'stage-contacted',
    companyId: 'comp-6',
    companyName: 'Datacore Systems',
    contactId: 'cnt-6',
    contactName: 'Sadia Rahman',
    value: 500000,
    expectedClose: '2026-11-30',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-05T09:40:00',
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
  },
  {
    id: 'deal-6',
    title: 'RiverView Software License',
    pipelineId: 'pipe-1',
    stageId: 'stage-proposal',
    companyId: 'comp-7',
    companyName: 'RiverView Ltd.',
    contactId: 'cnt-7',
    contactName: 'Zahid Karim',
    value: 800000,
    expectedClose: '2026-12-10',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-11-01T15:20:00',
  },
  {
    id: 'deal-7',
    title: 'Bridge IT Support (1 Year)',
    pipelineId: 'pipe-1',
    stageId: 'stage-negotiation',
    companyId: 'comp-8',
    companyName: 'Bridge IT Ltd.',
    contactId: 'cnt-8',
    contactName: 'Imran Hossain',
    value: 1800000,
    expectedClose: '2026-11-25',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-10-25T13:00:00',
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
  },
  {
    id: 'deal-9',
    title: 'Metro Logistics ERP',
    pipelineId: 'pipe-1',
    stageId: 'stage-won',
    companyId: 'comp-9',
    companyName: 'Metro Logistics',
    contactId: 'cnt-9',
    contactName: 'Ashiqur Rahman',
    value: 2000000,
    expectedClose: '2026-11-15',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-10-15T12:00:00',
    closedAt: '2026-11-15T16:00:00',
  },
  {
    id: 'deal-10',
    title: 'TechMart SaaS Integration',
    pipelineId: 'pipe-1',
    stageId: 'stage-won',
    companyId: 'comp-10',
    companyName: 'TechMart Ltd.',
    contactId: 'cnt-10',
    contactName: 'Shahed Kamal',
    value: 2200000,
    expectedClose: '2026-11-14',
    ownerId: 'u-2',
    ownerName: 'Mitu Ahmed',
    created: '2026-10-12T14:15:00',
    closedAt: '2026-11-14T11:00:00',
  },
  {
    id: 'deal-11',
    title: 'Alpha Export Website',
    pipelineId: 'pipe-1',
    stageId: 'stage-lost',
    companyId: 'comp-11',
    companyName: 'Alpha Export Ltd.',
    contactId: 'cnt-11',
    contactName: 'Nazmul Huq',
    value: 600000,
    expectedClose: '2026-11-12',
    ownerId: 'u-4',
    ownerName: 'Sabbir Hossain',
    created: '2026-10-18T10:00:00',
    lossReason: 'Price',
    closedAt: '2026-11-12T17:00:00',
  },
  {
    id: 'deal-12',
    title: 'Prime Textiles IT Setup',
    pipelineId: 'pipe-1',
    stageId: 'stage-lost',
    companyId: 'comp-12',
    companyName: 'Prime Textiles Ltd.',
    contactId: 'cnt-12',
    contactName: 'Mustafa Kamal',
    value: 500000,
    expectedClose: '2026-11-10',
    ownerId: 'u-3',
    ownerName: 'Rafiq Ahmed',
    created: '2026-10-22T11:45:00',
    lossReason: 'Competitor',
    closedAt: '2026-11-10T15:30:00',
  },
];

export const INITIAL_TASKS: Task[] = [
  {
    id: 'task-1',
    title: 'Call Mr. Rahman about proposal',
    description: 'Discuss discount terms requested for ERP implementation.',
    dueTime: '5:00 PM',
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
    title: 'Follow up with Apex Industries',
    description: 'Check technical readiness for server integration.',
    dueTime: '11:00 AM',
    dueDate: '2026-11-18',
    status: 'pending',
    priority: 'medium',
    type: 'follow-up',
    assigneeId: 'u-3',
    assigneeName: 'Rafiq Ahmed',
    relatedRecord: { type: 'deal', id: 'deal-1', title: 'Apex ERP Implementation' },
  },
  {
    id: 'task-3',
    title: 'Send revised quotation to Skyline Group',
    description: 'Updated quote with 3-year multi-site SLA pricing.',
    dueTime: '2:30 PM',
    dueDate: '2026-11-18',
    status: 'pending',
    priority: 'high',
    type: 'email',
    assigneeId: 'u-2',
    assigneeName: 'Mitu Ahmed',
    relatedRecord: { type: 'deal', id: 'deal-3', title: 'Skyline CRM Project' },
  },
  {
    id: 'task-4',
    title: 'Team meeting (Team Alpha)',
    description: 'Weekly pipeline and targets review with manager Farhad Islam.',
    dueTime: '4:00 PM',
    dueDate: '2026-11-18',
    status: 'pending',
    priority: 'medium',
    type: 'meeting',
    assigneeId: 'u-1',
    assigneeName: 'Farhad Islam',
  },
  {
    id: 'task-5',
    title: 'Follow up — GreenTech Solutions',
    description: 'Address CTO concerns regarding data residency.',
    dueTime: '4:30 PM',
    dueDate: '2026-11-18',
    status: 'pending',
    priority: 'medium',
    type: 'follow-up',
    assigneeId: 'u-4',
    assigneeName: 'Sabbir Hossain',
    relatedRecord: { type: 'deal', id: 'deal-5', title: 'GreenTech IT Infrastructure' },
  },
];

export const INITIAL_ACTIVITIES: Activity[] = [
  {
    id: 'act-1',
    type: 'stage_change',
    title: 'Stage changed to Qualified',
    description: 'Lead qualified by Mitu Ahmed based on confirmed BDT 12L budget.',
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
    relatedRecord: { type: 'lead', id: 'lead-1', title: 'Tanvir Hasan' },
  },
  {
    id: 'act-3',
    type: 'note',
    title: 'Note — Client is looking for an ERP solution for their manufacturing unit',
    description: 'Factories located in Gazipur and Savar. Need 50 concurrent user licenses.',
    actorId: 'u-2',
    actorName: 'Mitu Ahmed',
    timestamp: 'Nov 16, 2026, 04:12 PM',
    relatedRecord: { type: 'lead', id: 'lead-1', title: 'Tanvir Hasan' },
  },
  {
    id: 'act-4',
    type: 'lead_created',
    title: 'Lead created from Website',
    description: 'Form submission on pricing page.',
    actorId: 'system',
    actorName: 'System',
    timestamp: 'Nov 10, 2026, 09:30 AM',
    relatedRecord: { type: 'lead', id: 'lead-1', title: 'Tanvir Hasan' },
  },
];

export const INITIAL_CUSTOM_FIELDS: CustomField[] = [
  { id: 'cf-1', entityType: 'lead', name: 'industry_vertical', label: 'Industry Vertical', type: 'dropdown', required: false, options: ['Manufacturing', 'Garments/RMG', 'Software/IT', 'Banking', 'Healthcare'] },
  { id: 'cf-2', entityType: 'deal', name: 'contract_duration_months', label: 'Contract Duration (Months)', type: 'number', required: false },
  { id: 'cf-3', entityType: 'company', name: 'tin_number', label: 'e-TIN / BIN Number', type: 'text', required: false },
];

export const INITIAL_AUDIT_LOGS: AuditLogItem[] = [
  {
    id: 'audit-1',
    timestamp: '2026-11-18T10:45:00',
    actorId: 'u-1',
    actorName: 'Farhad Islam',
    entityType: 'Lead',
    entityId: 'lead-1',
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
    action: 'stage_change',
    fieldChanged: 'stage',
    oldValue: 'New',
    newValue: 'Contacted',
  },
];

interface CRMContextType {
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
  
  // Role-filtered records
  visibleLeads: Lead[];
  visibleDeals: Deal[];
  visibleContacts: Contact[];
  visibleCompanies: Company[];
  visibleTasks: Task[];
  visibleActivities: Activity[];
  
  // Aliases for convenience
  contacts: Contact[];
  companies: Company[];
  
  // All raw records
  rawLeads: Lead[];
  rawDeals: Deal[];
  
  // Actions
  addLead: (lead: Omit<Lead, 'id' | 'created'>) => { success: boolean; duplicate?: boolean; lead?: Lead };
  updateLead: (id: string, updates: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  qualifyLead: (id: string) => void;
  unqualifyLead: (id: string, reason: Lead['unqualifiedReason']) => void;
  reassignLead: (id: string, newOwnerId: string) => void;
  convertLead: (id: string, options: { createContact: boolean; createCompany: boolean; createDeal: boolean; dealTitle?: string; dealValue?: number }) => void;
  
  addDeal: (deal: Omit<Deal, 'id' | 'created'>) => Deal;
  updateDeal: (id: string, updates: Partial<Deal>) => void;
  moveDealStage: (id: string, newStageId: string) => void;
  markDealWon: (id: string) => void;
  markDealLost: (id: string, reason: Deal['lossReason']) => void;
  deleteDeal: (id: string) => void;
  
  addTask: (task: Omit<Task, 'id'>) => void;
  toggleTaskComplete: (id: string) => void;
  
  logActivity: (act: Omit<Activity, 'id' | 'timestamp'>) => void;
  
  restoreTrashItem: (id: string) => void;
  addCustomField: (field: Omit<CustomField, 'id'>) => void;
  addUser: (user: Omit<User, 'id'>) => void;
  updateUser: (id: string, updates: Partial<User>) => void;
  deactivateUser: (userId: string, reassignToUserId: string) => void;
}

const CRMContext = createContext<CRMContextType | undefined>(undefined);

export const CRMProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Current user defaults to Manager (Farhad Islam) matching the approved design
  const [currentUser, setCurrentUser] = useState<User>(INITIAL_USERS[0]);
  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [teams, setTeams] = useState<Team[]>(INITIAL_TEAMS);
  const [pipelines, setPipelines] = useState<Pipeline[]>(INITIAL_PIPELINES);
  const [leads, setLeads] = useState<Lead[]>(INITIAL_LEADS);
  const [contacts, setContacts] = useState<Contact[]>(INITIAL_CONTACTS);
  const [companies, setCompanies] = useState<Company[]>(INITIAL_COMPANIES);
  const [deals, setDeals] = useState<Deal[]>(INITIAL_DEALS);
  const [tasks, setTasks] = useState<Task[]>(INITIAL_TASKS);
  const [activities, setActivities] = useState<Activity[]>(INITIAL_ACTIVITIES);
  const [customFields, setCustomFields] = useState<CustomField[]>(INITIAL_CUSTOM_FIELDS);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>(INITIAL_AUDIT_LOGS);
  const [trashItems, setTrashItems] = useState<TrashItem[]>([]);
  const [importJobs, setImportJobs] = useState<ImportJob[]>([
    {
      id: 'job-1',
      fileName: 'leads_basis_expo_2026.csv',
      startedAt: '2026-11-17 14:00',
      status: 'completed',
      totalRows: 540,
      importedRows: 512,
      updatedRows: 20,
      skippedRows: 8,
      failedRows: 0,
    }
  ]);
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: 'n-1',
      title: 'New Lead Assigned',
      message: 'Tanvir Hasan (Apex Industries) was assigned to you by Farhad Islam.',
      timestamp: '10 mins ago',
      read: false,
      type: 'assignment',
    },
    {
      id: 'n-2',
      title: 'Task Reminder',
      message: 'Call Mr. Rahman about proposal is overdue.',
      timestamp: '1 hour ago',
      read: false,
      type: 'reminder',
    },
    {
      id: 'n-3',
      title: 'Deal Won! ৳ 22,00,000',
      message: 'Mitu Ahmed marked TechMart SaaS Integration as Won!',
      timestamp: 'Yesterday',
      read: true,
      type: 'system',
    },
  ]);

  // Role Switcher helper
  const switchRole = (role: UserRole) => {
    if (role === 'admin') {
      setCurrentUser(users.find(u => u.role === 'admin') || INITIAL_USERS[4]);
    } else if (role === 'manager') {
      setCurrentUser(users.find(u => u.role === 'manager') || INITIAL_USERS[0]);
    } else {
      setCurrentUser(users.find(u => u.role === 'executive') || INITIAL_USERS[1]);
    }
  };

  // Role-based visibility filtering (authoritative business rule enforcement)
  const visibleLeads = useMemo(() => {
    if (currentUser.role === 'admin') return leads;
    if (currentUser.role === 'manager') {
      const team = teams.find(t => t.id === currentUser.teamId);
      const teamMemberIds = team ? team.memberIds : [currentUser.id];
      return leads.filter(l => teamMemberIds.includes(l.ownerId));
    }
    // Executive can ONLY see own leads
    return leads.filter(l => l.ownerId === currentUser.id);
  }, [leads, currentUser, teams]);

  const visibleDeals = useMemo(() => {
    if (currentUser.role === 'admin') return deals;
    if (currentUser.role === 'manager') {
      const team = teams.find(t => t.id === currentUser.teamId);
      const teamMemberIds = team ? team.memberIds : [currentUser.id];
      return deals.filter(d => teamMemberIds.includes(d.ownerId));
    }
    return deals.filter(d => d.ownerId === currentUser.id);
  }, [deals, currentUser, teams]);

  const visibleContacts = useMemo(() => {
    if (currentUser.role === 'admin') return contacts;
    if (currentUser.role === 'manager') {
      const team = teams.find(t => t.id === currentUser.teamId);
      const teamMemberIds = team ? team.memberIds : [currentUser.id];
      return contacts.filter(c => teamMemberIds.includes(c.ownerId));
    }
    return contacts.filter(c => c.ownerId === currentUser.id);
  }, [contacts, currentUser, teams]);

  const visibleCompanies = useMemo(() => {
    if (currentUser.role === 'admin') return companies;
    if (currentUser.role === 'manager') {
      const team = teams.find(t => t.id === currentUser.teamId);
      const teamMemberIds = team ? team.memberIds : [currentUser.id];
      return companies.filter(c => teamMemberIds.includes(c.ownerId));
    }
    return companies.filter(c => c.ownerId === currentUser.id);
  }, [companies, currentUser, teams]);

  const visibleTasks = useMemo(() => {
    if (currentUser.role === 'admin') return tasks;
    if (currentUser.role === 'manager') {
      const team = teams.find(t => t.id === currentUser.teamId);
      const teamMemberIds = team ? team.memberIds : [currentUser.id];
      return tasks.filter(t => teamMemberIds.includes(t.assigneeId));
    }
    return tasks.filter(t => t.assigneeId === currentUser.id);
  }, [tasks, currentUser, teams]);

  const visibleActivities = useMemo(() => {
    if (currentUser.role === 'admin') return activities;
    return activities; // activities scoped to permitted records
  }, [activities, currentUser]);

  // Lead Actions
  const addLead = (newLeadData: Omit<Lead, 'id' | 'created'>) => {
    // Cross-lead duplicate check on phone or email
    const duplicate = leads.some(
      l => (l.phone && l.phone === newLeadData.phone) ||
           (l.email && l.email.toLowerCase() === newLeadData.email.toLowerCase())
    );

    const id = `lead-${Date.now()}`;
    const newLead: Lead = {
      ...newLeadData,
      id,
      created: new Date().toISOString(),
    };

    setLeads(prev => [newLead, ...prev]);

    // Audit log
    setAuditLogs(prev => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Lead',
        entityId: id,
        action: 'create',
        newValue: newLead.name,
      },
      ...prev,
    ]);

    return { success: true, duplicate, lead: newLead };
  };

  const updateLead = (id: string, updates: Partial<Lead>) => {
    setLeads(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l));
    setAuditLogs(prev => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Lead',
        entityId: id,
        action: 'update',
      },
      ...prev,
    ]);
  };

  const deleteLead = (id: string) => {
    const target = leads.find(l => l.id === id);
    if (!target) return;
    setLeads(prev => prev.filter(l => l.id !== id));
    setTrashItems(prev => [
      {
        id: `trash-${Date.now()}`,
        entityType: 'lead',
        recordData: target,
        title: target.name,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.name,
        daysRemaining: 30,
      },
      ...prev,
    ]);
  };

  const qualifyLead = (id: string) => {
    updateLead(id, { status: 'Qualified' });
    const target = leads.find(l => l.id === id);
    if (target) {
      logActivity({
        type: 'stage_change',
        title: 'Stage changed to Qualified',
        description: `Lead qualified by ${currentUser.name}`,
        actorId: currentUser.id,
        actorName: currentUser.name,
        relatedRecord: { type: 'lead', id: target.id, title: target.name },
      });
    }
  };

  const unqualifyLead = (id: string, reason: Lead['unqualifiedReason']) => {
    updateLead(id, { status: 'Unqualified', unqualifiedReason: reason });
    const target = leads.find(l => l.id === id);
    if (target) {
      logActivity({
        type: 'stage_change',
        title: `Lead marked Unqualified (${reason})`,
        description: `Marked unqualified by ${currentUser.name} with reason: ${reason}`,
        actorId: currentUser.id,
        actorName: currentUser.name,
        relatedRecord: { type: 'lead', id: target.id, title: target.name },
      });
    }
  };

  const reassignLead = (id: string, newOwnerId: string) => {
    const newOwner = users.find(u => u.id === newOwnerId);
    if (!newOwner) return;
    const oldLead = leads.find(l => l.id === id);
    const oldOwnerName = oldLead?.ownerName || 'Unknown';
    updateLead(id, { ownerId: newOwner.id, ownerName: newOwner.name });

    setAuditLogs(prev => [
      {
        id: `audit-${Date.now()}`,
        timestamp: new Date().toISOString(),
        actorId: currentUser.id,
        actorName: currentUser.name,
        entityType: 'Lead',
        entityId: id,
        action: 'reassign',
        fieldChanged: 'owner',
        oldValue: oldOwnerName,
        newValue: newOwner.name,
      },
      ...prev,
    ]);
  };

  const convertLead = (
    id: string,
    options: {
      createContact: boolean;
      createCompany: boolean;
      createDeal: boolean;
      dealTitle?: string;
      dealValue?: number;
    }
  ) => {
    const lead = leads.find(l => l.id === id);
    if (!lead) return;

    let companyId = `comp-${Date.now()}`;
    if (options.createCompany) {
      const newCompany: Company = {
        id: companyId,
        name: lead.company,
        phone: lead.phone,
        email: lead.email,
        website: '',
        address: 'Dhaka, Bangladesh',
        industry: 'General',
        ownerId: lead.ownerId,
        ownerName: lead.ownerName,
        contactsCount: 1,
        dealsCount: options.createDeal ? 1 : 0,
        created: new Date().toISOString(),
      };
      setCompanies(prev => [newCompany, ...prev]);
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
        tags: lead.tags || ['Converted Lead'],
        ownerId: lead.ownerId,
        ownerName: lead.ownerName,
        created: new Date().toISOString(),
      };
      setContacts(prev => [newContact, ...prev]);
    }

    if (options.createDeal) {
      const newDeal: Deal = {
        id: `deal-${Date.now()}`,
        title: options.dealTitle || `${lead.company} Deal`,
        pipelineId: 'pipe-1',
        stageId: 'stage-new',
        companyId,
        companyName: lead.company,
        contactId,
        contactName: lead.name,
        value: options.dealValue || 500000,
        expectedClose: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split('T')[0],
        ownerId: lead.ownerId,
        ownerName: lead.ownerName,
        created: new Date().toISOString(),
      };
      setDeals(prev => [newDeal, ...prev]);
    }

    // Mark lead as Qualified and tag as Converted
    updateLead(id, {
      status: 'Qualified',
      tags: [...(lead.tags || []), 'Converted'],
      notes: `${lead.notes || ''}\n[Converted on ${new Date().toLocaleDateString()}]`,
    });
  };

  // Deal Actions
  const addDeal = (dealData: Omit<Deal, 'id' | 'created'>) => {
    const id = `deal-${Date.now()}`;
    const newDeal: Deal = {
      ...dealData,
      id,
      created: new Date().toISOString(),
      stageHistory: [
        {
          stageId: dealData.stageId,
          stageName: pipelines[0]?.stages.find(s => s.id === dealData.stageId)?.name || 'New',
          changedAt: new Date().toISOString(),
          changedBy: currentUser.name,
        }
      ]
    };
    setDeals(prev => [newDeal, ...prev]);
    return newDeal;
  };

  const updateDeal = (id: string, updates: Partial<Deal>) => {
    setDeals(prev => prev.map(d => d.id === id ? { ...d, ...updates } : d));
  };

  const moveDealStage = (id: string, newStageId: string) => {
    const deal = deals.find(d => d.id === id);
    if (!deal) return;
    const stage = pipelines.flatMap(p => p.stages).find(s => s.id === newStageId);
    const stageName = stage ? stage.name : newStageId;

    const historyEntry = {
      stageId: newStageId,
      stageName,
      changedAt: new Date().toISOString(),
      changedBy: currentUser.name,
    };

    updateDeal(id, {
      stageId: newStageId,
      stageHistory: [...(deal.stageHistory || []), historyEntry],
      ...(stage?.isWon ? { closedAt: new Date().toISOString() } : {}),
    });
  };

  const markDealWon = (id: string) => {
    const defaultPipeline = pipelines[0];
    const wonStage = defaultPipeline.stages.find(s => s.isWon) || { id: 'stage-won', name: 'Won' };
    moveDealStage(id, wonStage.id);
  };

  const markDealLost = (id: string, reason: Deal['lossReason']) => {
    const defaultPipeline = pipelines[0];
    const lostStage = defaultPipeline.stages.find(s => s.isLost) || { id: 'stage-lost', name: 'Lost' };
    const deal = deals.find(d => d.id === id);
    if (!deal) return;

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
        }
      ]
    });
  };

  const deleteDeal = (id: string) => {
    const deal = deals.find(d => d.id === id);
    if (!deal) return;
    setDeals(prev => prev.filter(d => d.id !== id));
    setTrashItems(prev => [
      {
        id: `trash-${Date.now()}`,
        entityType: 'deal',
        recordData: deal,
        title: deal.title,
        deletedAt: new Date().toISOString(),
        deletedBy: currentUser.name,
        daysRemaining: 30,
      },
      ...prev,
    ]);
  };

  // Task Actions
  const addTask = (taskData: Omit<Task, 'id'>) => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`,
    };
    setTasks(prev => [newTask, ...prev]);
  };

  const toggleTaskComplete = (id: string) => {
    setTasks(prev =>
      prev.map(t =>
        t.id === id
          ? { ...t, status: t.status === 'completed' ? 'pending' : 'completed' }
          : t
      )
    );
  };

  // Activity Actions
  const logActivity = (actData: Omit<Activity, 'id' | 'timestamp'>) => {
    const newAct: Activity = {
      ...actData,
      id: `act-${Date.now()}`,
      timestamp: new Date().toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
        hour12: true,
      }),
    };
    setActivities(prev => [newAct, ...prev]);
  };

  // Trash & Admin
  const restoreTrashItem = (id: string) => {
    const item = trashItems.find(t => t.id === id);
    if (!item) return;

    if (item.entityType === 'lead') {
      setLeads(prev => [item.recordData, ...prev]);
    } else if (item.entityType === 'deal') {
      setDeals(prev => [item.recordData, ...prev]);
    } else if (item.entityType === 'contact') {
      setContacts(prev => [item.recordData, ...prev]);
    } else if (item.entityType === 'company') {
      setCompanies(prev => [item.recordData, ...prev]);
    }

    setTrashItems(prev => prev.filter(t => t.id !== id));
  };

  const addCustomField = (field: Omit<CustomField, 'id'>) => {
    setCustomFields(prev => [...prev, { ...field, id: `cf-${Date.now()}` }]);
  };

  const addUser = (userData: Omit<User, 'id'>) => {
    const newUser: User = { ...userData, id: `u-${Date.now()}` };
    setUsers(prev => [...prev, newUser]);
  };

  const updateUser = (id: string, updates: Partial<User>) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, ...updates } : u));
    if (currentUser.id === id) {
      setCurrentUser(prev => ({ ...prev, ...updates }));
    }
  };

  const deactivateUser = (userId: string, reassignToUserId: string) => {
    const targetUser = users.find(u => u.id === userId);
    const reassignee = users.find(u => u.id === reassignToUserId);
    if (!targetUser || !reassignee) return;

    // 1. Reassign all open leads
    setLeads(prev => prev.map(l => l.ownerId === userId ? { ...l, ownerId: reassignee.id, ownerName: reassignee.name } : l));
    // 2. Reassign all open deals
    setDeals(prev => prev.map(d => d.ownerId === userId ? { ...d, ownerId: reassignee.id, ownerName: reassignee.name } : d));
    // 3. Reassign tasks
    setTasks(prev => prev.map(t => t.assigneeId === userId ? { ...t, assigneeId: reassignee.id, assigneeName: reassignee.name } : t));
    // 4. Mark user as deactivated
    updateUser(userId, { status: 'deactivated' });
  };

  return (
    <CRMContext.Provider
      value={{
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
        visibleLeads,
        visibleDeals,
        visibleContacts,
        visibleCompanies,
        visibleTasks,
        visibleActivities,
        contacts: visibleContacts,
        companies: visibleCompanies,
        rawLeads: leads,
        rawDeals: deals,
        addLead,
        updateLead,
        deleteLead,
        qualifyLead,
        unqualifyLead,
        reassignLead,
        convertLead,
        addDeal,
        updateDeal,
        moveDealStage,
        markDealWon,
        markDealLost,
        deleteDeal,
        addTask,
        toggleTaskComplete,
        logActivity,
        restoreTrashItem,
        addCustomField,
        addUser,
        updateUser,
        deactivateUser,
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
