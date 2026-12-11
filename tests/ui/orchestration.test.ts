import { describe, expect, it } from 'vitest';
import {
  buildIntentReminderBlock,
  formatCurrentIntentSummaryLine,
  formatCurrentTurnIntentSummaryLine,
  formatIntentCreatedTranscriptBlock,
  formatProgressTranscriptBlock,
  formatReceiptTranscriptBlock,
  formatSalvageTranscriptBlock,
  formatStageActivatedTranscriptBlock,
} from '../../src/ui/orchestration.js';
import { setColorsEnabled } from '../../src/ui/render.js';
import { stripAnsi } from '../../src/ui/display-width.js';
import type { IntentLedgerRecord, SessionIntentLedger } from '../../src/runtime/intent-delegation/types.js';
import { DELEGATION_TEMPLATES } from '../../src/ai/intent-delegation/templates.js';

type ReminderText = Extract<ReturnType<typeof buildIntentReminderBlock>, { type: 'text' }> | undefined;

describe('ui orchestration formatting', () => {
  it('formats a sticky summary line only for the owning instance', () => {
    const ledger = createLedger();

    expect(formatCurrentIntentSummaryLine(ledger, 'inst_owner')).toContain('Intent: Customer proposal');
    expect(formatCurrentIntentSummaryLine(ledger, 'inst_owner')).toContain('●');
    expect(formatCurrentIntentSummaryLine(ledger, 'inst_other')).toBe('');
  });

  it('formats the current turn summary line with the intent hint style', () => {
    setColorsEnabled(true);
    try {
      const line = formatCurrentTurnIntentSummaryLine({
        deliverable: 'md -> 报告',
        stageOrder: 0,
        totalStages: 2,
        stageLabel: '提取 Markdown',
        skillNames: ['kai-report-creator'],
        status: 'Drafting Plan',
      });

      expect(stripAnsi(line)).toContain('● Intent: md -> 报告 · Stage 1/2 提取 Markdown · Skill: kai-report-creator · Drafting Plan');
      expect(line).toContain('\x1b[38;2;122;168;255m●\x1b[0m');
      expect(line).toContain('\x1b[38;2;142;142;142mIntent: md -> 报告 · Stage 1/2 提取 Markdown · Skill: kai-report-creator · Drafting Plan\x1b[0m');
    } finally {
      setColorsEnabled(
        process.stdout.isTTY !== false &&
        !process.env.NO_COLOR &&
        !process.argv.includes('--no-color'),
      );
    }
  });

  it('hides the sticky summary line once the active intent is terminal', () => {
    const ledger = createLedger({ overallStatus: 'completed' });

    expect(formatCurrentIntentSummaryLine(ledger, 'inst_owner')).toBe('');
  });

  it('builds an intent reminder block from the active intent', () => {
    const reminder = (buildIntentReminderBlock(createLedger(), 'inst_owner') as ReminderText);

    expect(reminder).toEqual({
      type: 'text',
      text: expect.stringContaining('Intent run contract'),
    });
    expect(reminder?.text).toContain('Customer proposal');
    expect(reminder?.text).toContain('Collect');
    expect(reminder?.text).toContain('Execute only the active stage');
    expect(reminder?.text).toContain('record artifacts and receipts');
  });

  it('includes explicitConstraints with "must follow" framing in the reminder block', () => {
    const reminder = (buildIntentReminderBlock(createLedger({
      explicitConstraints: ['控制在一页内', '用中文'],
    }), 'inst_owner') as ReminderText);

    expect(reminder?.text).toContain('Constraints (must follow): 控制在一页内; 用中文');
  });

  it('uses semicolons to separate multiple constraints', () => {
    const reminder = (buildIntentReminderBlock(createLedger({
      explicitConstraints: ['A', 'B', 'C'],
    }), 'inst_owner') as ReminderText);

    expect(reminder?.text).toContain('Constraints (must follow): A; B; C');
  });

  it('omits constraints line when explicitConstraints is empty', () => {
    const reminder = (buildIntentReminderBlock(createLedger({
      explicitConstraints: [],
    }), 'inst_owner') as ReminderText);

    expect(reminder?.text).not.toContain('Constraints');
  });

  it('does not build a reminder block for a completed active intent', () => {
    const reminder = (buildIntentReminderBlock(createLedger({ overallStatus: 'completed' }), 'inst_owner') as ReminderText);

    expect(reminder).toBeUndefined();
  });

  it('includes preferred stage skills in the hidden run contract when non-generic skills are planned', () => {
    const reminder = (buildIntentReminderBlock(createLedger({
      stages: [
        {
          stageId: 'intent_customer_proposal:stage:1',
          order: 0,
          label: '提取 Markdown',
          intentType: 'generate',
          deliverable: 'md',
          templateId: 'generate_v1',
          riskTier: 'medium',
          dependsOnStageIds: [],
          steps: [
            {
              stepId: 'intent_customer_proposal:stage:1:step:collect',
              key: 'collect',
              order: 0,
              role: 'collect',
              skillName: 'generic_llm::collect',
              dependsOn: [],
              status: 'planned',
              riskTier: 'medium',
            },
          ],
          status: 'running',
          activeStepId: 'intent_customer_proposal:stage:1:step:collect',
          structuralValidation: 'pending',
          semanticValidation: 'pending',
          needsFreshContextHandoff: false,
        },
        {
          stageId: 'intent_customer_proposal:stage:2',
          order: 1,
          label: '生成报告',
          intentType: 'generate',
          deliverable: '报告',
          templateId: 'generate_v1',
          riskTier: 'medium',
          dependsOnStageIds: ['intent_customer_proposal:stage:1'],
          steps: [
            {
              stepId: 'intent_customer_proposal:stage:2:step:compose',
              key: 'compose',
              order: 0,
              role: 'compose',
              skillName: 'kai-report-creator',
              dependsOn: [],
              status: 'planned',
              riskTier: 'medium',
            },
          ],
          status: 'planned',
          activeStepId: 'intent_customer_proposal:stage:2:step:compose',
          structuralValidation: 'pending',
          semanticValidation: 'pending',
          needsFreshContextHandoff: true,
        },
      ],
    }), 'inst_owner') as ReminderText);

    expect(reminder?.text).toContain('Preferred stage skills: 生成报告 -> kai-report-creator');
  });

  it('includes authoritative source paths when present without forcing output path hints into the UI', () => {
    const reminder = (buildIntentReminderBlock(createLedger({
      deliverable: 'md -> 报告',
      finalDeliverable: '报告',
      providedSourcePaths: ['/Users/song/Downloads/salesforce_ai_evolution.html'],
      stages: [
        {
          stageId: 'intent_customer_proposal:stage:1',
          order: 0,
          label: '提取 Markdown',
          intentType: 'generate',
          deliverable: 'md',
          templateId: 'generate_v1',
          riskTier: 'medium',
          dependsOnStageIds: [],
          steps: [],
          status: 'running',
          activeStepId: 'intent_customer_proposal:stage:1:step:collect',
          structuralValidation: 'pending',
          semanticValidation: 'pending',
          needsFreshContextHandoff: false,
        },
        {
          stageId: 'intent_customer_proposal:stage:2',
          order: 1,
          label: '生成报告',
          intentType: 'generate',
          deliverable: '报告',
          templateId: 'generate_v1',
          riskTier: 'medium',
          dependsOnStageIds: ['intent_customer_proposal:stage:1'],
          steps: [],
          status: 'planned',
          activeStepId: 'intent_customer_proposal:stage:2:step:collect',
          structuralValidation: 'pending',
          semanticValidation: 'pending',
          needsFreshContextHandoff: true,
        },
      ],
      activeStageId: 'intent_customer_proposal:stage:1',
    }), 'inst_owner') as ReminderText);

    expect(reminder?.text).toContain('Provided sources: /Users/song/Downloads/salesforce_ai_evolution.html');
    expect(reminder?.text).not.toContain('Suggested safe outputs:');
  });

  it('renders transcript blocks for intent, progress, receipt, and salvage updates', () => {
    const ledger = createLedger();
    const intentBlock = formatIntentCreatedTranscriptBlock(ledger, 'intent_customer_proposal');

    expect(intentBlock).toContain('🤝 已理解，会帮你产出Customer proposal。');
    expect(intentBlock).not.toContain('╭─');
    expect(intentBlock).not.toContain('│ ');
    expect(intentBlock).not.toContain('╭─ Plan');
    expect(intentBlock).not.toContain('Template: generate_v1');
    expect(intentBlock).not.toContain('Type:');
    expect(intentBlock).not.toContain('Risk:');
    expect(formatProgressTranscriptBlock({
      stepId: 'intent_customer_proposal:step:collect',
      status: 'running',
      message: 'Collected the customer constraints',
    })).toContain('╭─ Progress');
    expect(formatReceiptTranscriptBlock('Delivered a first draft')).toContain('╭─ Receipt');
    expect(formatSalvageTranscriptBlock(['Outline is reusable', 'Constraints are captured'], 'waiting on approval')).toContain('╭─ Salvage');
  });

  it('renders a dedicated stage-activation transcript block', () => {
    expect(formatStageActivatedTranscriptBlock({
      order: 1,
      totalStages: 2,
      label: '生成报告',
    })).toContain('Active stage: 2/2 生成报告');
  });

  it('labels chained deliverables as Deliverables instead of Deliverable', () => {
    const ledger = createLedger({
      deliverable: 'md -> Customer proposal',
      stages: [
        {
          stageId: 'intent_customer_proposal:stage:1',
          order: 0,
          label: '提取 Markdown',
          intentType: 'generate',
          deliverable: 'md',
          templateId: 'generate_v1',
          riskTier: 'medium',
          dependsOnStageIds: [],
          steps: [],
          status: 'running',
          activeStepId: 'intent_customer_proposal:stage:1:step:collect',
          structuralValidation: 'pending',
          semanticValidation: 'pending',
          needsFreshContextHandoff: false,
        },
        {
          stageId: 'intent_customer_proposal:stage:2',
          order: 1,
          label: '生成报告',
          intentType: 'generate',
          deliverable: 'Customer proposal',
          templateId: 'generate_v1',
          riskTier: 'medium',
          dependsOnStageIds: ['intent_customer_proposal:stage:1'],
          steps: [],
          status: 'planned',
          activeStepId: 'intent_customer_proposal:stage:2:step:compose',
          structuralValidation: 'pending',
          semanticValidation: 'pending',
          needsFreshContextHandoff: true,
        },
      ],
    });

    const intentBlock = formatIntentCreatedTranscriptBlock(ledger, 'intent_customer_proposal');
    expect(intentBlock).toContain('🤝 已理解，会先提取 Markdown，再生成报告。');
    expect(intentBlock).not.toContain('Deliverables:');
  });
});

