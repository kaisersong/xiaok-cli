import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import type { ReactNode } from 'react';
import { ASSISTANT_CHAT_THREAD, isAssistantThread } from '../../shared/assistant-inbox-contract';

const { mockSubmitUserTask, mockGetThread, mockRecoverTask, mockSubscribeTask, mockUpdateThreadTaskId, mockUpdateThreadTitle, mockAnswerQuestion, mockReadArchive, mockHasArchive } = vi.hoisted(() => ({
  mockReadArchive: vi.fn(),
  mockHasArchive: vi.fn(() => false),
  mockSubmitUserTask: vi.fn(),
  mockAnswerQuestion: vi.fn(),
  mockGetThread: vi.fn(),
  mockRecoverTask: vi.fn(),
  mockSubscribeTask: vi.fn(() => () => {}),
  mockUpdateThreadTaskId: vi.fn(),
  mockUpdateThreadTitle: vi.fn(),
}));

vi.mock('../../renderer/src/api', () => ({
  api: {
    submitUserTask: mockSubmitUserTask,
    answerQuestion: mockAnswerQuestion,
    getThread: mockGetThread,
    recoverTask: mockRecoverTask,
    hasLocalLegacyTaskArchive: mockHasArchive,
    readLocalLegacyTaskArchive: mockReadArchive,
    getObservationTaskStatus: vi.fn().mockResolvedValue({ mode: 'off' }),
    getObservationPreconditions: vi.fn().mockResolvedValue({ ready: false }),
    subscribeTask: mockSubscribeTask,
    updateThreadTaskId: mockUpdateThreadTaskId,
    updateThreadTitle: mockUpdateThreadTitle,
  },
}));

const DASHBOARD_TOOL_NAME = ['render', 'ui'].join('_');

vi.mock('../../renderer/src/components/ChatView', () => ({
  ChatView: ({
    prompt,
    queuedText,
    currentQuestion,
    status,
    onQueue,
    onSubmit,
    messages,
    generatedFiles,
    result,
    streamingText,
    onToggleCanvas,
    onAnswer,
    historyContent,
    emptyContent,
    onRecoverAssistantChat,
  }: {
    prompt: string;
    currentQuestion?: {questionId:string}|null;
    queuedText?: string | null;
    status?: string;
    onQueue?: (text: string) => void;
    onSubmit?: (text: string, files?: Array<{ filePath: string; name: string }>) => void;
    messages?: Array<{
      id: string;
      role: string;
      content: string;
      generatedFiles?: Array<{ filePath: string; name: string }>;
      result?: { artifacts?: Array<{ title: string; kind: string; mimeType?: string }> } | null;
    }>;
    generatedFiles?: Array<{ filePath: string; name: string }>;
    result?: { artifacts?: Array<{ title: string; kind: string; mimeType?: string }> } | null;
    streamingText?: string;
    onToggleCanvas?: () => void;
    onAnswer?: (choiceId:string)=>void;
    historyContent?: ReactNode;
    emptyContent?: ReactNode;
    onRecoverAssistantChat?: (text: string, files: Array<{ filePath: string; name: string }>) => void;
  }) => (
    <div>
      {emptyContent}
      {historyContent}
      <textarea aria-label="chat-input" readOnly value={prompt} />
      <div data-testid="chat-status">{status}</div>
      <div data-testid="chat-compose" data-ready={onQueue ? 'yes' : 'no'} />
      <div data-testid="current-question">{currentQuestion?.questionId??''}</div>
      <div data-testid="queued-text">{queuedText ?? ''}</div>
      <div data-testid="chat-messages">{messages?.map((message) => (
        <div key={message.id}>
          {message.content}
          {message.generatedFiles?.map((file) => (
            <span key={file.filePath}>{file.name}</span>
          ))}
          {message.result?.artifacts?.map((artifact) => (
            <span key={`${artifact.kind}:${artifact.title}`}>
              {artifact.kind}:{artifact.title}:{artifact.mimeType}
            </span>
          ))}
        </div>
      ))}</div>
      <div data-testid="streaming-text">{streamingText ?? ''}</div>
      <div data-testid="current-result-artifacts">{result?.artifacts?.map((artifact) => (
        <span key={`${artifact.kind}:${artifact.title}`}>
          {artifact.kind}:{artifact.title}:{artifact.mimeType}
        </span>
      ))}</div>
      <div data-testid="generated-files">{generatedFiles?.map((file) => (
        <div key={file.filePath}>{file.name}</div>
      ))}</div>
      <button type="button" onClick={() => onSubmit?.('触发提交')}>submit-now</button>
      {onRecoverAssistantChat && <button type="button" onClick={() => onRecoverAssistantChat('更正稿', [{ filePath: '/tmp/context.md', name: 'context.md' }])}>recover-assistant</button>}
      <button type="button" onClick={() => onSubmit?.('带附件提交', [{ filePath: '/tmp/context.md', name: 'context.md' }])}>submit-files</button>
      <button type="button" onClick={() => onQueue?.('第二条输入')}>queue-second</button>
      <button type="button" onClick={onToggleCanvas}>open-canvas</button>
      <button type="button" onClick={()=>onAnswer?.('approve')}>answer-current</button>
    </div>
  ),
}));
vi.mock('../../renderer/src/components/CanvasPanel', () => ({
  CanvasPanel: ({ onClose }: { onClose: () => void }) => (
    <section data-testid="canvas-panel">
      <button type="button" onClick={onClose}>close-canvas</button>
    </section>
  ),
}));
vi.mock('../../renderer/src/components/TaskPanel', () => ({
  TaskPanel: ({ goalContent, planSteps }: { goalContent?: ReactNode; planSteps?: unknown }) => (
    <aside data-testid="task-panel">{goalContent}<output data-testid="history-plan">{JSON.stringify(planSteps)}</output></aside>
  ),
}));

vi.mock('../../renderer/src/layouts/AppLayout', () => ({
  useSidebarCollapse: () => ({ collapsed: false, setCollapsed: () => {} }),
  AppLayout: () => null,
}));

import { LocaleProvider } from '../../renderer/src/contexts/LocaleContext';
import { ChatShell } from '../../renderer/src/components/ChatShell';
import { _resetDesktopApiCache } from '../../renderer/src/shared/desktop';

