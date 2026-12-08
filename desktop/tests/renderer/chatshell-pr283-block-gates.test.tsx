// PR #283 BLOCK gates: cache waits for auth, unknown latest recovery blocks compose, composeReady is stateful.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const f = vi.hoisted(() => ({
  getThread: vi.fn(),
  recoverTask: vi.fn(),
  createTask: vi.fn(),
  createTaskWithFiles: vi.fn(),
  submitUserTask: vi.fn(),
  subscribeTask: vi.fn(),
  answerQuestion: vi.fn(),
  cancelTask: vi.fn(),
  updateThreadTaskId: vi.fn(),
  updateThreadTitle: vi.fn(),
  selectMaterials: vi.fn(),
  getModelConfig: vi.fn(),
  listSkills: vi.fn(),
}));

vi.mock('../../renderer/src/api', () => ({
  api: {
    ...f,
    getObservationTaskStatus: vi.fn(async () => ({ mode: 'unavailable' })),
    getObservationPreconditions: vi.fn(async () => ({ ready: false })),
  },
}));
vi.mock('../../renderer/src/layouts/AppLayout', () => ({
  useSidebarCollapse: () => ({ collapsed: false, setCollapsed: () => {} }),
  AppLayout: () => null,
}));

import { ChatShell } from '../../renderer/src/components/ChatShell';
import { LocaleProvider } from '../../renderer/src/contexts/LocaleContext';
import { zh } from '../../renderer/src/locales/zh';
import { _resetDesktopApiCache } from '../../renderer/src/shared/desktop';

function thread(overrides: Record<string, unknown> = {}) {
  return {
    id: 'thread',
    title: 'history',
    mode: 'work',
    status: 'idle',
    createdAt: 1,
    updatedAt: 2,
    currentTaskId: 'old',
    taskIds: ['old'],
    starred: false,
    gtdBucket: 'inbox',
    pinnedAt: null,
    coverage: 'complete',
    ...overrides,
  };
}

function completedSnapshot(taskId = 'old') {
  return {
    snapshot: {
      taskId,
      sessionId: 'thread',
      status: 'completed',
      prompt: 'previous topic',
      materials: [],
      events: [{ type: 'result', result: { summary: 'history visible', artifacts: [] } }],
      createdAt: 1,
      updatedAt: 2,
      context: { threadId: 'thread' },
    },
  };
}

const deadline = { timeout: 2000 };

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem('xiaok:locale', 'zh');
  delete (window as unknown as { xiaokDesktop?: unknown }).xiaokDesktop;
  _resetDesktopApiCache();
  for (const mock of Object.values(f)) mock.mockReset();
  vi.stubGlobal('ResizeObserver', class {
    constructor(private callback: ResizeObserverCallback) {}
    observe() {
      this.callback([{ contentRect: { width: 1200 } } as ResizeObserverEntry], this as unknown as ResizeObserver);
    }
    unobserve() {}
    disconnect() {}
  });
  f.getThread.mockResolvedValue(thread());
  f.recoverTask.mockResolvedValue(completedSnapshot());
  f.submitUserTask.mockResolvedValue({ taskId: 'new', submissionId: 'fixture-main-id' });
  f.createTask.mockResolvedValue({ taskId: 'new' });
  f.createTaskWithFiles.mockResolvedValue({ taskId: 'new' });
  f.selectMaterials.mockResolvedValue({ filePaths: [] });
  f.listSkills.mockResolvedValue([]);
  f.getModelConfig.mockResolvedValue({ defaultProvider: 'test', defaultModelId: 'test', models: [], providers: [] });
  f.updateThreadTaskId.mockResolvedValue(undefined);
  f.updateThreadTitle.mockResolvedValue(undefined);
  f.answerQuestion.mockResolvedValue(undefined);
  f.cancelTask.mockResolvedValue(undefined);
  f.subscribeTask.mockReturnValue(() => {});
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  delete (window as unknown as { xiaokDesktop?: unknown }).xiaokDesktop;
  _resetDesktopApiCache();
});

function renderThread(id = 'thread') {
  return render(
    <MemoryRouter initialEntries={[`/t/${id}`]}>
      <LocaleProvider>
        <Routes>
          <Route path="/t/:taskId" element={<ChatShell />} />
        </Routes>
      </LocaleProvider>
    </MemoryRouter>,
  );
}

it('does not paint cached historical body before Main authorizes the conversation', async () => {
  let releaseGetThread!: (value: unknown) => void;
  const pendingGetThread = new Promise(resolve => { releaseGetThread = resolve; });
  // First visit populates the module cache after auth.
  renderThread();
  await screen.findByText('history visible', {}, deadline);
  cleanup();

  // Second visit: hold getThread so auth is pending while cache exists.
  f.getThread.mockReturnValueOnce(pendingGetThread);
  f.recoverTask.mockClear();
  renderThread();
  // While authorization is outstanding, the prior body must not reappear.
  expect(screen.queryByText('history visible')).toBeNull();
  await act(async () => { releaseGetThread(thread()); });
  await screen.findByText('history visible', {}, deadline);
});

it('treats failed latest recovery as retryable and keeps compose closed', async () => {
  f.recoverTask.mockRejectedValueOnce(new Error('recover_denied'));
  renderThread();
  await screen.findByRole('alert', {}, deadline);
  expect(screen.getByText(zh.chatShell.threadLoadFailed)).toBeTruthy();
  expect(screen.getByRole('button', { name: zh.chatShell.reloadThread })).toBeTruthy();
  // No successful init => submit path must not fire.
  expect(f.submitUserTask).not.toHaveBeenCalled();
  // Reload recovers after Main confirms.
  f.recoverTask.mockResolvedValueOnce(completedSnapshot());
  fireEvent.click(screen.getByRole('button', { name: zh.chatShell.reloadThread }));
  await screen.findByText('history visible', {}, deadline);
  const textarea = screen.getByRole('textbox', { name: zh.chatView.replyPlaceholder });
  fireEvent.change(textarea, { target: { value: 'after recovery' } });
  fireEvent.click(screen.getByRole('button', { name: zh.chatInput.send }));
  await waitFor(() => expect(f.submitUserTask).toHaveBeenCalledOnce(), deadline);
});

it('opens compose after async initialization via state, not ref-only reads', async () => {
  f.getThread.mockResolvedValue(thread({
    id: 'empty',
    title: null,
    currentTaskId: null,
    taskIds: [],
    status: 'idle',
  }));
  renderThread('empty');
  await waitFor(() => expect(f.getThread).toHaveBeenCalledWith('empty'), deadline);
  const textarea = await screen.findByRole('textbox', { name: zh.chatView.replyPlaceholder }, deadline);
  // Give the state-backed compose gate a turn to settle after initialization.succeeded.
  await act(async () => { await Promise.resolve(); });
  fireEvent.change(textarea, { target: { value: 'first message' } });
  fireEvent.click(screen.getByRole('button', { name: zh.chatInput.send }));
  await waitFor(() => expect(f.submitUserTask).toHaveBeenCalledOnce(), deadline);
});
