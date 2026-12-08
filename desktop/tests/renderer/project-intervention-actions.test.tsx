import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useParams } from 'react-router-dom';
import type { ProjectFullDetail } from '../../renderer/src/hooks/useKSwarmClient';

const { mockGetProjectFullDetail, mockContinueProject, mockCreateThread, mockProxyGet, mockProxyPost } = vi.hoisted(() => ({
  mockGetProjectFullDetail: vi.fn(),
  mockContinueProject: vi.fn(),
  mockCreateThread: vi.fn(),
  mockProxyGet: vi.fn(),
  mockProxyPost: vi.fn(),
}));

vi.mock('../../renderer/src/contexts/KSwarmContext', () => ({
  useKSwarm: () => ({
    connected: true,
    agents: [],
    getProjectFullDetail: mockGetProjectFullDetail,
    approveProject: vi.fn(),
    retryPlan: vi.fn(),
    dispatchTasks: vi.fn(),
    deliverProject: vi.fn(),
    closeProject: vi.fn(),
    deleteProject: vi.fn(),
    continueProject: mockContinueProject,
  }),
}));

vi.mock('../../renderer/src/components/projects/KanbanBoard', () => ({
  KanbanBoard: () => <div>kanban</div>,
}));
vi.mock('../../renderer/src/components/projects/PlanView', () => ({
  PlanView: () => <div>plan</div>,
}));
vi.mock('../../renderer/src/components/projects/ActivityTimeline', () => ({
  ActivityTimeline: () => <div>activity</div>,
}));
vi.mock('../../renderer/src/components/projects/DeliverableView', () => ({
  DeliverableView: () => <div>deliverables</div>,
}));
vi.mock('../../renderer/src/shared/desktop', () => ({
  getDesktopApi: () => ({
    kswarmProxyGet: mockProxyGet,
    kswarmProxyPost: mockProxyPost,
  }),
}));
vi.mock('../../renderer/src/api', () => ({
  api: {
    createThread: mockCreateThread,
  },
}));

import { ProjectDetailPage } from '../../renderer/src/components/projects/ProjectDetailPage';
import { LocaleProvider } from '../../renderer/src/contexts/LocaleContext';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  window.sessionStorage.clear();
  window.localStorage.clear();
});

function renderProjectDetail(detail: ProjectFullDetail) {
  mockGetProjectFullDetail.mockResolvedValue(detail);
  render(
    <LocaleProvider>
      <MemoryRouter initialEntries={[`/projects/${detail.project.id}`]}>
        <Routes>
          <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="/t/:threadId" element={<ChatRouteProbe />} />
        </Routes>
      </MemoryRouter>
    </LocaleProvider>
  );
}

function ChatRouteProbe() {
  const location = useLocation();
  const params = useParams<{ threadId: string }>();
  return (
    <div>
      <span data-testid="chat-thread-id">{params.threadId}</span>
      <pre data-testid="chat-state">{JSON.stringify(location.state)}</pre>
    </div>
  );
}

function interventionDetail(overrides: Partial<ProjectFullDetail['projectIntervention']> = {}): ProjectFullDetail {
  return {
    project: {
      id: 'proj-intervention',
      name: '外贸趋势分析',
      goal: '分析本月外贸趋势',
      status: 'active',
      poAgent: 'po',
      createdAt: '1779000000000',
      updatedAt: '1779000000000',
    },
    tasks: [
      {
        id: 'item-1',
        title: '确定数据源与假设基线',
        status: 'failed',
        assignedAgent: 'cli-codex',
        failureReason: 'agent_error',
        updatedAt: '1779093510355',
      } as any,
      { id: 'item-2', title: '生成模拟数据集', status: 'pending' } as any,
    ],
    activities: [],
    humanActions: [],
    workspace: { path: '/tmp/proj-intervention', artifacts: [] },
    plan: null,
    planProgress: null,
    projectIntervention: {
      required: true,
      headline: '需要处理',
      message: '确定数据源与假设基线 执行失败，后续 1 个任务正在等待它。',
      primaryTaskId: 'item-1',
      primaryTaskTitle: '确定数据源与假设基线',
      lastEventAt: 1779093510355,
      downstreamBlockedCount: 1,
      primaryFailure: {
        reason: 'agent_error',
        feedback: 'CLI failed',
        assignedAgent: 'cli-codex',
        status: 'failed',
        qualityFailureCount: 0,
      },
      primaryAction: {
        id: 'continue_project',
        label: '继续推进',
        strategy: 'retry_best_agent',
        taskId: 'item-1',
        taskUpdatedAt: 1779093510355,
      },
      secondaryAction: {
        id: 'ask_xiaok',
        label: '问小K',
        context: {
          projectId: 'proj-intervention',
          projectName: '外贸趋势分析',
          taskId: 'item-1',
          taskTitle: '确定数据源与假设基线',
          downstreamBlockedCount: 1,
          lastFailure: 'CLI failed',
        },
      },
      ...overrides,
    } as any,
  };
}