beforeEach(() => {
  mockHasArchive.mockReturnValue(false);
  // This suite exercises the wide chat layout. Unlike the global no-op mock,
  // report the measured region so production responsive behavior is exercised.
  vi.stubGlobal('ResizeObserver', class {
    constructor(private callback: ResizeObserverCallback) {}
    observe() { this.callback([{ contentRect: { width: 1200 } } as ResizeObserverEntry], this as unknown as ResizeObserver); }
    unobserve() {} disconnect() {}
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  cleanup();
  vi.clearAllMocks();
  window.localStorage.clear();
  window.sessionStorage.clear();
  delete window.xiaokDesktop;
  _resetDesktopApiCache();
});

async function clickWhenComposable(name: string) {
  await waitFor(() => {
    expect(screen.getByTestId('chat-compose')).toHaveAttribute('data-ready', 'yes');
  });
  fireEvent.click(screen.getByRole('button', { name }));
}

describe('ChatShell draft prompt navigation state', () => {
  function HistoryNavigation({emptyContent}: {emptyContent?:ReactNode}) {
    const navigate = useNavigate();
    return <><button onClick={() => navigate('/t/other')}>switch conversation</button><ChatShell emptyContent={emptyContent} /></>;
  }
  function renderHistory(emptyContent?:ReactNode) {
    return render(<MemoryRouter initialEntries={['/t/history']}><LocaleProvider><Routes>
      <Route path="/t/:taskId" element={<HistoryNavigation emptyContent={emptyContent} />} />
      <Route path="/automations/schedules" element={<p>Automation destination</p>} />
      <Route path="/" element={<p>New task destination</p>} />
    </Routes></LocaleProvider></MemoryRouter>);
  }
  function setupEmptyCompleteHistory() {
    mockGetThread.mockResolvedValue({id:'history',title:'Saved entry',status:'idle',mode:'work',createdAt:1,updatedAt:2,currentTaskId:null,taskIds:[],coverage:'complete'});
  }

  it('shows an explicit display-only state for a saved empty record and navigates without dispatching',async()=>{
    setupEmptyCompleteHistory();renderHistory();
    expect(await screen.findByText('当前会话暂未显示运行记录。定时任务历史请从“自动化”查看。')).toBeVisible();
    expect(mockRecoverTask).not.toHaveBeenCalled();expect(mockSubmitUserTask).not.toHaveBeenCalled();expect(mockUpdateThreadTaskId).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'自动化'}));expect(await screen.findByText('Automation destination')).toBeVisible();
  });
  it('opens a selected schedule’s old run from an empty recent conversation without attaching it', async () => {
    setupEmptyCompleteHistory();
    const scheduleA = { id: 'schedule-a', title: 'Saved entry', executor: { kind: 'agent_task' }, createdAt: 1000, runCount: 2 };
    const scheduleB = { ...scheduleA, id: 'schedule-b', createdAt: 100000 };
    const latest = { actionId: scheduleB.id, runId: 'newer', executorKind: 'agent_task', startedAt: 400000, runtimeTaskId: 'task_newer' };
    const older = { ...latest, runId: 'older', startedAt: 200000, runtimeTaskId: 'task_older' };
    const getTimedActionRuns = vi.fn().mockResolvedValue([
      { ...latest, actionId: scheduleA.id, runId: 'wrong', runtimeTaskId: 'task_wrong' },
      older,
      latest,
    ]);
    window.xiaokDesktop = {
      getGoal: vi.fn().mockResolvedValue(null),
      onGoalChanged: vi.fn(() => () => {}),
      onGoalTaskPrepared: vi.fn(() => () => {}),
      getTimedActions: vi.fn().mockResolvedValue([scheduleA, scheduleB]),
      getTimedActionRuns,
    } as unknown as NonNullable<typeof window.xiaokDesktop>;
    mockHasArchive.mockReturnValue(true);
    mockReadArchive.mockImplementation(async (taskId: string) => ({
      taskId, sourceEpoch: 'archive-epoch',
      messages: [{ sourceMessageId: 'assistant:0', role: 'assistant', text: `Saved output for ${taskId}` }],
    }));
    renderHistory();

    const candidates = await screen.findByLabelText('选择定时任务');
    expect(within(candidates).getAllByRole('option')).toHaveLength(3);
    expect(getTimedActionRuns).not.toHaveBeenCalled();
    fireEvent.change(candidates, { target: { value: scheduleB.id } });
    expect(await screen.findByText('Saved output for task_newer')).toBeVisible();
    const runs = screen.getByLabelText('运行记录');
    expect(within(runs).getAllByRole('option')).toHaveLength(2);
    fireEvent.change(runs, { target: { value: 'older' } });
    expect(await screen.findByText('Saved output for task_older')).toBeVisible();
    expect(screen.queryByText('Saved output for task_newer')).not.toBeInTheDocument();
    expect(getTimedActionRuns).toHaveBeenCalledExactlyOnceWith(scheduleB.id);
    expect(mockReadArchive.mock.calls).toEqual([['task_newer'], ['task_older']]);
    expect(mockRecoverTask).not.toHaveBeenCalled();
    expect(mockSubmitUserTask).not.toHaveBeenCalled();
    expect(mockUpdateThreadTaskId).not.toHaveBeenCalled();
  });
  it('preserves an unsent draft while explaining an empty saved record',async()=>{
    setupEmptyCompleteHistory();localStorage.setItem('xiaok.threadDraft.history',JSON.stringify({draftPrompt:'My unsent draft'}));renderHistory();
    await screen.findByText('当前会话暂未显示运行记录。定时任务历史请从“自动化”查看。');
    expect(screen.getByLabelText('chat-input')).toHaveValue('My unsent draft');expect(mockSubmitUserTask).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button',{name:'新建任务'}));expect(await screen.findByText('New task destination')).toBeVisible();
  });
  it('keeps the caller supplied welcome instead of replacing it with the saved-record state',async()=>{
    setupEmptyCompleteHistory();renderHistory(<p>Custom welcome</p>);expect(await screen.findByText('Custom welcome')).toBeVisible();
    expect(screen.queryByText('当前会话暂未显示运行记录。定时任务历史请从“自动化”查看。')).not.toBeInTheDocument();
  });
  function setupLongHistory() {
    const taskIds = Array.from({ length: 45 }, (_, index) => `task_${index}`);
    mockGetThread.mockImplementation(async id => ({ id, title: 'saved title', status: 'idle', mode: 'work',
      createdAt: 1, updatedAt: 2, currentTaskId: id === 'other' ? 'task_other' : taskIds.at(-1), taskIds: id === 'other' ? ['task_other'] : taskIds }));
    mockRecoverTask.mockImplementation(async id => ({ snapshot: { taskId: id, status: id === 'task_44' ? 'running' : 'completed',
      prompt: `history prompt ${id}`, events: [], materials: [], createdAt: 1, updatedAt: 2 } }));
    mockSubscribeTask.mockImplementation(() => () => {});
    return taskIds;
  }
  function setupLegacyArchiveHistory(count: number) {
    const ids = Array.from({ length: count }, (_, i) => `legacy_${i}`);
    mockGetThread.mockResolvedValue({id:'history',title:'saved legacy',status:'idle',mode:'work',createdAt:1,updatedAt:2,currentTaskId:ids.at(-1),taskIds:ids,coverage:'unclaimed'});
    mockHasArchive.mockReturnValue(true);
    mockRecoverTask.mockImplementation(async id => ({snapshot:{taskId:id,sessionId:`epoch-${id}`,status:'completed',prompt:`PRIVATE RAW ${id}`,events:[],materials:[],createdAt:1,updatedAt:2}}));
    mockReadArchive.mockImplementation(async id => ({version:1,taskId:id,sourceEpoch:`epoch-${id}`,messages:[{sourceMessageId:'answer',text:`archive ${id}`}]}));
    return ids;
  }
  it('opens four legacy runs first and retains all seventeen archive answers through earlier pages', async () => {
    const ids=setupLegacyArchiveHistory(17);renderHistory();
    const loadEarlier = await screen.findByRole('button', { name: /加载更早记录/ });
    const firstPage = [ids.at(-1), ...ids.slice(-4, -1)];
    expect(mockRecoverTask.mock.calls.map(call=>call[0])).toEqual(firstPage);
    expect(mockReadArchive.mock.calls.map(call=>call[0])).toEqual(firstPage);
    expect(screen.getByTestId('chat-messages').textContent).toBe(ids.slice(-4).map(id=>`archive ${id}`).join(''));
    fireEvent.click(loadEarlier);
    await screen.findByText('archive legacy_0');
    expect(screen.getByTestId('chat-messages').textContent).toBe(ids.map(id=>`archive ${id}`).join(''));
    expect(screen.queryByText(/PRIVATE RAW/)).toBeNull();
    expect(mockSubscribeTask).not.toHaveBeenCalled();
    expect(mockSubmitUserTask).not.toHaveBeenCalled();
  });
  it('keeps a denied legacy archive page retryable without raw snapshot fallback', async () => {
    const ids=setupLegacyArchiveHistory(25);renderHistory();
    await screen.findByRole('button', { name: /加载更早记录/ });
    const read=mockReadArchive.getMockImplementation()!;
    mockReadArchive.mockImplementation(async id=>{if(id==='legacy_2')throw Error('denied');return read(id);});
    fireEvent.click(screen.getByRole('button',{name:/加载更早记录/}));
    await screen.findByRole('alert');
    expect(screen.queryByText(/PRIVATE RAW/)).toBeNull();
    expect(screen.queryByText('archive legacy_1')).toBeNull();
    expect(screen.getByText('archive legacy_24')).toBeVisible();
    mockReadArchive.mockImplementation(read);
    fireEvent.click(screen.getByRole('button',{name:/加载更早记录/}));
    await screen.findByText('archive legacy_1');
    if(screen.queryByRole('button',{name:/加载更早记录/}))fireEvent.click(screen.getByRole('button',{name:/加载更早记录/}));
    await screen.findByText('archive legacy_0');
    expect(screen.getByTestId('chat-messages').textContent).toBe(ids.map(id=>`archive ${id}`).join(''));
    expect(mockSubscribeTask).not.toHaveBeenCalled();
  });
  it('opens the latest 20 runs, then prepends every older page in order without resubscribing the live task', async () => {
    const ids = setupLongHistory(); renderHistory();
    await screen.findByRole('button', { name: /加载更早记录/ });
    expect(mockRecoverTask.mock.calls.map(call => call[0])).toEqual([ids.at(-1), ...ids.slice(-20, -1)]);
    expect(screen.getByTestId('chat-messages').textContent).toBe(ids.slice(-20).map(id => `history prompt ${id}`).join(''));
    expect(mockSubscribeTask).toHaveBeenCalledTimes(1);
    expect(mockSubscribeTask).toHaveBeenLastCalledWith('task_44', expect.any(Function), 0);
    fireEvent.click(screen.getByRole('button', { name: /加载更早记录/ }));
    await screen.findByText('history prompt task_5');
    expect(screen.getByTestId('chat-messages').textContent).toBe(ids.slice(5).map(id => `history prompt ${id}`).join(''));
    expect(mockSubscribeTask).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('chat-status')).toHaveTextContent('running');
    fireEvent.click(screen.getByRole('button', { name: /加载更早记录/ }));
    await screen.findByText('history prompt task_0');
    expect(mockRecoverTask).toHaveBeenCalledTimes(45);
    expect(screen.queryByRole('button', { name: /加载更早记录/ })).toBeNull();
    expect(mockSubmitUserTask).not.toHaveBeenCalled();
  });
  it('keeps a failed older page retryable without duplicating the successful records', async () => {
    setupLongHistory(); renderHistory(); await screen.findByRole('button', { name: /加载更早记录/ });
    const recover = mockRecoverTask.getMockImplementation()!;
    mockRecoverTask.mockImplementation(async id => { if (id === 'task_8') throw Error('unreadable'); return recover(id); });
    fireEvent.click(screen.getByRole('button', { name: /加载更早记录/ }));
    await screen.findByRole('alert');
    expect(screen.queryByText('history prompt task_5')).toBeNull();
    expect(screen.getByText('history prompt task_44')).toBeVisible();
    mockRecoverTask.mockImplementation(recover);
    fireEvent.click(screen.getByRole('button', { name: /加载更早记录/ }));
    await screen.findByText('history prompt task_5');
    expect(screen.getAllByText('history prompt task_5')).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });
  it('keeps the latest streaming text and plan while replaying older partial output', async () => {
    setupLongHistory();
    const recover = mockRecoverTask.getMockImplementation()!;
    mockRecoverTask.mockImplementation(async id => {
      const reply = await recover(id);
      if (id === 'task_5' || id === 'task_44') reply.snapshot.events = [
        { type: 'progress_plan_reported', steps: [{ id, label: id === 'task_44' ? 'latest plan' : 'obsolete plan', status: 'running' }] },
        { type: 'assistant_delta', delta: id === 'task_44' ? 'latest stream' : 'older partial output' },
      ];
      return reply;
    });
    renderHistory(); await screen.findByRole('button', { name: /加载更早记录/ });
    fireEvent.click(screen.getByRole('button', { name: /加载更早记录/ }));
    await screen.findByText('history prompt task_5');
    expect(screen.getByTestId('streaming-text')).toHaveTextContent('latest stream');
    expect(screen.getByTestId('history-plan')).toHaveTextContent('latest plan');
    expect(screen.getByTestId('history-plan')).not.toHaveTextContent('obsolete plan');
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('older partial output');
  });
  it('discards late older-page replies after navigating and stops reading the old page', async () => {
    setupLongHistory(); renderHistory(); await screen.findByRole('button', { name: /加载更早记录/ });
    const recover = mockRecoverTask.getMockImplementation()!;
    let resolve!: (value: unknown) => void;
    mockRecoverTask.mockImplementation(id => id === 'task_5' ? new Promise(yes => { resolve = yes; }) : recover(id));
    fireEvent.click(screen.getByRole('button', { name: /加载更早记录/ }));
    fireEvent.click(screen.getByRole('button', { name: 'switch conversation' }));
    await screen.findByText('history prompt task_other');
    await act(async () => resolve(await recover('task_5')));
    expect(screen.queryByText('history prompt task_5')).toBeNull();
    expect(mockRecoverTask).not.toHaveBeenCalledWith('task_6', undefined);
    expect(screen.getByText('history prompt task_other')).toBeVisible();
  });
  it('keeps live results received during a pending history page and prevents duplicate page reads', async () => {
    setupLongHistory(); renderHistory(); await screen.findByRole('button', { name: /加载更早记录/ });
    const recover = mockRecoverTask.getMockImplementation()!;
    let resolve!: (value: unknown) => void;
    mockRecoverTask.mockImplementation(id => id === 'task_5' ? new Promise(yes => { resolve = yes; }) : recover(id));
    const button = screen.getByRole('button', { name: /加载更早记录/ });
    fireEvent.click(button); fireEvent.click(button);
    expect(mockRecoverTask.mock.calls.filter(call => call[0] === 'task_5')).toHaveLength(1);
    const receive = mockSubscribeTask.mock.calls[0][1];
    await act(async () => receive({ type: 'result', result: { summary: 'live result during history', artifacts: [] } }));
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('live result during history');
    await act(async () => resolve(await recover('task_5')));
    await screen.findByText('history prompt task_5');
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('live result during history');
    expect(mockSubscribeTask).toHaveBeenCalledTimes(1);
  });
  it.each(['用户手工标题', null])('preserves first user topic when followup completes (title=%s)', async title => {
    mockGetThread.mockResolvedValue({ id: 'thread-title', title, status: 'running', mode: 'work', createdAt: 1, updatedAt: 2, currentTaskId: 'task-followup', taskIds: ['task-first', 'task-followup'] });
    mockRecoverTask.mockImplementation(async id => ({ snapshot: { taskId: id, sessionId: id, status: id === 'task-first' ? 'completed' : 'running', prompt: id === 'task-first' ? '创建项目分析金蝶自研模型' : '确认就是Qwen3.8 27B', materials: [], events: [], createdAt: 1, updatedAt: 2 } }));
    let handler: any;
    mockSubscribeTask.mockImplementation((_id, next) => { handler = next; return () => {}; });
    mockUpdateThreadTitle.mockResolvedValue(undefined);
    const view = render(<MemoryRouter initialEntries={['/t/thread-title']}><LocaleProvider><Routes><Route path="/t/:taskId" element={<ChatShell />} /></Routes></LocaleProvider></MemoryRouter>);
    await waitFor(() => expect(handler).toBeTypeOf('function'));
    await act(async () => handler({ type: 'result', result: { summary: '收到，已核实并落实到项目里。', artifacts: [{ artifactId: 'proof', kind: 'text', title: 'proof.md', filePath: '/tmp/proof.md' }] } }));
    if (title) expect(mockUpdateThreadTitle).not.toHaveBeenCalled();
    else await waitFor(() => expect(mockUpdateThreadTitle).toHaveBeenCalledWith('thread-title', '创建项目分析金蝶自研模型'));
    expect(mockUpdateThreadTitle).not.toHaveBeenCalledWith('thread-title', expect.stringContaining('收到'));
    view.unmount();
  });
  it('labels the real identity of recovered legacy content without starting a new project', async () => {
    mockGetThread.mockResolvedValue({ id: 'thread-legacy', title: '创建项目, 让10个智能体搞定本月国外主要AI产品动态分析', status: 'idle',
      mode: 'work', createdAt: 1, updatedAt: 2, currentTaskId: 'task_missing', taskIds: ['task_missing'] });
    mockRecoverTask.mockResolvedValue({ recoveredFromTaskId: 'task_old', snapshot: { taskId: 'task_old', sessionId: 'sess_old', status: 'completed', prompt: '原始创建请求',
      events: [{ type: 'assistant_delta', delta: '真实项目已经创建 proj-original' }], materials: [], createdAt: 1, updatedAt: 2 } });
    render(<MemoryRouter initialEntries={['/t/thread-legacy']}><LocaleProvider>
      <Routes><Route path="/t/:taskId" element={<ChatShell />} /></Routes>
    </LocaleProvider></MemoryRouter>);
    expect(await screen.findByText(/唯一同标题的成功历史记录（task_old）/)).toBeInTheDocument();
    expect(await screen.findByText(/真实项目已经创建 proj-original/)).toBeInTheDocument();
    expect(mockSubmitUserTask).not.toHaveBeenCalled();
  });
  it('shows an explicit notice instead of silently opening an empty missing history', async () => {
    mockGetThread.mockResolvedValue({ id: 'thread-missing', title: '历史项目会话', status: 'idle',
      mode: 'work', createdAt: 1, updatedAt: 2, currentTaskId: 'task_missing', taskIds: ['task_missing'] });
    mockRecoverTask.mockRejectedValue(new Error('task not found: task_missing'));
    render(<MemoryRouter initialEntries={['/t/thread-missing']}><LocaleProvider>
      <Routes><Route path="/t/:taskId" element={<ChatShell />} /></Routes>
    </LocaleProvider></MemoryRouter>);
    const notice = await screen.findByRole('alert');
    expect(notice).toHaveTextContent('暂时无法打开此对话');
    expect(notice).toHaveTextContent('请重新加载，或返回任务列表后再打开。');
    expect(screen.getByRole('button', { name: '重新加载对话' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '返回任务列表' })).toBeInTheDocument();
    expect(mockSubmitUserTask).not.toHaveBeenCalled();
  });

  it('hides the Goal task panel while Artifact canvas owns the right side and restores it after close', async () => {
    window.xiaokDesktop = {
      getGoal: vi.fn().mockResolvedValue({
        activation: 'disarmed',
        state: {
          goalId: 'goal-artifact', sessionId: 'thread-goal-artifact', revision: 1, epoch: 1,
          objective: '生成并核对复杂报告', expectedEvidenceKinds: ['file_artifact'], status: 'completed',
          turnsUsed: 2, tokensUsed: 128465, activeWallClockMs: 1000,
          budgetLimits: { turnLimit: 12 }, consecutiveBlockedTurns: 0,
          terminalReason: 'verified_complete', createdAt: 1, updatedAt: 2,
        },
      }),
      onGoalChanged: vi.fn(() => () => {}),
      onGoalTaskPrepared: vi.fn(() => () => {}),
    } as unknown as typeof window.xiaokDesktop;
    _resetDesktopApiCache();
    mockGetThread.mockResolvedValue({
      id: 'thread-goal-artifact', title: 'Goal artifact', status: 'idle', mode: 'work',
      createdAt: 1, updatedAt: 2, starred: false, gtdBucket: 'inbox', pinnedAt: null,
      currentTaskId: null, taskIds: [],
    });

    render(
      <MemoryRouter initialEntries={['/t/thread-goal-artifact']}>
        <LocaleProvider>
          <Routes><Route path="/t/:taskId" element={<ChatShell />} /></Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    expect(await screen.findByTestId('task-panel')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'open-canvas' }));
    expect(await screen.findByTestId('canvas-panel')).toBeInTheDocument();
    // The unified surface keeps inactive view drafts mounted but inaccessible.
    expect(screen.getByTestId('task-panel')).not.toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'close-canvas' }));
    expect(await screen.findByTestId('task-panel')).toBeInTheDocument();
    expect(screen.queryByTestId('canvas-panel')).not.toBeInTheDocument();
  });

  it('clears local streaming state after Goal pause succeeds', async () => {
    const pauseGoal = vi.fn(async () => {
      mockRecoverTask.mockResolvedValue({ snapshot: { taskId: 'task-goal-pause', sessionId: 'session-goal-pause', status: 'cancelled',
        prompt: '等待用户证据', materials: [], events: [], createdAt: 1, updatedAt: 3 } });
      return { threadId: 'thread-goal-pause', status: 'paused', revision: 2 };
    });
    window.xiaokDesktop = {
      getGoal: vi.fn().mockResolvedValueOnce({
        activation: 'armed',
        state: {
          goalId: 'goal-pause', sessionId: 'thread-goal-pause', revision: 1, epoch: 1,
          objective: '等待用户证据', expectedEvidenceKinds: ['answer'], status: 'active',
          turnsUsed: 0, tokensUsed: 0, activeWallClockMs: 0,
          budgetLimits: { turnLimit: 5 }, consecutiveBlockedTurns: 0,
          createdAt: 1, updatedAt: 1,
        },
      }).mockRejectedValue(new Error('goal_content_unavailable')),
      pauseGoal,
      onGoalChanged: vi.fn(() => () => {}),
      onGoalTaskPrepared: vi.fn(() => () => {}),
    } as unknown as typeof window.xiaokDesktop;
    _resetDesktopApiCache();
    mockGetThread.mockResolvedValue({
      id: 'thread-goal-pause', title: 'Goal pause', status: 'idle', mode: 'work',
      createdAt: 1, updatedAt: 1, starred: false, gtdBucket: 'inbox', pinnedAt: null,
      currentTaskId: 'task-goal-pause', taskIds: ['task-goal-pause'],
    });
    mockRecoverTask.mockResolvedValue({
      snapshot: {
        taskId: 'task-goal-pause', sessionId: 'session-goal-pause', status: 'running',
        prompt: '等待用户证据', materials: [], events: [
          { type: 'assistant_delta', delta: '仍在运行' },
        ], createdAt: 1, updatedAt: 2,
      },
    });

    render(
      <MemoryRouter initialEntries={['/t/thread-goal-pause']}>
        <LocaleProvider>
          <Routes><Route path="/t/:taskId" element={<ChatShell />} /></Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => expect(screen.getByTestId('chat-status')).toHaveTextContent('running'));
    // Goal projection loads independently of recovered task streaming state.
    const pauseButton = await within(screen.getByTestId('task-panel')).findByRole('button', { name: '暂停' });
    fireEvent.click(pauseButton);
    await waitFor(() => expect(pauseGoal).toHaveBeenCalledWith('thread-goal-pause'));
    await waitFor(() => expect(screen.getByTestId('chat-status')).toHaveTextContent('idle'));
  });

  it('loads draftPrompt into the chat input without creating a task', async () => {
    mockGetThread.mockResolvedValue({
      id: 'thread-draft',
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

    render(
      <MemoryRouter initialEntries={[{
        pathname: '/t/thread-draft',
        state: { draftPrompt: '请诊断外贸趋势分析，并在安全时调用 continue_project。' },
      }]}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByLabelText('chat-input')).toHaveValue('请诊断外贸趋势分析，并在安全时调用 continue_project。');
    });
    expect(mockGetThread).toHaveBeenCalledWith('thread-draft');
  });

  it('shows the selected file name on the initial user message from WelcomePage', async () => {
    mockGetThread.mockResolvedValue({
      id: 'thread-file-visible',
      title: '做对抗性评审',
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

    render(
      <MemoryRouter initialEntries={[{
        pathname: '/t/thread-file-visible',
        state: {
          initialPrompt: '做对抗性评审',
          initialFiles: [{ filePath: 'D:\\reports\\board-review.docx', name: 'board-review.docx' }],
        },
      }]}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('chat-messages')).toHaveTextContent('做对抗性评审');
      expect(screen.getByTestId('chat-messages')).toHaveTextContent('附件: board-review.docx');
    });
  });

  it('hides scheduled task system prompt lines and shows a light execution-time notice', async () => {
    mockGetThread.mockResolvedValue({
      id: 'thread-scheduled',
      title: 'AI日报',
      status: 'idle',
      mode: 'work',
      createdAt: 1779000000000,
      updatedAt: 1779000000000,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: 'task-scheduled-ai-daily',
      taskIds: ['task-scheduled-ai-daily'],
    });
    mockRecoverTask.mockResolvedValue({
      snapshot: {
        taskId: 'task-scheduled-ai-daily',
        sessionId: 'sess-scheduled-ai-daily',
        status: 'completed',
        prompt: [
          '[SYSTEM: 这是用户设置的自动定时任务，请给出友好简洁的回复。]',
          '[SYSTEM: scheduled_task_id=scheduled-ai-daily; timed_action_id=scheduled-ai-daily; timed_action_title=AI日报]',
          '[SYSTEM: scheduled_due_at=2026-06-16T00:00:00.000Z; claimed_at=2026-06-16T00:00:19.948Z; overdue_ms=19948]',
          '[SYSTEM: 如果本次任务的停止条件已经满足，必须调用 scheduled_task_cancel 取消 scheduled_task_id；agent 创建的 interval 临时任务会被删除，避免继续执行。]',
          '',
          '给我当天的AI日报',
          '',
          '[SYSTEM: 本次自动任务唯一正确的 scheduled_task_id 是 scheduled-ai-daily。如果用户 prompt 中出现其他 scheduled_task_id，必须忽略其他 ID；停止条件满足时调用 scheduled_task_cancel(task_id="scheduled-ai-daily")，Xiaok 会删除该临时任务。]',
        ].join('\n'),
        materials: [],
        events: [{ type: 'result', result: { summary: '已生成日报', artifacts: [] } }],
        result: { summary: '已生成日报', artifacts: [] },
        createdAt: 1781568019950,
        updatedAt: 1781568040864,
      },
    });

    render(
      <MemoryRouter initialEntries={['/t/thread-scheduled']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('chat-messages')).toHaveTextContent('给我当天的AI日报');
    });
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('定时任务「AI日报」');
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('计划执行');
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('实际执行');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('scheduled_task_id');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('timed_action_id');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('停止条件已经满足');
  });

  it('drains a queued prompt after the running task completes', async () => {
    let subscribedHandler: ((event: { type: string; result?: { summary: string; artifacts: unknown[] } }) => void) | null = null;
    mockGetThread.mockResolvedValue({
      id: 'thread-queued',
      title: 'Queued prompt thread',
      status: 'running',
      mode: 'work',
      createdAt: 1779000000000,
      updatedAt: 1779000000000,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: 'task-running',
      taskIds: ['task-running'],
    });
    mockRecoverTask.mockResolvedValue({
      snapshot: {
        taskId: 'task-running',
        sessionId: 'sess-running',
        status: 'running',
        prompt: '第一条输入',
        materials: [],
        events: [{ type: 'task_started', taskId: 'task-running' }],
        createdAt: 1,
        updatedAt: 1,
      },
    });
    mockSubscribeTask.mockImplementation((_taskId, handler) => {
      subscribedHandler = handler as typeof subscribedHandler;
      return () => {};
    });
    mockSubmitUserTask.mockResolvedValue({ taskId: 'task-second' });
    mockUpdateThreadTaskId.mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={['/t/thread-queued']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('chat-status')).toHaveTextContent('running');
      expect(mockSubscribeTask).toHaveBeenCalledWith('task-running', expect.any(Function), expect.anything());
    });

    fireEvent.click(screen.getByRole('button', { name: 'queue-second' }));

    await waitFor(() => {
      expect(screen.getByTestId('queued-text')).toHaveTextContent('第二条输入');
    });

    act(() => {
      subscribedHandler?.({ type: 'result', result: { summary: '第一条完成', artifacts: [] } });
    });

    await waitFor(() => {
      expect(mockSubmitUserTask).toHaveBeenCalledWith({action:'submit_new',gestureId:expect.any(String),input:{kind:'materials',
        prompt: '第二条输入',
        materials: [],
        context: { threadId: 'thread-queued', taskIds: ['task-running'] },
      }});
    });
    expect(mockUpdateThreadTaskId).toHaveBeenCalledWith('thread-queued', 'task-second');
  });

  it('submits existing thread task ids as context when continuing a thread', async () => {
    mockGetThread.mockResolvedValue({
      id: 'thread-existing',
      title: 'Existing thread',
      status: 'idle',
      mode: 'work',
      createdAt: 1779000000000,
      updatedAt: 1779000000000,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: 'task-old',
      taskIds: ['task-old'],
    });
    mockRecoverTask.mockResolvedValue({
      snapshot: {
        taskId: 'task-old',
        sessionId: 'sess-old',
        status: 'completed',
        prompt: '上一轮输入',
        materials: [],
        events: [{ type: 'result', result: { summary: '上一轮完成', artifacts: [] } }],
        result: { summary: '上一轮完成', artifacts: [] },
        createdAt: 1,
        updatedAt: 1,
      },
    });
    mockSubmitUserTask.mockResolvedValue({ taskId: 'task-new' });
    mockUpdateThreadTaskId.mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={['/t/thread-existing']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('chat-status')).toHaveTextContent('idle');
    });

    await clickWhenComposable('submit-now');

    await waitFor(() => {
      expect(mockSubmitUserTask).toHaveBeenCalledWith({action:'submit_new',gestureId:expect.any(String),input:{kind:'materials',
        prompt: '触发提交',
        materials: [],
        context: { threadId: 'thread-existing', taskIds: ['task-old'] },
      }});
    });
    expect(mockUpdateThreadTaskId).toHaveBeenCalledWith('thread-existing', 'task-new');
  });

  it('submits existing thread task ids as context when continuing with files', async () => {
    mockGetThread.mockResolvedValue({
      id: 'thread-files',
      title: 'Existing thread with files',
      status: 'idle',
      mode: 'work',
      createdAt: 1779000000000,
      updatedAt: 1779000000000,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: 'task-old',
      taskIds: ['task-old'],
    });
    mockRecoverTask.mockResolvedValue({
      snapshot: {
        taskId: 'task-old',
        sessionId: 'sess-old',
        status: 'completed',
        prompt: '上一轮输入',
        materials: [],
        events: [{ type: 'result', result: { summary: '上一轮完成', artifacts: [] } }],
        result: { summary: '上一轮完成', artifacts: [] },
        createdAt: 1,
        updatedAt: 1,
      },
    });
    mockSubmitUserTask.mockResolvedValue({ taskId: 'task-file-new' });
    mockUpdateThreadTaskId.mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={['/t/thread-files']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('chat-status')).toHaveTextContent('idle');
    });

    await clickWhenComposable('submit-files');

    await waitFor(() => {
      expect(mockSubmitUserTask).toHaveBeenCalledWith({action:'submit_new',gestureId:expect.any(String),input:{kind:'files',
        prompt: '带附件提交',
        filePaths: ['/tmp/context.md'],
        context: { threadId: 'thread-files', taskIds: ['task-old'] },
      }});
    });
    expect(mockUpdateThreadTaskId).toHaveBeenCalledWith('thread-files', 'task-file-new');
  });

  it('does not carry previous generated files into the next running turn', async () => {
    mockGetThread.mockResolvedValue({
      id: 'thread-artifact-scope',
      title: 'Existing thread with generated file',
      status: 'idle',
      mode: 'work',
      createdAt: 1779000000000,
      updatedAt: 1779000000000,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: 'task-old',
      taskIds: ['task-old'],
    });
    mockRecoverTask.mockResolvedValue({
      snapshot: {
        taskId: 'task-old',
        sessionId: 'sess-old',
        status: 'completed',
        prompt: '第一轮输入',
        materials: [],
        events: [
          { type: 'task_started', taskId: 'task-old' },
          {
            type: 'canvas_tool_call',
            toolName: 'Write',
            input: { file_path: '/tmp/old-turn.md' },
            toolUseId: 'tool-old-write',
            eventId: 'event-old-write',
          },
          {
            type: 'canvas_tool_result',
            toolName: 'Write',
            toolUseId: 'tool-old-write',
            ok: true,
            response: 'ok',
            eventId: 'event-old-write-result',
          },
          { type: 'result', result: { summary: '第一轮完成', artifacts: [] } },
        ],
        result: { summary: '第一轮完成', artifacts: [] },
        createdAt: 1,
        updatedAt: 1,
      },
    });
    mockSubmitUserTask.mockResolvedValue({ taskId: 'task-new' });
    mockUpdateThreadTaskId.mockResolvedValue(undefined);

    render(
      <MemoryRouter initialEntries={['/t/thread-artifact-scope']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('chat-messages')).toHaveTextContent('old-turn.md');
    });

    await clickWhenComposable('submit-now');

    await waitFor(() => {
      expect(mockSubmitUserTask).toHaveBeenCalledWith({action:'submit_new',gestureId:expect.any(String),input:{kind:'materials',
        prompt: '触发提交',
        materials: [],
        context: { threadId: 'thread-artifact-scope', taskIds: ['task-old'] },
      }});
    });
    expect(screen.getByTestId('chat-status')).toHaveTextContent('running');
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('old-turn.md');
    expect(screen.getByTestId('generated-files')).not.toHaveTextContent('old-turn.md');
  });

  it('shows only files generated by the current running turn', async () => {
    let subscribedHandler: ((event: { type: string; [key: string]: unknown }) => void) | null = null;
    mockGetThread.mockResolvedValue({
      id: 'thread-current-file',
      title: 'Existing thread with current generated file',
      status: 'idle',
      mode: 'work',
      createdAt: 1779000000000,
      updatedAt: 1779000000000,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: 'task-old',
      taskIds: ['task-old'],
    });
    mockRecoverTask.mockResolvedValue({
      snapshot: {
        taskId: 'task-old',
        sessionId: 'sess-old',
        status: 'completed',
        prompt: '第一轮输入',
        materials: [],
        events: [
          { type: 'task_started', taskId: 'task-old' },
          {
            type: 'canvas_tool_call',
            toolName: 'Write',
            input: { file_path: '/tmp/old-turn.md' },
            toolUseId: 'tool-old-write',
            eventId: 'event-old-write',
          },
          { type: 'result', result: { summary: '第一轮完成', artifacts: [] } },
        ],
        result: { summary: '第一轮完成', artifacts: [] },
        createdAt: 1,
        updatedAt: 1,
      },
    });
    mockSubmitUserTask.mockResolvedValue({ taskId: 'task-new' });
    mockUpdateThreadTaskId.mockResolvedValue(undefined);
    mockSubscribeTask.mockImplementation((_taskId, handler) => {
      subscribedHandler = handler as typeof subscribedHandler;
      return () => {};
    });

    render(
      <MemoryRouter initialEntries={['/t/thread-current-file']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('chat-messages')).toHaveTextContent('old-turn.md');
    });

    await clickWhenComposable('submit-now');

    await waitFor(() => {
      expect(mockSubscribeTask).toHaveBeenCalledWith('task-new', expect.any(Function));
    });

    act(() => {
      subscribedHandler?.({
        type: 'canvas_tool_call',
        toolName: 'Write',
        input: { file_path: '/tmp/current-turn.pdf' },
        toolUseId: 'tool-current-write',
        eventId: 'event-current-write',
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId('generated-files')).toHaveTextContent('current-turn.pdf');
    });
    expect(screen.getByTestId('generated-files')).not.toHaveTextContent('old-turn.md');
  });

  it('replays A2UI artifacts recorded before a result even when the final result has no artifacts', async () => {
    mockGetThread.mockResolvedValue({
      id: 'thread-a2ui-replay',
      title: 'A2UI replay',
      status: 'idle',
      mode: 'work',
      createdAt: 1779000000000,
      updatedAt: 1779000000000,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: 'task-a2ui',
      taskIds: ['task-a2ui'],
    });
    mockRecoverTask.mockResolvedValue({
      snapshot: {
        taskId: 'task-a2ui',
        sessionId: 'sess-a2ui',
        status: 'completed',
        prompt: '生成 A2UI 看板',
        materials: [],
        events: [
          { type: 'task_started', taskId: 'task-a2ui' },
          {
            type: 'artifact_recorded',
            artifactId: 'artifact-a2ui',
            kind: 'a2ui',
            label: 'ops.a2ui.json',
            filePath: '/tmp/ops.a2ui.json',
            previewAvailable: true,
            turnId: 'turn-a2ui',
            creator: `tool:${DASHBOARD_TOOL_NAME}`,
            mimeType: 'application/vnd.xiaok.a2ui+json',
          },
          { type: 'result', result: { summary: '已生成 A2UI 看板', artifacts: [] } },
        ],
        result: { summary: '已生成 A2UI 看板', artifacts: [] },
        createdAt: 1,
        updatedAt: 1,
      },
    });

    render(
      <MemoryRouter initialEntries={['/t/thread-a2ui-replay']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('chat-messages')).toHaveTextContent('a2ui:ops.a2ui.json:application/vnd.xiaok.a2ui+json');
    });
  });

  it('merges live A2UI artifact_recorded events into an empty final result', async () => {
    let subscribedHandler: ((event: { type: string; [key: string]: unknown }) => void) | null = null;
    mockGetThread.mockResolvedValue({
      id: 'thread-a2ui-live',
      title: 'A2UI live',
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
    mockSubmitUserTask.mockResolvedValue({ taskId: 'task-a2ui-live' });
    mockUpdateThreadTaskId.mockResolvedValue(undefined);
    mockUpdateThreadTitle.mockResolvedValue(undefined);
    mockSubscribeTask.mockImplementation((_taskId, handler) => {
      subscribedHandler = handler as typeof subscribedHandler;
      return () => {};
    });

    render(
      <MemoryRouter initialEntries={['/t/thread-a2ui-live']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await clickWhenComposable('submit-now');

    await waitFor(() => {
      expect(mockSubscribeTask).toHaveBeenCalledWith('task-a2ui-live', expect.any(Function));
    });

    act(() => {
      subscribedHandler?.({
        type: 'artifact_recorded',
        artifactId: 'artifact-a2ui-live',
        kind: 'a2ui',
        label: 'live.a2ui.json',
        filePath: '/tmp/live.a2ui.json',
        previewAvailable: true,
        turnId: 'turn-a2ui-live',
        creator: `tool:${DASHBOARD_TOOL_NAME}`,
        mimeType: 'application/vnd.xiaok.a2ui+json',
      });
      subscribedHandler?.({
        type: 'result',
        result: { summary: '已生成 live A2UI', artifacts: [] },
      });
    });

    await waitFor(() => {
      expect(screen.getByTestId('current-result-artifacts')).toHaveTextContent('a2ui:live.a2ui.json:application/vnd.xiaok.a2ui+json');
    });
  });

  it('restores a stored project-help draft when sidebar navigation has no route state', async () => {
    window.localStorage.setItem('xiaok.threadDraft.thread-help', JSON.stringify({
      threadId: 'thread-help',
      projectId: 'proj-1',
      projectName: '外贸趋势分析',
      draftPrompt: '请帮我诊断并推进外贸趋势分析。',
    }));
    mockGetThread.mockResolvedValue({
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

    render(
      <MemoryRouter initialEntries={['/t/thread-help']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByLabelText('chat-input')).toHaveValue('请帮我诊断并推进外贸趋势分析。');
    });
  });

  it('migrates a matching legacy swarm context draft for an empty project-help thread', async () => {
    window.sessionStorage.setItem('xiaok.swarmContinueContext', JSON.stringify({
      projectId: 'proj-legacy',
      projectName: '外贸趋势分析',
      draftPrompt: '请帮我诊断这个历史空会话。',
    }));
    mockGetThread.mockResolvedValue({
      id: 'thread-legacy',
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

    render(
      <MemoryRouter initialEntries={['/t/thread-legacy']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByLabelText('chat-input')).toHaveValue('请帮我诊断这个历史空会话。');
    });
    const stored = JSON.parse(window.localStorage.getItem('xiaok.threadDraft.thread-legacy') || '{}');
    expect(stored.threadId).toBe('thread-legacy');
    expect(stored.projectId).toBe('proj-legacy');
    expect(stored.draftPrompt).toBe('请帮我诊断这个历史空会话。');
  });

  it('sanitizes provider authentication errors before rendering submit failures', async () => {
    mockGetThread.mockResolvedValue({
      id: 'thread-auth-error',
      title: 'Auth error thread',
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
    mockUpdateThreadTitle.mockResolvedValue(undefined);
    mockSubmitUserTask.mockRejectedValue(new Error('Error: 401 {"error":{"type":"authentication_error","message":"The API Key appears to be invalid or may have expired. Please verify your credentials and try again."},"type":"error"}'));

    render(
      <MemoryRouter initialEntries={['/t/thread-auth-error']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('chat-status')).toHaveTextContent('idle');
    });

    await clickWhenComposable('submit-now');

    await waitFor(() => {
      expect(screen.getByText(/API Key 无效或已过期/)).toBeInTheDocument();
    });
    expect(screen.queryByText(/authentication_error/)).not.toBeInTheDocument();
    expect(screen.queryByText(/The API Key appears/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Failed:/)).not.toBeInTheDocument();
  });
  it.each([false,true])('keeps legacy refusal visible without a Goal panel and allows an empty unclaimed draft (legacy=%s)',async legacy=>{
    mockGetThread.mockResolvedValue({id:'thread-unclaimed',title:'Legacy fixture',status:'idle',mode:'work',createdAt:1,updatedAt:2,starred:false,gtdBucket:'inbox',pinnedAt:null,currentTaskId:legacy?'task_legacy':null,taskIds:legacy?['task_legacy']:[],coverage:'unclaimed'});
    mockRecoverTask.mockResolvedValue({snapshot:{taskId:'task_legacy',sessionId:'legacy_epoch',prompt:'old',status:'completed',materials:[],events:[],createdAt:1,updatedAt:2}});
    mockSubmitUserTask.mockRejectedValue(Error('new_task_submission_reached'));
    render(<MemoryRouter initialEntries={['/t/thread-unclaimed']}><LocaleProvider><Routes><Route path="/t/:taskId" element={<ChatShell/>}/></Routes></LocaleProvider></MemoryRouter>);
    await clickWhenComposable('submit-now');
    if(legacy){expect(await screen.findByRole('alert')).toHaveTextContent('请先核验');expect(mockSubmitUserTask).not.toHaveBeenCalled();}
    else await waitFor(()=>expect(mockSubmitUserTask).toHaveBeenCalledOnce());
  });

  it.each(['complete','unclaimed','rejected'] as const)('refreshes first-submit ownership from the actual thread record (%s)', async coverage => {
    const empty={id:'history',title:'new',status:'idle',mode:'work',createdAt:1,updatedAt:2,currentTaskId:null,taskIds:[],coverage:'unclaimed'};
    mockGetThread.mockResolvedValueOnce(empty);
    if(coverage==='rejected')mockGetThread.mockRejectedValue(Error('read_unavailable'));
    else mockGetThread.mockResolvedValue({...empty,coverage,currentTaskId:'task-first',taskIds:['task-first']});
    mockUpdateThreadTaskId.mockResolvedValue(undefined);
    mockSubmitUserTask.mockResolvedValueOnce({taskId:'task-first'}).mockRejectedValue(Error('second_submission_reached'));
    let handler:((event:any)=>void)|undefined;
    mockSubscribeTask.mockImplementation((_id,callback)=>{handler=callback;return()=>{};});
    await act(async () => { renderHistory(); });
    await clickWhenComposable('submit-now');
    await waitFor(()=>expect(mockSubscribeTask).toHaveBeenCalledWith('task-first',expect.any(Function)));
    await waitFor(()=>expect(mockGetThread).toHaveBeenCalledTimes(2));
    act(()=>handler?.({type:'result',result:{summary:'first complete',artifacts:[]}}));
    await waitFor(()=>expect(screen.getByTestId('chat-status')).toHaveTextContent('idle'));
    await clickWhenComposable('submit-now');
    if(coverage==='complete')await waitFor(()=>expect(mockSubmitUserTask).toHaveBeenCalledTimes(2));
    else{expect(await screen.findByRole('alert')).toHaveTextContent('请先核验');expect(mockSubmitUserTask).toHaveBeenCalledOnce();}
  });

  it('discards an ownership refresh after navigating to another thread', async () => {
    const empty={id:'history',title:'new',status:'idle',mode:'work',createdAt:1,updatedAt:2,currentTaskId:null,taskIds:[],coverage:'unclaimed'};
    let finish!:(value:unknown)=>void;
    mockGetThread.mockImplementation(id=>id==='other'?Promise.resolve({...empty,id,coverage:'complete'}):Promise.resolve(empty));
    mockGetThread.mockResolvedValueOnce(empty).mockImplementationOnce(()=>new Promise(resolve=>{finish=resolve;}));
    mockUpdateThreadTaskId.mockResolvedValue(undefined);
    mockSubmitUserTask.mockResolvedValueOnce({taskId:'task-first'}).mockRejectedValue(Error('other_submission_reached'));
    mockSubscribeTask.mockImplementation(()=>()=>{});
    renderHistory();
    await clickWhenComposable('submit-now');
    await waitFor(()=>expect(mockGetThread).toHaveBeenCalledTimes(2));
    fireEvent.click(screen.getByRole('button',{name:'switch conversation'}));
    await waitFor(()=>expect(mockGetThread).toHaveBeenCalledWith('other'));
    await act(async()=>finish({...empty,coverage:'complete',currentTaskId:'task-first',taskIds:['task-first']}));
    await clickWhenComposable('submit-now');
    await waitFor(()=>expect(mockSubmitUserTask).toHaveBeenCalledTimes(2));
    expect(mockSubmitUserTask.mock.calls[1][0].input.context).toEqual({threadId:'other'});
  });

  it('replays persisted quota failures and restores failed status', async () => {
    const failureReason = '429 您已达到每周/每月使用上限，您的限额将在 2026-07-15 14:18:50 重置。';
    mockGetThread.mockResolvedValue({
      id: 'thread-quota-failed',
      title: '找 YC 合伙人的分享内容',
      status: 'idle',
      mode: 'work',
      createdAt: 1784078843232,
      updatedAt: 1784078866125,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: 'task-quota-failed',
      taskIds: ['task-quota-failed'],
    });
    mockRecoverTask.mockResolvedValue({
      snapshot: {
        taskId: 'task-quota-failed',
        sessionId: 'sess-quota-failed',
        status: 'failed',
        prompt: '找YC合伙人diana hu最新的视频的关键内容，how to build an ai native company，详细的内容',
        materials: [],
        events: [
          { type: 'task_started', taskId: 'task-quota-failed' },
          { type: 'assistant_delta', delta: '已找到视频，正在整理。' },
          { type: 'progress', message: '正在整理视频摘要，这条尾部进度不应保留。', stage: 'working', eventId: 'event-trailing-progress' },
          { type: 'error', message: failureReason },
          { type: 'task_terminal', status: 'failed' },
        ],
        createdAt: 1784078843232,
        updatedAt: 1784078866125,
      },
    });

    render(
      <MemoryRouter initialEntries={['/t/thread-quota-failed']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByTestId('chat-status')).toHaveTextContent('failed');
      expect(screen.getByTestId('chat-messages')).toHaveTextContent('额度已达上限');
    });
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('已找到视频，正在整理。');
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('2026-07-15 14:18:50');
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('切换');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('正在整理视频摘要，这条尾部进度不应保留。');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('429');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('每周/每月');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('Error: 429');
    expect(mockSubscribeTask).not.toHaveBeenCalled();
  });

  it.each(['live', 'history'])('shows repetition failure and retained prefix in %s ChatShell', async mode => {
    let handler: ((event: any) => void) | undefined;
    mockGetThread.mockResolvedValue({ id: 'thread-repeat', title: 'Example', status: 'idle', mode: 'work',
      createdAt: 1, updatedAt: 1, starred: false, gtdBucket: 'inbox', pinnedAt: null,
      currentTaskId: mode === 'history' ? 'task-repeat' : null, taskIds: mode === 'history' ? ['task-repeat'] : [] });
    mockRecoverTask.mockResolvedValue({ snapshot: { taskId: 'task-repeat', sessionId: 'session-repeat', status: 'failed',
      prompt: '检查示例状态', materials: [], createdAt: 1, updatedAt: 2,
      events: [{ type: 'assistant_delta', eventId: 'prefix', delta: '保留的执行前缀。' },
        { type: 'error', message: 'MODEL_TEXT_REPETITION_DETECTED' }, { type: 'task_terminal', status: 'failed' }] } });
    mockSubmitUserTask.mockResolvedValue({ taskId: 'task-repeat' });
    mockUpdateThreadTaskId.mockResolvedValue(undefined);
    mockSubscribeTask.mockImplementation((_id, callback) => { handler = callback; return () => {}; });
    render(<MemoryRouter initialEntries={['/t/thread-repeat']}><LocaleProvider><Routes>
      <Route path="/t/:taskId" element={<ChatShell />} />
    </Routes></LocaleProvider></MemoryRouter>);
    if (mode === 'live') {
      await clickWhenComposable('submit-now');
      await waitFor(() => expect(handler).toBeTypeOf('function'));
      act(() => {
        handler?.({ type: 'assistant_delta', eventId: 'prefix', delta: '保留的执行前缀。' });
        handler?.({ type: 'error', message: 'MODEL_TEXT_REPETITION_DETECTED' });
        handler?.({ type: 'task_terminal', status: 'failed' });
      });
    }
    await waitFor(() => expect(screen.getByTestId('chat-status')).toHaveTextContent('failed'));
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('检测到重复输出，已停止');
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('保留的执行前缀。');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('MODEL_TEXT_REPETITION_DETECTED');
  });

  it('shows localized live failures and preserves partial assistant output', async () => {
    let subscribedHandler: ((event: { type: string; delta?: string; message?: string; eventId?: string }) => void) | null = null;
    mockGetThread.mockResolvedValue({
      id: 'thread-live-failed',
      title: 'Live failure',
      status: 'idle',
      mode: 'work',
      createdAt: 1,
      updatedAt: 1,
      starred: false,
      gtdBucket: 'inbox',
      pinnedAt: null,
      currentTaskId: null,
      taskIds: [],
    });
    mockSubmitUserTask.mockResolvedValue({ taskId: 'task-live-failed' });
    mockUpdateThreadTaskId.mockResolvedValue(undefined);
    mockSubscribeTask.mockImplementation((_taskId, handler) => {
      subscribedHandler = handler as typeof subscribedHandler;
      return () => {};
    });

    render(
      <MemoryRouter initialEntries={['/t/thread-live-failed']}>
        <LocaleProvider>
          <Routes>
            <Route path="/t/:taskId" element={<ChatShell />} />
          </Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await clickWhenComposable('submit-now');
    await waitFor(() => {
      expect(mockSubscribeTask).toHaveBeenCalledWith('task-live-failed', expect.any(Function));
    });

    const failureReason = '429 您已达到每周/每月使用上限，您的限额将在 2026-07-15 14:18:50 重置。';
    act(() => {
      subscribedHandler?.({
        type: 'progress',
        message: '正在整理视频摘要，这条 live 进度不应保留。',
        eventId: 'event-live-trailing-progress',
      });
      subscribedHandler?.({ type: 'assistant_delta', delta: '已找到视频，正在整理。' });
      subscribedHandler?.({ type: 'error', message: failureReason });
      subscribedHandler?.({ type: 'error', message: failureReason });
    });

    await waitFor(() => expect(screen.getByTestId('chat-status')).toHaveTextContent('failed'));
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('已找到视频，正在整理。');
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('额度已达上限');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('正在整理视频摘要，这条 live 进度不应保留。');
    expect(screen.getByTestId('chat-messages').textContent?.match(/任务执行失败/g) ?? []).toHaveLength(1);
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('429');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('每周/每月');
    expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('Error: 429');
  });

  it('coalesces rapid assistant deltas while terminal result preserves the complete text', async () => {
    let subscribedHandler: ((event: { type: string; delta?: string; result?: { summary: string; artifacts: [] } }) => void) | null = null;
    let pendingFrame: FrameRequestCallback | null = null;
    const requestFrame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      pendingFrame = callback;
      return 17;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
      pendingFrame = null;
    });
    mockGetThread.mockResolvedValue({
      id: 'thread-stream-coalesce', title: 'Stream', status: 'idle', mode: 'work',
      createdAt: 1, updatedAt: 1, starred: false, gtdBucket: 'inbox', pinnedAt: null,
      currentTaskId: null, taskIds: [],
    });
    mockSubmitUserTask.mockResolvedValue({ taskId: 'task-stream-coalesce' });
    mockUpdateThreadTaskId.mockResolvedValue(undefined);
    mockSubscribeTask.mockImplementation((_taskId, handler) => {
      subscribedHandler = handler as typeof subscribedHandler;
      return () => {};
    });

    render(
      <MemoryRouter initialEntries={['/t/thread-stream-coalesce']}>
        <LocaleProvider>
          <Routes><Route path="/t/:taskId" element={<ChatShell />} /></Routes>
        </LocaleProvider>
      </MemoryRouter>
    );

    await clickWhenComposable('submit-now');
    await waitFor(() => expect(mockSubscribeTask).toHaveBeenCalled());

    act(() => subscribedHandler?.({ type: 'assistant_delta', delta: '第一段' }));
    expect(requestFrame).toHaveBeenCalledTimes(1);
    act(() => pendingFrame?.(performance.now()));
    expect(screen.getByTestId('streaming-text')).toHaveTextContent('第一段');

    act(() => {
      subscribedHandler?.({ type: 'assistant_delta', delta: '第二段' });
      subscribedHandler?.({ type: 'assistant_delta', delta: '第三段' });
    });
    expect(requestFrame).toHaveBeenCalledTimes(1);

    act(() => subscribedHandler?.({
      type: 'result',
      result: { summary: 'fallback', artifacts: [] },
    }));
    expect(screen.getByTestId('streaming-text')).toBeEmptyDOMElement();
    expect(screen.getByTestId('chat-messages')).toHaveTextContent('第一段第二段第三段');
  });
});

it('recovers a blocked assistant submission into a new protected conversation with an unsent draft', async () => {
  mockGetThread.mockImplementation(async id => id === ASSISTANT_CHAT_THREAD
    ? { id, title: 'Assistant', status: 'idle', mode: 'work', createdAt: 1, updatedAt: 1, currentTaskId: null, taskIds: [] }
    : null);
  mockSubmitUserTask.mockRejectedValue(new Error("Error invoking remote method 'desktop:submitUserTask': Error: blocked_unsettled"));
  function Destination() {
    const { taskId } = useParams();
    const { state } = useLocation();
    return <output data-testid="destination">{JSON.stringify({ taskId, ...state })}</output>;
  }
  render(<MemoryRouter initialEntries={['/assistant']}><LocaleProvider><Routes>
    <Route path="/assistant" element={<ChatShell threadId={ASSISTANT_CHAT_THREAD} hideObservationControls />} />
    <Route path="/t/:taskId" element={<Destination />} />
  </Routes></LocaleProvider></MemoryRouter>);

  await clickWhenComposable('submit-now');
  const recover = await screen.findByRole('button', { name: 'recover-assistant' });
  expect(screen.getByTestId('chat-messages')).not.toHaveTextContent('触发提交');
  expect(mockUpdateThreadTaskId).not.toHaveBeenCalled();
  fireEvent.click(recover);
  const destination = JSON.parse((await screen.findByTestId('destination')).textContent!);
  expect(destination.taskId).not.toBe(ASSISTANT_CHAT_THREAD);
  expect(isAssistantThread(destination.taskId)).toBe(true);
  expect(destination).toMatchObject({
    assistantRecoveryDraft: true,
    draftPrompt: '更正稿',
    initialFiles: [{ filePath: '/tmp/context.md', name: 'context.md' }],
  });
  expect(mockSubmitUserTask).toHaveBeenCalledTimes(1);
});

it('does not offer recovery when the task was created before a later UI error', async () => {
  mockGetThread.mockResolvedValue({ id: ASSISTANT_CHAT_THREAD, title: 'Assistant', status: 'idle', mode: 'work', createdAt: 1, updatedAt: 1, currentTaskId: null, taskIds: [] });
  mockSubmitUserTask.mockResolvedValue({ taskId: 'task_created' });
  mockUpdateThreadTaskId.mockRejectedValueOnce(new Error('blocked_unsettled'));
  render(<MemoryRouter initialEntries={['/assistant']}><LocaleProvider>
    <ChatShell threadId={ASSISTANT_CHAT_THREAD} hideObservationControls />
  </LocaleProvider></MemoryRouter>);
  await clickWhenComposable('submit-now');
  await waitFor(() => expect(screen.getByTestId('chat-messages')).toHaveTextContent('blocked_unsettled'));
  expect(screen.queryByRole('button', { name: 'recover-assistant' })).toBeNull();
  expect(mockSubmitUserTask).toHaveBeenCalledTimes(1);
});

it('uses the explicit assistant thread on /assistant and applies draft requests without recovering again or starting execution', async () => {
 mockSubmitUserTask.mockResolvedValue({taskId:'task-assistant-first'});mockUpdateThreadTaskId.mockResolvedValue(undefined);
 let next!:(event:unknown)=>void;mockSubscribeTask.mockImplementation((_id,handler)=>{next=handler;return ()=>{};});
 mockGetThread.mockResolvedValue({id:'assistant-dedicated',title:'Assistant',status:'idle',mode:'work',createdAt:1,updatedAt:1,currentTaskId:null,taskIds:[]});
 const ui=(draftRequest?:{id:number;text:string})=><MemoryRouter initialEntries={['/assistant']}><LocaleProvider><ChatShell threadId="assistant-dedicated" draftRequest={draftRequest} /></LocaleProvider></MemoryRouter>;
 const view=render(ui()); await screen.findByLabelText('chat-input'); expect(mockGetThread).toHaveBeenCalledWith('assistant-dedicated');
 const reads=mockGetThread.mock.calls.length;view.rerender(ui({id:1,text:'请继续跟进日程'}));await waitFor(()=>expect(screen.getByLabelText('chat-input')).toHaveValue('请继续跟进日程'));
 expect(mockGetThread).toHaveBeenCalledTimes(reads);expect(mockSubmitUserTask).not.toHaveBeenCalled();
 await clickWhenComposable('submit-now');await waitFor(()=>expect(mockSubmitUserTask).toHaveBeenCalledWith(expect.objectContaining({action:'submit_new',gestureId:expect.any(String),input:expect.objectContaining({context:{threadId:'assistant-dedicated'}})})));
 expect(mockUpdateThreadTaskId).toHaveBeenCalledWith('assistant-dedicated','task-assistant-first');
 await waitFor(()=>expect(next).toBeTypeOf('function'));
 await act(async()=>next({type:'result',result:{summary:'第一条回复',artifacts:[]}}));
 mockSubmitUserTask.mockResolvedValue({taskId:'task-assistant-followup'});await clickWhenComposable('submit-now');
 await waitFor(()=>expect(mockSubmitUserTask).toHaveBeenLastCalledWith(expect.objectContaining({action:'submit_new',gestureId:expect.any(String),input:expect.objectContaining({context:{threadId:'assistant-dedicated',taskIds:['task-assistant-first']}})})));
});

const nativeWaitingQuestion=(questionId:string)=>({type:'needs_user',question:{questionId,taskId:'task_codex_wait',kind:'assumption_approval',prompt:questionId,choices:[{id:'approve',label:'Allow'},{id:'deny',label:'Deny'}],owner:{schemaVersion:1,kind:'codex_native_approval',taskSessionId:'native-wait-session',nativeIncarnation:'11111111-1111-4111-8111-111111111111',nativeSessionId:'22222222-2222-4222-8222-222222222222',nativeThreadId:'native-thread',nativeTurnId:'native-turn',nativeTurnGeneration:1,approvalToken:questionId,requestDigest:'a'.repeat(64)}}});
function mountNativeWaiting(events:unknown[]=[]){
 mockGetThread.mockResolvedValue({id:'thread-native-wait',title:'Native wait',status:'running',mode:'work',createdAt:1,updatedAt:2,currentTaskId:'task_codex_wait',taskIds:['task_codex_wait']});
 mockRecoverTask.mockResolvedValue({snapshot:{taskId:'task_codex_wait',sessionId:'native-wait-session',status:'running',prompt:'Original native task',materials:[],events,createdAt:1,updatedAt:2}});
 let handler:((event:any)=>void)|undefined;mockSubscribeTask.mockImplementation((_id,next)=>{handler=next;return()=>{};});
 const view=render(<MemoryRouter initialEntries={['/t/thread-native-wait']}><LocaleProvider><Routes><Route path="/t/:taskId" element={<ChatShell/>}/></Routes></LocaleProvider></MemoryRouter>);
 return{view,handler:()=>handler};
}
it.each(['A','B'])('retains actual Native waiting state and the remaining fallback when %s resolves first',async first=>{
 const f=mountNativeWaiting();await waitFor(()=>expect(f.handler()).toBeTypeOf('function'));
 await act(async()=>{f.handler()!(nativeWaitingQuestion('A'));f.handler()!(nativeWaitingQuestion('B'));});expect(screen.getByTestId('chat-status')).toHaveTextContent('waiting_user');
 const remaining=first==='A'?'B':'A';await act(async()=>{f.handler()!({type:'question_resolved',questionId:first});});expect(screen.getByTestId('chat-status')).toHaveTextContent('waiting_user');expect(screen.getByTestId('current-question')).toHaveTextContent(remaining);
 await act(async()=>{f.handler()!({type:'progress',message:'Other independent progress',eventId:'still-pending'});f.handler()!({type:'assistant_delta',delta:'Partial message',eventId:'partial'});});expect(screen.getByTestId('chat-status')).toHaveTextContent('waiting_user');
 await act(async()=>{f.handler()!({type:'question_resolved',questionId:remaining});});expect(screen.getByTestId('chat-status')).toHaveTextContent('running');expect(screen.getByTestId('current-question')).toBeEmptyDOMElement();
 await act(async()=>{f.handler()!({type:'task_terminal',status:'completed'});f.handler()!(nativeWaitingQuestion('late'));});expect(screen.getByTestId('chat-status')).toHaveTextContent('completed');expect(screen.getByTestId('current-question')).toBeEmptyDOMElement();
});
it('rebuilds pending Native questions from the latest live snapshot despite its coarse running status',async()=>{
 const f=mountNativeWaiting([nativeWaitingQuestion('A'),nativeWaitingQuestion('B'),{type:'question_resolved',questionId:'B'}]);await waitFor(()=>expect(f.handler()).toBeTypeOf('function'));
 expect(screen.getByTestId('chat-status')).toHaveTextContent('waiting_user');expect(screen.getByTestId('current-question')).toHaveTextContent('A');await act(async()=>{f.handler()!({type:'question_resolved',questionId:'A'});});expect(screen.getByTestId('chat-status')).toHaveTextContent('running');expect(screen.getByTestId('current-question')).toBeEmptyDOMElement();
});

it('an old Native answer ACK cannot clear the different question retained by later actual stream events',async()=>{
 const f=mountNativeWaiting();await waitFor(()=>expect(f.handler()).toBeTypeOf('function'));let resolve!:()=>void;mockAnswerQuestion.mockReturnValue(new Promise<void>(yes=>{resolve=yes;}));
 await act(async()=>{f.handler()!(nativeWaitingQuestion('A'));});fireEvent.click(screen.getByText('answer-current'));expect(mockAnswerQuestion).toHaveBeenCalledWith({taskId:'task_codex_wait',answer:{questionId:'A',type:'choice',choiceId:'approve'}});
 await act(async()=>{f.handler()!({type:'question_resolved',questionId:'A'});f.handler()!(nativeWaitingQuestion('B'));});expect(screen.getByTestId('chat-status')).toHaveTextContent('waiting_user');
 await act(async()=>{resolve();});expect(screen.getByTestId('chat-status')).toHaveTextContent('waiting_user');expect(screen.getByTestId('current-question')).toHaveTextContent('B');
});
it('a delayed Native answer ACK cannot cross a newer original Native turn namespace',async()=>{
 const f=mountNativeWaiting();await waitFor(()=>expect(f.handler()).toBeTypeOf('function'));let resolve!:()=>void;mockAnswerQuestion.mockReturnValue(new Promise<void>(yes=>{resolve=yes;}));await act(async()=>{f.handler()!(nativeWaitingQuestion('A'));});fireEvent.click(screen.getByText('answer-current'));
 const next=nativeWaitingQuestion('C');next.question.owner.nativeTurnId='new-native-turn';next.question.owner.nativeTurnGeneration=2;await act(async()=>{f.handler()!(next);f.handler()!({type:'question_resolved',questionId:'not-this-source-token'});});await act(async()=>{resolve();});expect(screen.getByTestId('chat-status')).toHaveTextContent('waiting_user');expect(screen.getByTestId('current-question')).toHaveTextContent('C');
 await act(async()=>{f.handler()!({type:'question_resolved',questionId:'C'});});expect(screen.getByTestId('chat-status')).toHaveTextContent('running');expect(screen.getByTestId('current-question')).toBeEmptyDOMElement();
});
it('a retained terminal snapshot never revives its old Native question events',async()=>{
 mockGetThread.mockResolvedValue({id:'thread-native-terminal',title:'Done native',status:'idle',mode:'work',createdAt:1,updatedAt:2,currentTaskId:'task_codex_wait',taskIds:['task_codex_wait']});mockRecoverTask.mockResolvedValue({snapshot:{taskId:'task_codex_wait',sessionId:'native-wait-session',status:'completed',prompt:'Original task',materials:[],events:[nativeWaitingQuestion('A')],createdAt:1,updatedAt:2}});
 render(<MemoryRouter initialEntries={['/t/thread-native-terminal']}><LocaleProvider><Routes><Route path="/t/:taskId" element={<ChatShell/>}/></Routes></LocaleProvider></MemoryRouter>);await screen.findByText('Original task');expect(screen.getByTestId('chat-status')).toHaveTextContent('idle');expect(screen.getByTestId('current-question')).toBeEmptyDOMElement();
});
it('an older ordinary answer ACK preserves a Native question received on the same source while awaiting that ACK',async()=>{
 const f=mountNativeWaiting();await waitFor(()=>expect(f.handler()).toBeTypeOf('function'));let resolve!:()=>void;mockAnswerQuestion.mockReturnValue(new Promise<void>(yes=>{resolve=yes;}));const {owner:_,...ordinary}=nativeWaitingQuestion('ordinary-A').question;
 await act(async()=>{f.handler()!({type:'needs_user',question:ordinary});});fireEvent.click(screen.getByText('answer-current'));await act(async()=>{f.handler()!(nativeWaitingQuestion('Native-B'));});await act(async()=>{resolve();});expect(screen.getByTestId('chat-status')).toHaveTextContent('waiting_user');expect(screen.getByTestId('current-question')).toHaveTextContent('Native-B');
});