function createLedger(overrides: Partial<IntentLedgerRecord> = {}): SessionIntentLedger {
  const intent = createIntent(overrides);
  return {
    instanceId: 'plan_customer_proposal',
    sessionId: 'sess_1',
    activeIntentId: intent.intentId,
    latestPlan: intent,
    intents: [intent],
    breadcrumbs: [],
    receipt: null,
    salvage: null,
    ownership: {
      state: 'owned',
      ownerInstanceId: 'inst_owner',
      previousOwnerInstanceId: undefined,
      updatedAt: 1700000000000,
    },
    updatedAt: 1700000000000,
  };
}

function createIntent(overrides: Partial<IntentLedgerRecord> = {}): IntentLedgerRecord {
  const generateTemplate = DELEGATION_TEMPLATES.find((template) => template.id === 'generate_v1');
  const collectStep = generateTemplate?.steps.find((step) => step.key === 'collect');
  const composeStep = generateTemplate?.steps.find((step) => step.key === 'compose');
  if (!collectStep || !composeStep) throw new Error('generate_v1 UI fixture requires canonical collect/compose steps');

  return {
    intentId: 'intent_customer_proposal',
    instanceId: 'plan_customer_proposal',
    sessionId: 'sess_1',
    rawIntent: 'Write a customer proposal',
    normalizedIntent: 'write a customer proposal',
    intentType: 'generate',
    deliverable: 'Customer proposal',
    explicitConstraints: ['Use Chinese'],
    delegationBoundary: ['Do not send externally'],
    providedSourcePaths: [],
    riskTier: 'medium',
    finalDeliverable: overrides.finalDeliverable ?? overrides.deliverable ?? 'Customer proposal',
    intentMode: 'single_stage',
    segmentationConfidence: 'low',
    templateId: 'generate_v1',
    stages: overrides.stages ?? [{
      stageId: 'intent_customer_proposal:stage:1',
      order: 0,
      label: 'Collect',
      intentType: 'generate',
      deliverable: overrides.finalDeliverable ?? overrides.deliverable ?? 'Customer proposal',
      templateId: 'generate_v1',
      riskTier: 'medium',
      dependsOnStageIds: [],
      steps: [],
      status: 'running',
      activeStepId: 'intent_customer_proposal:step:collect',
      structuralValidation: 'pending',
      semanticValidation: 'pending',
      needsFreshContextHandoff: false,
    }],
    activeStageId: overrides.activeStageId ?? 'intent_customer_proposal:stage:1',
    steps: [
      {
        stepId: 'intent_customer_proposal:step:collect',
        key: 'collect',
        order: 0,
        role: collectStep.role,
        skillName: null,
        dependsOn: [],
        status: 'running',
        riskTier: 'medium',
      },
      {
        stepId: 'intent_customer_proposal:step:draft',
        key: 'draft',
        order: 1,
        role: composeStep.role,
        skillName: null,
        dependsOn: ['intent_customer_proposal:step:collect'],
        status: 'planned',
        riskTier: 'medium',
      },
    ],
    activeStepId: 'intent_customer_proposal:step:collect',
    overallStatus: 'drafting_plan',
    attemptCount: 1,
    latestBreadcrumb: 'Collected the customer constraints',
    latestReceipt: 'Delivered a first draft',
    salvageSummary: ['Outline is reusable'],
    createdAt: 1700000000000,
    updatedAt: 1700000000001,
    ...overrides,
  };
}