describe('project intervention actions', () => {
  it('renders only continue and ask xiaok as primary user actions', async () => {
    renderProjectDetail(interventionDetail());

    expect(await screen.findByText('需要处理')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '继续推进' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '让小K帮忙' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '问小K' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: '查看原因' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /人工放行/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /跳过/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /换 Agent/ })).not.toBeInTheDocument();
  });

  it('opens a read-only reason drawer', async () => {
    renderProjectDetail(interventionDetail());

    fireEvent.click(await screen.findByRole('button', { name: '查看原因' }));

    expect(screen.getByRole('dialog', { name: '处理原因' })).toBeInTheDocument();
    expect(screen.getByText(/CLI failed/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /人工放行|跳过|换 Agent/ })).not.toBeInTheDocument();
  });

  it('closes the reason drawer from the close button on mouse down', async () => {
    renderProjectDetail(interventionDetail());

    fireEvent.click(await screen.findByRole('button', { name: '查看原因' }));
    const dialog = screen.getByRole('dialog', { name: '处理原因' });

    fireEvent.mouseDown(screen.getByRole('button', { name: '关闭' }));

    await waitFor(() => {
      expect(dialog).not.toBeInTheDocument();
    });
  });

  it('calls continueProject with expected stale-state guards', async () => {
    mockContinueProject.mockResolvedValue({ ok: true, strategy: 'retry_best_agent', dispatched: ['item-1'] });
    renderProjectDetail(interventionDetail());

    fireEvent.click(await screen.findByRole('button', { name: '继续推进' }));

    await waitFor(() => {
      expect(mockContinueProject).toHaveBeenCalledWith('proj-intervention', expect.objectContaining({
        expectedPrimaryTaskId: 'item-1',
        expectedTaskUpdatedAt: 1779093510355,
        idempotencyKey: expect.stringMatching(/^continue-proj-intervention-/),
      }));
    });
  });

  it('shows PO review notification feedback when continuing a submitted task', async () => {
    mockContinueProject.mockResolvedValue({
      ok: true,
      strategy: 'notify_po_review',
      outcome: 'submitted_for_review',
      reviewNotification: 'sent',
    });
    renderProjectDetail(interventionDetail());

    fireEvent.click(await screen.findByRole('button', { name: '继续推进' }));

    expect(await screen.findByText('已通知 PO 复审。')).toBeInTheDocument();
  });

  it('opens a xiaok chat draft with project intervention context', async () => {
    mockCreateThread.mockResolvedValue({
      id: 'thread-help',
      title: '让小K帮忙：外贸趋势分析',
      status: 'idle',
      mode: 'work',
      createdAt: 1779000000000,
      updatedAt: 1779000000000,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: null,
      taskIds: [],
    });
    renderProjectDetail(interventionDetail());

    fireEvent.click(await screen.findByRole('button', { name: '让小K帮忙' }));

    await waitFor(() => {
      expect(mockCreateThread).toHaveBeenCalledWith({ title: expect.stringContaining('让小K帮忙') });
    });
    expect(await screen.findByTestId('chat-thread-id')).toHaveTextContent('thread-help');
    const state = JSON.parse(screen.getByTestId('chat-state').textContent || '{}');
    expect(state.draftPrompt).toContain('外贸趋势分析');
    expect(state.draftPrompt).toContain('proj-intervention');
    expect(state.draftPrompt).toContain('item-1');
    expect(state.draftPrompt).toContain('CLI failed');
    expect(state.draftPrompt).toContain('continue_project');
    expect(state.draftPrompt).toContain('repair_project_task');
    expect(state.swarmContinueContext).toMatchObject({
      projectId: 'proj-intervention',
      taskId: 'item-1',
      taskTitle: '确定数据源与假设基线',
    });

    const stored = JSON.parse(window.sessionStorage.getItem('xiaok.swarmContinueContext') || '{}');
    expect(stored.projectId).toBe('proj-intervention');
    expect(stored.threadId).toBe('thread-help');
    expect(stored.draftPrompt).toContain('continue_project');
    expect(stored.availableTools).toContain('repair_project_task_from_file');

    const threadDraft = JSON.parse(window.localStorage.getItem('xiaok.threadDraft.thread-help') || '{}');
    expect(threadDraft.threadId).toBe('thread-help');
    expect(threadDraft.projectId).toBe('proj-intervention');
    expect(threadDraft.draftPrompt).toContain('continue_project');
  });

  it('opens a repair-first xiaok draft when intervention needs conversation', async () => {
    mockCreateThread.mockResolvedValue({
      id: 'thread-repair',
      title: '让小K帮忙：外贸趋势分析',
      status: 'idle',
      mode: 'work',
      createdAt: 1779000000000,
      updatedAt: 1779000000000,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: null,
      taskIds: [],
    });
    renderProjectDetail(interventionDetail({
      message: '撰写报告草稿 无法安全自动推进，需要让小K帮忙确认下一步。',
      primaryTaskTitle: '撰写报告草稿',
      primaryAction: {
        id: 'continue_project',
        label: '继续推进',
        strategy: 'needs_conversation',
        taskId: 'item-1',
        taskUpdatedAt: 1779093510355,
      },
    } as any));

    fireEvent.click(await screen.findByRole('button', { name: '让小K帮忙' }));

    expect(await screen.findByTestId('chat-thread-id')).toHaveTextContent('thread-repair');
    const state = JSON.parse(screen.getByTestId('chat-state').textContent || '{}');
    expect(state.draftPrompt).toContain('先调用 inspect_project');
    expect(state.draftPrompt).toContain('把完整修复产物写入 artifacts 文件');
    expect(state.draftPrompt).toContain('repair_project_task_from_file');
    expect(state.draftPrompt).not.toContain('filename/content/summary');
    expect(state.draftPrompt).toContain('不要反复调用 continue_project');
    expect(state.draftPrompt).not.toContain('可以安全推进时，调用 continue_project');

    const stored = JSON.parse(window.sessionStorage.getItem('xiaok.swarmContinueContext') || '{}');
    expect(stored.draftPrompt).toContain('repair_project_task_from_file');
    expect(stored.draftPrompt).toContain('不要在对话或 tool 参数里粘贴完整正文');
    expect(stored.draftPrompt).not.toContain('可以安全推进时，调用 continue_project');
  });

  it('shows stale-state feedback when continue returns 409', async () => {
    mockContinueProject.mockResolvedValue({ ok: false, error: 'task_state_changed', status: 409 });
    renderProjectDetail(interventionDetail());

    fireEvent.click(await screen.findByRole('button', { name: '继续推进' }));

    expect(await screen.findByText('状态已变化，已刷新项目。')).toBeInTheDocument();
    expect(mockGetProjectFullDetail).toHaveBeenCalledTimes(2);
  });

  it('shows a concrete message when recoverable artifacts are missing', async () => {
    mockContinueProject.mockResolvedValue({
      ok: false,
      error: 'no_recoverable_artifacts',
      strategy: 'needs_conversation',
    });
    renderProjectDetail(interventionDetail());

    fireEvent.click(await screen.findByRole('button', { name: '继续推进' }));

    expect(await screen.findByText('没有找到可恢复产物，请查看原因或让小K帮忙处理。')).toBeInTheDocument();
  });

  it('stores executable next action when continue needs user action', async () => {
    mockContinueProject.mockResolvedValue({
      ok: false,
      error: 'recovery_budget_exceeded',
      outcome: 'needs_user_action',
      humanActionRequired: true,
      xiaokContext: { projectId: 'proj-intervention', taskId: 'item-1' },
      nextActions: [
        {
          id: 'repair_and_submit',
          toolName: 'repair_project_task_from_file',
          params: {
            projectId: 'proj-intervention',
            expectedPrimaryTaskId: 'item-1',
            expectedTaskUpdatedAt: 1779093510355,
          },
        },
      ],
    });
    renderProjectDetail(interventionDetail());

    fireEvent.click(await screen.findByRole('button', { name: '继续推进' }));

    expect(await screen.findByText('需要让小K帮忙诊断并提交修复产物。')).toBeInTheDocument();
    const stored = JSON.parse(window.sessionStorage.getItem('xiaok.swarmContinueContext') || '{}');
    expect(stored.nextActions[0].toolName).toBe('repair_project_task_from_file');
    expect(stored.nextActions[0].params.expectedPrimaryTaskId).toBe('item-1');
  });

  it('opens a resume-workflow xiaok draft for an interrupted dynamic workflow', async () => {
    mockCreateThread.mockResolvedValue({
      id: 'thread-resume',
      title: '让小K帮忙：外贸趋势分析',
      status: 'idle',
      mode: 'work',
      createdAt: 1779000000000,
      updatedAt: 1779000000000,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: null,
      taskIds: [],
    });
    renderProjectDetail(interventionDetail({
      kind: 'script_workflow',
      workflowRunId: 'wf-run-1',
      message: '动态工作流被中断，需要续跑。',
      primaryAction: {
        id: 'resume_dynamic_workflow',
        strategy: 'resume_workflow',
        toolName: 'run_dynamic_workflow_script',
        params: { projectId: 'proj-intervention', resumeWorkflowRunId: 'wf-run-1' },
      },
    } as any));

    fireEvent.click(await screen.findByRole('button', { name: '让小K帮忙' }));

    expect(await screen.findByTestId('chat-thread-id')).toHaveTextContent('thread-resume');
    const state = JSON.parse(screen.getByTestId('chat-state').textContent || '{}');
    expect(state.draftPrompt).toContain('get_dynamic_workflow_status');
    expect(state.draftPrompt).toContain('run_dynamic_workflow_script');
    expect(state.draftPrompt).toContain('wf-run-1');
    expect(state.draftPrompt).toContain('不要传 script 参数');
    expect(state.swarmContinueContext).toMatchObject({
      strategy: 'resume_workflow',
      workflowKind: 'script_workflow',
      resumeWorkflowRunId: 'wf-run-1',
    });
    expect(state.swarmContinueContext.availableTools).toContain('run_dynamic_workflow_script');

    const stored = JSON.parse(window.sessionStorage.getItem('xiaok.swarmContinueContext') || '{}');
    expect(stored.strategy).toBe('resume_workflow');
    expect(stored.resumeWorkflowRunId).toBe('wf-run-1');
  });

  describe('confirm delivery (ready_to_deliver)', () => {
    const readyToDeliver = {
      reason: 'ready_to_deliver',
      headline: '可以交付',
      message: '全部任务已完成，请确认交付以生成交付物。',
      primaryTaskId: null,
      primaryTaskTitle: null,
      primaryAction: { id: 'confirm_delivery', label: '确认交付', strategy: 'confirm_delivery' },
    } as any;

    function gateSnapshot(userActions: Array<{ action: string; deliverableId?: string }>, conditionSummaries: unknown[] = []) {
      return {
        ok: true,
        snapshot: {
          projectId: 'proj-intervention',
          phase: 'ready_to_deliver',
          counts: {},
          conditionSummaries,
          artifacts: [],
          userActions,
        },
      };
    }

    it('approves the candidate final deliverable via the deliverables-tab approve endpoint instead of continue', async () => {
      mockProxyGet.mockResolvedValue(gateSnapshot([{ action: 'approve_final_deliverable', deliverableId: 'fd-525a46f2437f0af9' }]));
      mockProxyPost.mockResolvedValue({ ok: true, finalDeliverable: { status: 'approved' } });
      renderProjectDetail(interventionDetail(readyToDeliver));

      fireEvent.click(await screen.findByRole('button', { name: '确认交付' }));

      expect(await screen.findByText('已确认交付。')).toBeInTheDocument();
      expect(mockContinueProject).not.toHaveBeenCalled();
      expect(mockProxyGet).toHaveBeenCalledWith('/projects/proj-intervention/gate-snapshot');
      expect(mockProxyPost).toHaveBeenCalledTimes(1);
      expect(mockProxyPost).toHaveBeenCalledWith(
        '/projects/proj-intervention/final-deliverables/fd-525a46f2437f0af9/approve',
        expect.objectContaining({ approvalIdempotencyKey: expect.stringMatching(/^desktop-ui-fd-525a46f2437f0af9-\d+$/) }),
      );
    });

    it('explains when there is no candidate deliverable and does not call approve or continue', async () => {
      mockProxyGet.mockResolvedValue(gateSnapshot([]));
      renderProjectDetail(interventionDetail(readyToDeliver));

      fireEvent.click(await screen.findByRole('button', { name: '确认交付' }));

      expect(await screen.findByText('没有找到可确认的候选交付物，请到「产物」页查看交付状态。')).toBeInTheDocument();
      expect(mockProxyPost).not.toHaveBeenCalled();
      expect(mockContinueProject).not.toHaveBeenCalled();
    });

    it('explains blocking review conditions when the gate snapshot withholds approval', async () => {
      mockProxyGet.mockResolvedValue(gateSnapshot([], [
        { conditionId: 'c1', severity: 'high', status: 'open', blocking: true },
        { conditionId: 'c2', severity: 'low', status: 'resolved', blocking: true },
      ]));
      renderProjectDetail(interventionDetail(readyToDeliver));

      fireEvent.click(await screen.findByRole('button', { name: '确认交付' }));

      expect(await screen.findByText('还有 1 个阻断条件未解决，暂时不能确认交付。请到「产物」页查看。')).toBeInTheDocument();
      expect(mockProxyPost).not.toHaveBeenCalled();
      expect(mockContinueProject).not.toHaveBeenCalled();
    });

    it('reports an unreadable gate snapshot without claiming delivery', async () => {
      mockProxyGet.mockResolvedValue(null);
      renderProjectDetail(interventionDetail(readyToDeliver));

      fireEvent.click(await screen.findByRole('button', { name: '确认交付' }));

      expect(await screen.findByText('暂时无法读取交付确认状态，未执行确认交付。请稍后重试。')).toBeInTheDocument();
      expect(mockProxyPost).not.toHaveBeenCalled();
    });

    it('points to the deliverables-tab approval entry when approve fails', async () => {
      mockProxyGet.mockResolvedValue(gateSnapshot([{ action: 'approve_final_deliverable', deliverableId: 'fd-1' }]));
      mockProxyPost.mockResolvedValue(null);
      renderProjectDetail(interventionDetail(readyToDeliver));

      fireEvent.click(await screen.findByRole('button', { name: '确认交付' }));

      expect(await screen.findByText('确认交付失败，交付物仍是候选状态。请到「产物」页使用「等待最终确认」重试。')).toBeInTheDocument();
      expect(mockContinueProject).not.toHaveBeenCalled();
    });
  });

  it('shows an explicit message when continue returns task_not_found instead of the generic retry text', async () => {
    mockContinueProject.mockResolvedValue({ ok: false, error: 'task_not_found', status: 404 });
    renderProjectDetail(interventionDetail());

    fireEvent.click(await screen.findByRole('button', { name: '继续推进' }));

    expect(await screen.findByText(/继续推进没有找到可推进的任务/)).toBeInTheDocument();
    expect(screen.queryByText('继续推进失败，请稍后重试。')).not.toBeInTheDocument();
  });
});
