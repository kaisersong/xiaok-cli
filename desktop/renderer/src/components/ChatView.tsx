import type {AssistantMessage} from '../../../shared/assistant-inbox-contract';
import { A2uiInlineCard } from './a2ui/A2uiInlineCard';
import { inlineUiKey, isInlineUiArtifact, separateInlineUiOutputs } from '../lib/inline-ui';
import type {InterruptedTask} from '../lib/interrupted-task';
import { LegacyContextImport } from './LegacyContextImport';
import { CopyContextReferenceButton, ContextReferenceCard, contextLinksInText } from './ContextReference';
import { ContextHistorySearch } from './ContextHistorySearch';
import {RoomInlineCard,type RoomCardData} from './collaboration/RoomInlineCard';
import { type ReactNode, useRef, useEffect, useLayoutEffect, useState, useCallback, useMemo } from 'react';
import remarkGfm from 'remark-gfm';
import { BookOpen, ChevronDown, ExternalLink, PencilLine } from 'lucide-react';
import { ChatInput } from './ChatInput';
import { ChatExecutionStatus } from './ChatExecutionStatus';
import type { MultiAgentConnection } from '../lib/multi-agent-connection';
import { UserDecisionCard } from './UserDecisionCard';
import { ToolStepsMessage } from './ToolStepsMessage';
import { ProjectInlineCard } from './projects/ProjectInlineCard';
import { MarkdownRenderer } from './MarkdownRenderer';
import { ConversationIndexRail } from './ConversationIndexRail';
import { api } from '../api';
import { getDesktopApi } from '../shared/desktop';
import { getDesktopDocumentMimeType } from '../shared/document-formats';
import { useLocale } from '../contexts/LocaleContext';
import { fileBasename, filePathIdentity, normalizeClipboardFilePath } from '../lib/file-path';
import { projectFinalDeliverables } from '../lib/final-deliverables';
import type { ThreadRecord } from '../api/types';
import type { ArtifactSummary, NeedsUserQuestion, TaskResult } from '../../../shared/task-types';

function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const { t } = useLocale();
  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [text]);
  return (
    <button
      type="button"
      onClick={handleCopy}
      title={t.chatView.copyTitle}
      className={`flex items-center justify-center rounded p-1 text-[var(--c-text-tertiary)] transition-colors hover:bg-[var(--c-bg-deep)] hover:text-[var(--c-text-secondary)] ${className ?? ''}`}
    >
      {copied ? (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="2 8 6 12 14 4" />
        </svg>
      ) : (
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="5" width="9" height="9" rx="1.5" />
          <path d="M11 5V3.5A1.5 1.5 0 0 0 9.5 2h-6A1.5 1.5 0 0 0 2 3.5v6A1.5 1.5 0 0 0 3.5 11H5" />
        </svg>
      )}
    </button>
  );
}

function SaveToKbButton({ text, className }: { text: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [collections, setCollections] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedId, setSelectedId] = useState('');
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const { t } = useLocale();

  const handleOpen = async () => {
    const desktop = getDesktopApi();
    if (!desktop?.kbListCollections) return;
    try {
      const cols = await desktop.kbListCollections() as Array<{ id: string; name: string }>;
      setCollections(cols);
      if (cols.length > 0 && !selectedId) setSelectedId(cols[0].id);
    } catch { /* ignore */ }
    setOpen(true);
  };

  const handleSave = async () => {
    const desktop = getDesktopApi();
    if (!desktop?.kbAddSource || !selectedId || !text.trim()) return;
    setSaving(true);
    try {
      await desktop.kbAddSource({
        collectionId: selectedId,
        kind: 'paste',
        title: title.trim() || t.chatView.chatExcerpt,
        text,
      });
      setOpen(false);
      setTitle('');
      setToast(t.chatView.addedToKb);
      setTimeout(() => setToast(null), 2000);
    } catch { /* ignore */ }
    setSaving(false);
  };

  // Close popover on outside click
  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <span className={`relative inline-flex ${className ?? ''}`}>
      <button
        type="button"
        onClick={() => void handleOpen()}
        title={t.chatView.saveToKbTitle}
        aria-label={t.chatView.saveToKbTitle}
        className="flex items-center justify-center rounded p-1 text-[var(--c-text-tertiary)] transition-colors hover:bg-[var(--c-bg-deep)] hover:text-[var(--c-text-secondary)]"
      >
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 2h12v14l-6-3-6 3V2z" />
        </svg>
      </button>
      {open && (
        <div ref={popoverRef} className="absolute left-0 top-full z-50 mt-1 w-64 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg-card)] p-3 shadow-lg">
          <p className="mb-2 text-xs font-medium text-[var(--c-text-primary)]">{t.chatView.saveToKbTitle}</p>
          {collections.length === 0 ? (
            <p className="text-xs text-[var(--c-text-tertiary)]">{t.chatView.noCollections}</p>
          ) : (
            <>
              <select
                value={selectedId}
                onChange={e => setSelectedId(e.target.value)}
                className="mb-2 w-full rounded-md border border-[var(--c-border)] bg-[var(--c-bg-page)] px-2 py-1 text-xs outline-none"
              >
                {collections.map(c => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder={t.chatView.titleOptional}
                aria-label={t.chatView.titleOptional}
                className="mb-2 w-full rounded-md border border-[var(--c-border)] bg-[var(--c-bg-page)] px-2 py-1 text-xs outline-none"
              />
              <div className="flex justify-end gap-1.5">
                <button type="button" onClick={() => setOpen(false)} className="rounded px-2 py-1 text-xs text-[var(--c-text-secondary)] hover:bg-[var(--c-bg-deep)]">{t.chatView.cancel}</button>
                <button type="button" onClick={() => void handleSave()} disabled={saving} className="rounded bg-[var(--c-accent)] px-2 py-1 text-xs text-white disabled:opacity-50">{saving ? t.chatView.saving : t.chatView.save}</button>
              </div>
            </>
          )}
        </div>
      )}
      {toast && (
        <span className="absolute left-0 top-full z-50 mt-1 whitespace-nowrap rounded-md border border-green-200 bg-green-50 px-2 py-1 text-xs text-green-700 shadow-sm">
          {toast}
        </span>
      )}
    </span>
  );
}

export interface ToolStep {
  toolUseId: string;
  toolName: string;
  input: unknown;
  displayInputSummary?: string;
  status: 'running' | 'done' | 'error';
  response?: string;
  startedAt?: number;
  finishedAt?: number;
}

export interface ProjectCardData {
  type: 'project_card';
  projectId: string;
  name: string;
  goal: string;
  status: string;
  createdAt: number;
  memberCount: number;
  executionMode?: string;
}

export interface ComputerUseActionData {
  code: string;
  message: string;
  actionType?: string;
  label?: string;
  status?: 'idle' | 'working' | 'ready' | 'failed' | 'dismissed';
  detail?: string;
}

export interface ChatMessage {
  contextSource?: { sourceId: string; sourceMessageId: string };
  id: string;
  role: 'user' | 'assistant' | 'progress' | 'tool_steps' | 'project_card' | 'room_card' | 'computer_use_action' | 'result_card' | 'ui_card' | 'assistant_message';
  content: string;
  createdAt?:number;
  assistantMessage?:AssistantMessage;
  stage?: string;
  steps?: ToolStep[];
  stepsLive?: boolean;
  projectData?: ProjectCardData;
  roomData?: RoomCardData;
  computerUseAction?: ComputerUseActionData;
  result?: TaskResult | null;
  generatedFiles?: GeneratedFile[];
  uiCard?: { artifact?: ArtifactSummary; previewToolUseId?: string; sourceTaskId?: string };
}

export interface GeneratedFile {
  filePath: string;
  name: string;
}

function normalizeResultComparableText(text: string): string {
  return text.replace(/\r\n?/g, '\n').trim();
}

function compactConversationPreview(text: string): string {
  return text
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(?:#{1,6}\s+|>\s*|[-+*]\s+|\d+[.)]\s+)/gm, '')
    .replace(/[*_~`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function findAssistantTextInCurrentTurn(messages: ChatMessage[], endIndex: number): string {
  for (let index = endIndex - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message.role === 'assistant') return message.content;
    if (message.role === 'user' || message.role === 'result_card') return '';
  }
  return '';
}

function findAssistantReferencesInCurrentTurn(messages: ChatMessage[], endIndex: number): string {
  const segments: string[] = [];
  for (let index = endIndex - 1; index >= 0; index--) {
    const message = messages[index];
    if (message.role === 'user' || message.role === 'result_card') break;
    if (message.role === 'assistant') segments.push(message.content);
  }
  return segments.reverse().join('\n\n');
}

function projectResultForDisplay(result: TaskResult | null, assistantText: string): TaskResult | null {
  if (!result?.summary?.trim() || !assistantText.trim()) return result;
  if (normalizeResultComparableText(result.summary) !== normalizeResultComparableText(assistantText)) return result;
  return { ...result, summary: '' };
}

function hasResultCardContent(result: TaskResult | null, generatedFiles: GeneratedFile[]): boolean {
  return Boolean(result?.summary?.trim() || result?.artifacts?.length || generatedFiles.length);
}

function hasResultCardInCurrentTurn(messages: ChatMessage[]): boolean {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const role = messages[index].role;
    if (role === 'result_card') return true;
    if (role === 'user') return false;
  }
  return false;
}

export interface ArtifactOpenInfo {
  artifactId: string;
  sourceTaskId?: string;
  title: string;
  kind: string;
  filePath?: string;
  mimeType?: string;
}

export interface ArtifactOpenOptions {
  startInEditMode?: boolean;
}

interface ChatViewProps {
  uiPreviews?: Array<{toolUseId:string;sourceTaskId?:string;title:string;content:string}>;
  emptyContent?: ReactNode;
  assistantContent?: ReactNode;
  assistantHasMessages?: boolean;
  /** Cleared transcript is not the empty home until this open's authorized history load finishes. */
  historyPending?: boolean;
  /** Assistant inbox and workspace presence are still unknown, so absence is not emptiness. */
  assistantEntryPending?: boolean;
  assistantFocusKey?: string;
  onAssistantFocusHandled?:()=>void;
  conversationHeader?: ReactNode;
  localCommands?: import('./ChatInput').LocalChatCommand[];
  inputAccessory?: ReactNode;
  contextNavigation?: string;
  executionConnection?: MultiAgentConnection | null;
  approvalContent?: ReactNode;
  activityContent?: ReactNode;
  historyContent?: ReactNode;
  pendingApprovalCount?: number;
  thread: ThreadRecord;
  messages: ChatMessage[];
  streamingText: string;
  status: 'idle' | 'running' | 'waiting_user' | 'completed' | 'failed';
  currentQuestion: NeedsUserQuestion | null;
  interruptedTask?: InterruptedTask | null;
  onInterruptedChoice?: (choiceId: string) => void | boolean | Promise<void | boolean>;
  result: TaskResult | null;
  generatedFiles: GeneratedFile[];
  prompt: string;
  onPromptChange: (value: string) => void;
  onSubmit: (text: string, files?: Array<{ filePath: string; name: string }>) => void | boolean | Promise<void | boolean>;
  onRecoverAssistantChat?: (text: string, files: Array<{ filePath: string; name: string }>) => void;
  onQueue?: (text: string, files: Array<{ filePath: string; name: string }>) => void;
  queuedText?: string | null;
  inputError?: string | null;
  onCancelQueue?: () => void;
  onAnswer: (choiceId: string) => void;
  onCancel: () => void;
  onComputerUseAction?: (messageId: string, action: ComputerUseActionData) => void;
  onComputerUseDismiss?: (messageId: string) => void;
  canvasOpen: boolean;
  onToggleCanvas: () => void;
  onArtifactClick?: (artifact: ArtifactOpenInfo, options?: ArtifactOpenOptions) => void;
  onArtifactOpenExternal?: (artifact: ArtifactOpenInfo) => void;
}

export function ChatView({ uiPreviews = [],
  emptyContent, conversationHeader, assistantContent, assistantHasMessages, historyPending, assistantEntryPending, assistantFocusKey, onAssistantFocusHandled, historyContent,
  thread, contextNavigation, messages, streamingText, status, currentQuestion, interruptedTask, onInterruptedChoice, result, approvalContent, activityContent, pendingApprovalCount = 0,
  executionConnection, localCommands, inputAccessory,
  generatedFiles,
  prompt, onPromptChange, onSubmit, onRecoverAssistantChat, onQueue, queuedText, inputError, onCancelQueue, onAnswer, onCancel,
  onComputerUseAction, onComputerUseDismiss,
  canvasOpen, onToggleCanvas, onArtifactClick, onArtifactOpenExternal,
  initialFiles,
}: ChatViewProps & { initialFiles?: Array<{ filePath: string; name: string; isImage?: boolean }> }) {
  const { t } = useLocale();
  const tailStart=messages.findLastIndex(m=>m.role!=='assistant_message')+1;
  const trailingAssistantMessages=messages.slice(tailStart);
  const bodyMessages = useMemo(() => {
    const seen = new Set(messages.flatMap(message => message.uiCard?.artifact ? [inlineUiKey(message.uiCard.artifact)] : []));
    return messages.slice(0,tailStart).flatMap(message => {
      const fallback: ChatMessage[] = [];
      if (message.role === 'result_card') for (const artifact of message.result?.artifacts ?? []) {
        const key = inlineUiKey(artifact);
        if (!isInlineUiArtifact(artifact) || seen.has(key)) continue;
        seen.add(key);
        fallback.push({ id: `inline-ui:${key}`, role: 'ui_card', content: '', uiCard: { artifact } });
      }
      return [...fallback, message];
    });
  }, [messages,tailStart]);
  const displayedUiKeys = new Set(bodyMessages.flatMap(message => message.uiCard?.artifact ? [inlineUiKey(message.uiCard.artifact)] : []));
  const standaloneInlineArtifacts = (result?.artifacts ?? []).filter(artifact => {
    const key = inlineUiKey(artifact);
    if (!isInlineUiArtifact(artifact) || displayedUiKeys.has(key)) return false;
    displayedUiKeys.add(key);
    return true;
  });
  const idleWithoutTranscript = messages.length === 0 && !streamingText && status === 'idle' && !assistantHasMessages;
  const entryUnresolved = Boolean(historyPending || assistantEntryPending);
  const showEntry = Boolean(emptyContent) && idleWithoutTranscript && !entryUnresolved;
  const canContinueInterruption = Boolean(interruptedTask && interruptedTask.taskId === thread.taskIds.at(-1) && (status === 'failed' || status === 'idle') && !currentQuestion);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messageAnchorRefs = useRef(new Map<string, HTMLDivElement>());
  const historyAnchorRef = useRef<{ id: string; top: number; firstId: string } | null>(null);
  const captureHistoryAnchor = () => {
    const first = messages.find(message => message.role === 'user');
    const node = first && messageAnchorRefs.current.get(first.id);
    if (node && scrollRef.current) {
      historyAnchorRef.current = { id: first.id, top: node.getBoundingClientRect().top - scrollRef.current.getBoundingClientRect().top, firstId: messages[0].id };
      isAtBottomRef.current = false;
    }
  };
  useLayoutEffect(() => {
    const anchor = historyAnchorRef.current;
    if (!anchor || messages[0]?.id === anchor.firstId) return;
    const node = messageAnchorRefs.current.get(anchor.id);
    const scroller = scrollRef.current;
    if (node && scroller) scroller.scrollTop += node.getBoundingClientRect().top - scroller.getBoundingClientRect().top - anchor.top;
    historyAnchorRef.current = null;
  }, [messages]);
  const activeIndexFrameRef = useRef<number | null>(null);
  const isAtBottomRef = useRef(true);
  const lastScrollTimeRef = useRef(0);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const promptIndexEntries = useMemo(() => {
    const userMessageIndexes = messages
      .map((message, index) => message.role === 'user' ? index : -1)
      .filter((index) => index >= 0);

    return userMessageIndexes.map((messageIndex, userIndex) => {
      const message = messages[messageIndex];
      const nextUserIndex = userMessageIndexes[userIndex + 1] ?? messages.length;
      const assistantMessage = messages
        .slice(messageIndex + 1, nextUserIndex)
        .find((candidate) => candidate.role === 'assistant' && candidate.content.trim());
      const responseContent = assistantMessage?.content
        || (userIndex === userMessageIndexes.length - 1 ? streamingText : '');
      return {
        id: message.id,
        preview: message.content
          .split(/\r?\n/)
          .map((line) => line.trim())
          .find(Boolean)
          ?.slice(0, 72) || t.chatView.conversationIndexUntitled,
        responsePreview: compactConversationPreview(responseContent).slice(0, 240) || undefined,
      };
    });
  }, [messages, streamingText, t.chatView.conversationIndexUntitled]);
  const [activePromptId, setActivePromptId] = useState<string | null>(
    () => promptIndexEntries[0]?.id ?? null,
  );
  const currentTurnAssistantText = findAssistantTextInCurrentTurn(messages, messages.length) || streamingText;
  const standaloneDeliverables = projectFinalDeliverables(result, generatedFiles,
    `${findAssistantReferencesInCurrentTurn(bodyMessages, bodyMessages.length)}\n${streamingText}`, isInlineUiArtifact);
  const standaloneOutputs = separateInlineUiOutputs(standaloneDeliverables.result, standaloneDeliverables.generatedFiles);
  const standaloneDisplayResult = projectResultForDisplay(standaloneOutputs.result, currentTurnAssistantText);
  const standaloneResultEligible = status === 'completed' || status === 'idle';
  const showStandaloneResult = !hasResultCardInCurrentTurn(messages)
    && standaloneResultEligible
    && hasResultCardContent(standaloneDisplayResult, standaloneOutputs.generatedFiles);

  useEffect(() => {
    setActivePromptId((current) => (
      current && promptIndexEntries.some((entry) => entry.id === current)
        ? current
        : promptIndexEntries[0]?.id ?? null
    ));
  }, [promptIndexEntries]);

  const updateActivePrompt = useCallback(() => {
    const scrollElement = scrollRef.current;
    if (!scrollElement || promptIndexEntries.length === 0) return;
    const scrollRect = scrollElement.getBoundingClientRect();
    const readingLine = scrollRect.top + Math.min(140, scrollElement.clientHeight * 0.25);
    let nextId = promptIndexEntries[0]?.id ?? null;
    for (const entry of promptIndexEntries) {
      const anchor = messageAnchorRefs.current.get(entry.id);
      if (!anchor) continue;
      if (anchor.getBoundingClientRect().top <= readingLine) nextId = entry.id;
      else break;
    }
    setActivePromptId((current) => current === nextId ? current : nextId);
  }, [promptIndexEntries]);

  const scheduleActivePromptUpdate = useCallback(() => {
    if (activeIndexFrameRef.current !== null) return;
    activeIndexFrameRef.current = window.requestAnimationFrame(() => {
      activeIndexFrameRef.current = null;
      updateActivePrompt();
    });
  }, [updateActivePrompt]);

  const handlePromptIndexSelect = useCallback((id: string) => {
    const anchor = messageAnchorRefs.current.get(id);
    const scroller = scrollRef.current;
    if (!anchor || !scroller) return;
    setActivePromptId(id);
    const margin = Number.parseFloat(getComputedStyle(anchor).scrollMarginTop) || 0;
    scroller.scrollTo({ top: scroller.scrollTop + anchor.getBoundingClientRect().top
      - scroller.getBoundingClientRect().top - scroller.clientTop - margin, behavior: 'smooth' });
  }, []);

  // Track whether user manually scrolled away from bottom
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      const atBottom = scrollHeight - scrollTop - clientHeight < 50;
      isAtBottomRef.current = atBottom;
      setShowScrollToBottom(!showEntry && !atBottom);
      scheduleActivePromptUpdate();
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      if (activeIndexFrameRef.current !== null) {
        window.cancelAnimationFrame(activeIndexFrameRef.current);
        activeIndexFrameRef.current = null;
      }
    };
  }, [scheduleActivePromptUpdate, showEntry]);

  // Throttled auto-scroll: only when at bottom, max once per 100ms
  useEffect(() => {
    if (showEntry) {
      scrollRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      isAtBottomRef.current = true;
      setShowScrollToBottom(false);
      return;
    }
    if (!isAtBottomRef.current) return;
    const now = Date.now();
    if (now - lastScrollTimeRef.current < 100) return;
    lastScrollTimeRef.current = now;
    const scroller = scrollRef.current;
    scroller?.scrollTo({ top: scroller.scrollHeight, behavior: 'instant' as ScrollBehavior });
    setShowScrollToBottom(false);
  }, [messages, streamingText, status, showEntry]);

  const handledAssistantFocus=useRef(new Set<string>());
  useEffect(()=>{
    if(!assistantFocusKey||handledAssistantFocus.current.has(assistantFocusKey))return;
    const scroller=scrollRef.current,targets=scroller?.querySelectorAll<HTMLElement>('[data-assistant-focus-target]'),target=targets?.[targets.length-1];
    if(!scroller||!target)return;
    handledAssistantFocus.current.add(assistantFocusKey);historyAnchorRef.current=null;isAtBottomRef.current=false;
    scroller.scrollTo({top:Math.max(0,scroller.scrollTop+target.getBoundingClientRect().top-scroller.getBoundingClientRect().top-scroller.clientTop),behavior:'instant' as ScrollBehavior});
    setShowScrollToBottom(true);onAssistantFocusHandled?.();
  },[assistantFocusKey,assistantContent,assistantHasMessages,messages,status,onAssistantFocusHandled]);

  // Approvals can arrive after the last text chunk inside the stream throttle.
  // Follow them only for readers already following the latest output; keep
  // their draft/focus and a deliberately scrolled-back position unchanged.
  useEffect(() => {
    if (!pendingApprovalCount || !isAtBottomRef.current) return;
    const scroller = scrollRef.current;
    scroller?.scrollTo({ top: scroller.scrollHeight, behavior: 'instant' as ScrollBehavior });
    setShowScrollToBottom(false);
  }, [pendingApprovalCount]);

  // Keyboard shortcut: Ctrl+Shift+C to toggle canvas
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'C') {
        e.preventDefault();
        onToggleCanvas();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onToggleCanvas]);

  useEffect(() => {
    const params = new URLSearchParams(contextNavigation ?? '');
    const task = params.get('sourceTask'), message = params.get('sourceMessage');
    if (!task || !message) return;
    const target = Array.from(scrollRef.current?.querySelectorAll<HTMLElement>('[data-context-source]') ?? [])
      .find(node => node.dataset.contextSource === JSON.stringify([task, message]));
    target?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [contextNavigation, messages, thread.id]);
  return (
    <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-[var(--c-bg-page)]">
      {(!idleWithoutTranscript || entryUnresolved) && conversationHeader}
      <LegacyContextImport key={`legacy:${thread.id}`} thread={thread} />
      <div className="flex justify-end px-4"><ContextHistorySearch key={`search:${thread.id}`} conversationId={thread.id}/><CopyContextReferenceButton key={thread.id} conversationId={thread.id} /></div>
      <ConversationIndexRail
        entries={promptIndexEntries}
        activeId={activePromptId}
        ariaLabel={t.chatView.conversationIndexLabel}
        itemLabel={t.chatView.conversationIndexItem}
        onSelect={handlePromptIndexSelect}
      />
      {/* Messages */}
      <div
        ref={scrollRef}
        data-testid="chat-scroll-container"
        className="flex-1 overflow-x-hidden overflow-y-auto"
        style={{ userSelect: 'text' }}
      >
        {showEntry ? emptyContent : <div className="mx-auto max-w-[800px] px-14 py-6">
          <div className="space-y-6">
            {assistantContent}
            {historyContent && <div onClickCapture={captureHistoryAnchor}>{historyContent}</div>}
            {bodyMessages.map((msg, index) => {
              const assistantText = msg.role === 'result_card' ? findAssistantTextInCurrentTurn(bodyMessages, index) : '';
              const outputs = msg.role === 'result_card'
                ? projectFinalDeliverables(msg.result ?? null, msg.generatedFiles ?? [], findAssistantReferencesInCurrentTurn(bodyMessages, index), isInlineUiArtifact)
                : { result: null, generatedFiles: [] };
              const visibleOutputs = separateInlineUiOutputs(outputs.result, outputs.generatedFiles);
              const displayResult = projectResultForDisplay(visibleOutputs.result, assistantText);
              const resultGeneratedFiles = visibleOutputs.generatedFiles;
              if (msg.role === 'result_card' && !hasResultCardContent(displayResult, resultGeneratedFiles)) return null;
              return (
                <div
                  key={msg.id}
                  ref={msg.role === 'user' ? (node) => {
                    if (node) messageAnchorRefs.current.set(msg.id, node);
                    else messageAnchorRefs.current.delete(msg.id);
                  } : undefined}
                  data-message-anchor={msg.role === 'user' ? msg.id : undefined}
                  data-context-source={msg.contextSource ? JSON.stringify([msg.contextSource.sourceId, msg.contextSource.sourceMessageId]) : undefined}
                  className={`${msg.role === 'user' ? 'group/usermsg flex flex-col items-end' : msg.role === 'assistant' ? 'group/assistantmsg' : ''} ${msg.role === 'user' ? 'scroll-mt-6' : ''}`}
                >
                {msg.role === 'user' ? (
                  <>
                    <div data-role="user" className="max-w-[85%] rounded-2xl rounded-br-sm bg-[var(--c-bg-deep)] px-4 py-3 text-sm text-[var(--c-text-primary)] whitespace-pre-wrap break-words select-text">
                      {msg.content}
                    </div>
                    <div className="mt-0.5 flex justify-end gap-0.5 opacity-0 transition-opacity group-hover/usermsg:opacity-100">
                      <CopyButton text={msg.content} />
                      {msg.contextSource && <CopyContextReferenceButton conversationId={thread.id} sourceMessage={msg.contextSource} />}
                      <SaveToKbButton text={msg.content} />
                    </div>
                  </>
                ) : msg.role === 'assistant_message' && msg.assistantMessage ? (<AssistantMessageBubble message={msg.assistantMessage}/>) : msg.role === 'ui_card' ? (
                  <A2uiInlineCard artifact={msg.uiCard?.artifact} preview={status === 'running' ? uiPreviews.find(preview =>
                    preview.toolUseId === msg.uiCard?.previewToolUseId && (preview.sourceTaskId ?? thread.currentTaskId) === msg.uiCard?.sourceTaskId) : undefined} />
                ) : msg.role === 'progress' ? (
                  <div className="flex items-center gap-2 py-1 text-sm text-[var(--c-text-secondary)] select-text">
                    <div className="relative size-3 shrink-0" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {msg.stage === 'completed' ? (
                        <span style={{ color: '#22c55e', fontSize: 13 }}>✓</span>
                      ) : msg.stage === 'failed' ? (
                        <span style={{ color: '#ef4444', fontSize: 13 }}>✕</span>
                      ) : (
                        <svg className="size-3 animate-spin" viewBox="0 0 24 24">
                          <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" style={{ color: 'var(--c-accent)' }} />
                          <path className="opacity-80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M4 12a8 8 0 0 1 8-8" style={{ color: 'var(--c-accent)' }} />
                        </svg>
                      )}
                    </div>
                    <span>{msg.content}</span>
                  </div>
                ) : msg.role === 'tool_steps' ? (
                  <ToolStepsMessage steps={msg.steps ?? []} live={msg.stepsLive ?? false} />
                ) : msg.role === 'project_card' && msg.projectData ? (
                  <ProjectInlineCard
                    projectId={msg.projectData.projectId}
                    name={msg.projectData.name}
                    goal={msg.projectData.goal || ''}
                    status={msg.projectData.status}
                    createdAt={msg.projectData.createdAt}
                    memberCount={msg.projectData.memberCount}
                    executionMode={msg.projectData.executionMode}
                  />
                ) : msg.role === 'room_card' && msg.roomData ? (
                  <RoomInlineCard {...msg.roomData} />
                ) : msg.role === 'computer_use_action' && msg.computerUseAction ? (
                  <div className="max-w-[663px] rounded-lg border border-[var(--c-border)] bg-[var(--c-bg-card)] p-4 text-sm text-[var(--c-text-primary)] shadow-sm">
                    <div className="font-medium">{t.chatView.needsComputerUse}</div>
                    <div className="mt-1 text-[var(--c-text-secondary)]">
                      {msg.computerUseAction.message || t.chatView.cuDefaultMessage}
                    </div>
                    {msg.computerUseAction.detail ? (
                      <div className="mt-2 text-xs text-[var(--c-text-muted)]">{msg.computerUseAction.detail}</div>
                    ) : null}
                    <div className="mt-3 flex flex-wrap gap-2">
                      {msg.computerUseAction.status !== 'dismissed' && msg.computerUseAction.actionType ? (
                        <button
                          type="button"
                          disabled={msg.computerUseAction.status === 'working' || msg.computerUseAction.status === 'ready'}
                          onClick={() => onComputerUseAction?.(msg.id, msg.computerUseAction!)}
                          className="rounded-md bg-[var(--c-accent)] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60"
                        >
                          {msg.computerUseAction.status === 'working'
                            ? t.chatView.cuProcessing
                            : msg.computerUseAction.status === 'ready'
                              ? t.chatView.cuEnabled
                              : msg.computerUseAction.label || t.chatView.enableComputerUse}
                        </button>
                      ) : null}
                      {msg.computerUseAction.status !== 'ready' ? (
                        <button
                          type="button"
                          onClick={() => onComputerUseDismiss?.(msg.id)}
                          className="rounded-md border border-[var(--c-border)] px-3 py-1.5 text-xs font-medium text-[var(--c-text-secondary)] hover:bg-[var(--c-bg-hover)]"
                        >
                          {t.chatView.cuDismiss}
                        </button>
                      ) : null}
                    </div>
                  </div>
                ) : msg.role === 'result_card' ? (
                  <div className="group/resultmsg">
                    <ResultCard
                      result={displayResult}
                      generatedFiles={resultGeneratedFiles}
                      onArtifactClick={onArtifactClick}
                      onArtifactOpenExternal={onArtifactOpenExternal}
                    />
                    {displayResult?.summary?.trim() && (
                      <div className="mt-0.5 flex gap-0.5 opacity-0 transition-opacity group-hover/resultmsg:opacity-100">
                        <CopyButton text={displayResult.summary} />
                        {msg.contextSource && <CopyContextReferenceButton conversationId={thread.id} sourceMessage={msg.contextSource} />}
                        <SaveToKbButton text={displayResult.summary} />
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="max-w-[663px] break-words text-sm text-[var(--c-text-primary)] leading-relaxed select-text">
                      <MarkdownRenderer content={msg.content} />
                    </div>
                    <div className="mt-0.5 flex gap-0.5 opacity-0 transition-opacity group-hover/assistantmsg:opacity-100">
                      <CopyButton text={msg.content} />
                      {msg.contextSource && <CopyContextReferenceButton conversationId={thread.id} sourceMessage={msg.contextSource} />}
                      <SaveToKbButton text={msg.content} />
                    </div>
                  </>
                )}
                  {contextLinksInText(msg.content).map(url => <ContextReferenceCard key={url} url={url} targetConversationId={thread.id} />)}
                </div>
              );
            })}

            {/* Streaming assistant text */}
            {streamingText && (
              <div className="max-w-[663px] break-words text-sm text-[var(--c-text-primary)] leading-relaxed">
                <MarkdownRenderer content={streamingText} streaming />
              </div>
            )}

            {standaloneResultEligible && standaloneInlineArtifacts.map(artifact => <A2uiInlineCard key={inlineUiKey(artifact)} artifact={artifact} />)}
            {/* Result card + generated files (only if not already shown as a message) */}
            {showStandaloneResult ? (
              <ResultCard
                result={standaloneDisplayResult}
                generatedFiles={standaloneOutputs.generatedFiles}
                onArtifactClick={onArtifactClick}
                onArtifactOpenExternal={onArtifactOpenExternal}
              />
            ) : null}

            {/* Running indicator – always visible while task is running */}
            {status === 'running' && (
              <div className="flex items-center gap-2 py-2">
                <div className="relative size-4 shrink-0">
                  <svg className="size-4 animate-spin" viewBox="0 0 24 24">
                    <circle className="opacity-20" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="2" fill="none" style={{ color: 'var(--c-accent)' }} />
                    <path className="opacity-80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" d="M12 2a10 10 0 0 1 10 10" style={{ color: 'var(--c-accent)' }} />
                  </svg>
                </div>
                <ChatExecutionStatus connection={executionConnection} sourceTaskId={thread.currentTaskId} />
              </div>
            )}

            {approvalContent}

            {/* Question */}
            {currentQuestion && (
              <UserDecisionCard prompt={currentQuestion.prompt} actions={<>
                  {currentQuestion.choices?.map(choice => (
                    <button
                      key={choice.id}
                      type="button"
                      onClick={() => onAnswer(choice.id)}
                      className="rounded-lg px-4 py-2 text-sm bg-[var(--c-accent)] text-white hover:opacity-90"
                    >
                      {thread.currentTaskId?.startsWith('task_codex_') && choice.id === 'approve' ? t.multiAgent.approvals.approve
                        : thread.currentTaskId?.startsWith('task_codex_') && choice.id === 'deny' ? t.multiAgent.approvals.deny : choice.label}
                    </button>
                  ))}
              </>} />
            )}

            {/* Error */}
            {canContinueInterruption ? (
              <div role="note" className="space-y-3 py-2">
                <p className="text-sm text-[var(--c-text-secondary)]">{onInterruptedChoice && interruptedTask?.choices?.length ? t.chatView.interruptedChoices : t.chatView.interruptedContinue}</p>
                {onInterruptedChoice && interruptedTask?.choices?.map(choice => <button key={choice.id} type="button"
                  onClick={() => { void onInterruptedChoice?.(choice.id); }}
                  className="block rounded-lg border border-[var(--c-border)] px-4 py-2 text-left text-sm text-[var(--c-text-primary)] hover:bg-[var(--c-bg-card)]">{choice.label}</button>)}
              </div>
            ) : status === 'failed' && (
              <div className="flex items-start gap-3 py-2">
                <svg viewBox="0 0 16 16" className="mt-0.5 size-4 shrink-0 text-red-500" fill="currentColor">
                  <path d="M8 1a7 7 0 100 14A7 7 0 008 1zM7 4.5a1 1 0 112 0v3a1 1 0 11-2 0v-3zm1 7a1 1 0 100-2 1 1 0 000 2z" />
                </svg>
                <p className="text-sm text-[var(--c-text-secondary)]">{t.chatView.taskFailed}</p>
              </div>
            )}

            {trailingAssistantMessages.map(message=>message.assistantMessage?<AssistantMessageBubble key={message.id} message={message.assistantMessage}/>:null)}
            <div />
          </div>
        </div>}
      </div>

      {/* Scroll to bottom floating button */}
      <div className="relative mx-auto w-full" style={{ maxWidth: 800 }}>
        <button
          type="button"
          onClick={() => {
            const scroller = scrollRef.current;
            scroller?.scrollTo({ top: scroller.scrollHeight, behavior: 'smooth' });
            setShowScrollToBottom(false);
          }}
          className={`absolute -top-12 left-1/2 z-10 flex h-9 w-9 -translate-x-1/2 items-center justify-center rounded-full border border-[var(--c-border)] bg-[var(--c-bg)] shadow-lg transition-all duration-200 hover:bg-[var(--c-bg-sub)] ${showScrollToBottom ? 'opacity-100 translate-y-0' : 'pointer-events-none opacity-0 translate-y-2'}`}
          aria-label={t.chatView.scrollToBottom}
        >
          <ChevronDown size={16} className="text-[var(--c-text-secondary)]" />
        </button>
      </div>

      {/* Input area */}
      <div
        className="flex w-full flex-col items-center gap-2"
        style={{
          padding: '12px var(--chat-input-horizontal-padding, 60px) 8px',
          maxWidth: 800,
          margin: '0 auto',
          background: 'linear-gradient(to bottom, transparent 0%, var(--c-bg-page) 24px)',
        }}
      >
        {activityContent}
        {contextLinksInText(prompt).length > 0 && <div className="mx-auto w-full max-w-[760px] px-4">{contextLinksInText(prompt).map(url => <ContextReferenceCard key={`draft:${url}:${thread.id}`} url={url} targetConversationId={thread.id} />)}</div>}
      {inputError ? <p role="alert" className="px-4 py-2 whitespace-pre-wrap text-sm text-[var(--c-danger)]">{inputError}</p> : null}
        {inputAccessory}
      <ChatInput
          key={thread.id}
          localCommands={localCommands}
          value={prompt}
          onChange={onPromptChange}
          onSubmit={onSubmit}
          onRecoverAssistantChat={onRecoverAssistantChat}
          onQueue={onQueue}
          queuedText={queuedText}
          onCancelQueue={onCancelQueue}
          placeholder={status === 'running' ? t.chatView.inputPlaceholder : t.chatView.replyPlaceholder}
          disabled={status === 'waiting_user'}
          isRunning={status === 'running'}
          onStop={onCancel}
          initialFiles={initialFiles}
        />
        <p className="text-[11px] text-[var(--c-text-tertiary)] text-center select-none">
          xiaok desktop v{__APP_VERSION__}
        </p>
      </div>
    </div>
  );
}

const artifactActionButtonClass = 'flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-[var(--c-text-tertiary)] transition-colors hover:bg-[var(--c-bg-deep)] hover:text-[var(--c-text-secondary)]';

function ArtifactKbButton({ artifactId, title, filePath }: { artifactId: string; title: string; filePath?: string }) {
  const [saved, setSaved] = useState(false);
  const { t } = useLocale();
  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (saved) return;
    const desktop = (window as any).xiaokDesktop;
    if (!desktop?.kbAddSource || !desktop?.kbListCollections) return;
    try {
      const collections = await desktop.kbListCollections();
      const collectionId = collections?.[0]?.id;
      if (!collectionId) return;
      if (filePath) {
        await desktop.kbAddSource({ collectionId, kind: 'file', title: title || t.chatView.artifact, filePath, mimeType: getDesktopDocumentMimeType(filePath) || 'application/octet-stream' });
      } else {
        await desktop.kbAddSource({ collectionId, kind: 'paste', title: title || t.chatView.artifact, text: `[${t.chatView.artifact}] ${title} (${artifactId})` });
      }
      setSaved(true);
    } catch {}
  };
  return (
    <button
      type="button"
      aria-label={saved ? t.chatView.addedToKb : t.chatView.addToKb}
      onClick={e => void handleSave(e)}
      disabled={saved}
      title={saved ? t.chatView.addedToKb : t.chatView.addToKb}
      className={`${artifactActionButtonClass} ${saved ? 'text-[var(--c-accent)] cursor-default' : ''}`}
    >
      <BookOpen size={14} aria-hidden="true" />
    </button>
  );
}

function isHtmlArtifact({ title, kind, filePath, mimeType }: { title: string; kind?: string; filePath?: string; mimeType?: string }) {
  if (kind === 'html') return true;
  if (mimeType?.toLowerCase().includes('html')) return true;
  return /\.(html|htm)$/i.test(title) || Boolean(filePath && /\.(html|htm)$/i.test(filePath));
}

function isMarkdownArtifact({ title, kind, filePath, mimeType }: { title: string; kind?: string; filePath?: string; mimeType?: string }) {
  if (kind === 'markdown') return true;
  if (mimeType?.toLowerCase().includes('markdown')) return true;
  return /\.(md|markdown)$/i.test(title) || Boolean(filePath && /\.(md|markdown)$/i.test(filePath));
}

function isEditableArtifact(artifact: { title: string; kind?: string; filePath?: string; mimeType?: string }) {
  return isHtmlArtifact(artifact) || isMarkdownArtifact(artifact);
}

function ArtifactEditButton({
  info,
  onArtifactClick,
}: {
  info: ArtifactOpenInfo;
  onArtifactClick?: (artifact: ArtifactOpenInfo, options?: ArtifactOpenOptions) => void;
}) {
  const { t } = useLocale();
  if (!onArtifactClick) return null;
  return (
    <button
      type="button"
      aria-label={t.artifactDirectEdit}
      title={t.artifactDirectEdit}
      className={artifactActionButtonClass}
      onClick={(e) => {
        e.stopPropagation();
        onArtifactClick(info, { startInEditMode: true });
      }}
    >
      <PencilLine size={14} aria-hidden="true" />
    </button>
  );
}

function ArtifactOpenButton({
  info,
  onArtifactClick,
}: {
  info: ArtifactOpenInfo;
  onArtifactClick?: (artifact: ArtifactOpenInfo, options?: ArtifactOpenOptions) => void;
}) {
  const { t } = useLocale();
  return (
    <button
      type="button"
      aria-label={t.chatView.open}
      title={t.chatView.open}
      className={artifactActionButtonClass}
      onClick={(e) => {
        e.stopPropagation();
        onArtifactClick?.(info);
      }}
    >
      <ExternalLink size={14} aria-hidden="true" />
    </button>
  );
}

/** Display each output file once even if multiple artifact observations recorded it. */
function uniqueOutputFiles<T extends { filePath?: string; artifactId?: string }>(files: T[]): T[] {
  const seen = new Set<string>();
  return files.filter(file => {
    const identity = file.filePath
      ? `path:${filePathIdentity(normalizeClipboardFilePath(file.filePath))}`
      : file.artifactId ? `artifact:${file.artifactId}` : undefined;
    if (!identity) return true;
    if (seen.has(identity)) return false;
    seen.add(identity);
    return true;
  });
}

function ResultCard({
  result,
  generatedFiles,
  onArtifactClick,
  onArtifactOpenExternal,
}: {
  result: TaskResult | null;
  generatedFiles: GeneratedFile[];
  onArtifactClick?: (artifact: ArtifactOpenInfo, options?: ArtifactOpenOptions) => void;
  onArtifactOpenExternal?: (artifact: ArtifactOpenInfo) => void;
}) {
  const [kbSaved, setKbSaved] = useState(false);
  const { t } = useLocale();
  const hasSummary = Boolean(result?.summary?.trim());
  const artifacts = uniqueOutputFiles(result?.artifacts ?? []);
  const artifactPaths = new Set(artifacts.filter(a => a.filePath).map(a => filePathIdentity(normalizeClipboardFilePath(a.filePath!))));
  const outputFiles = uniqueOutputFiles(generatedFiles).filter(file => !artifactPaths.has(filePathIdentity(normalizeClipboardFilePath(file.filePath))));
  const hasArtifacts = artifacts.length > 0;
  if (!hasSummary && !hasArtifacts && outputFiles.length === 0) return null;

  const handleSaveToKb = async () => {
    if (!result?.summary) return;
    const desktop = (window as any).xiaokDesktop;
    if (!desktop?.kbAddSource || !desktop?.kbListCollections) return;
    try {
      const collections = await desktop.kbListCollections();
      const collectionId = collections?.[0]?.id;
      if (!collectionId) return;
      await desktop.kbAddSource({
        collectionId,
        kind: 'paste',
        title: result.summary.slice(0, 50).replace(/[#*\n]/g, '').trim() || t.chatView.taskResult,
        text: result.summary,
      });
      setKbSaved(true);
      setTimeout(() => setKbSaved(false), 2500);
    } catch {}
  };

  return (
    <div data-testid="task-result-card" className="relative rounded-xl border border-[var(--c-accent)]/30 bg-[var(--c-bg-card)] p-4">
      {hasSummary && (
        <button
          type="button"
          onClick={() => void handleSaveToKb()}
          title={t.chatView.addToKb}
          className={`absolute right-3 top-3 flex items-center gap-1 rounded-md px-1.5 py-1 text-xs transition-colors ${kbSaved ? 'text-[var(--c-accent)]' : 'text-[var(--c-text-tertiary)] hover:text-[var(--c-text-secondary)] hover:bg-[var(--c-bg-deep)]'}`}
        >
          <BookOpen size={13} />
          {kbSaved && <span>{t.chatView.added}</span>}
        </button>
      )}
      {hasSummary && result ? (
        <MarkdownRenderer content={result.summary} />
      ) : null}
      {hasArtifacts && (
        <div className="mt-3 flex flex-col gap-2">
          {artifacts.map(a => {
            const ext = a.title?.split('.').pop()?.toUpperCase() || 'FILE';
            const displayTitle = fileBasename(a.title) || a.title;
            const info = {
              artifactId: a.artifactId,
              sourceTaskId: a.sourceTaskId,
              title: a.title,
              kind: a.kind,
              filePath: a.filePath,
              mimeType: a.mimeType,
            };
            return (
              <div key={a.artifactId} className="flex w-full items-center gap-3 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg-page)] p-3 transition-colors hover:border-[var(--c-accent)]/50 hover:bg-[var(--c-bg-card)]">
                <div
                  role="button"
                  tabIndex={0}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3"
                  onClick={(e) => {
                    if ((e.metaKey || e.ctrlKey) && onArtifactOpenExternal) onArtifactOpenExternal(info);
                    else onArtifactClick?.(info);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onArtifactClick?.(info);
                    }
                  }}
                  data-testid={`generated-file-${a.title}`}
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-[var(--c-border)] bg-[var(--c-bg-card)] text-xs font-mono text-[var(--c-text-tertiary)]">
                    {'</>'}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col items-start">
                    <span className="truncate text-sm font-medium text-[var(--c-text-heading)]">{displayTitle}</span>
                    <span className="text-xs text-[var(--c-text-tertiary)]">Code · {ext}</span>
                  </div>
                </div>
                <div data-testid={`artifact-actions-${a.artifactId}`} className="flex shrink-0 items-center gap-1">
                  {isEditableArtifact(a) && (
                    <ArtifactEditButton info={info} onArtifactClick={onArtifactClick} />
                  )}
                  <ArtifactKbButton artifactId={a.artifactId} title={a.title} filePath={a.filePath} />
                  <ArtifactOpenButton info={info} onArtifactClick={onArtifactClick} />
                </div>
              </div>
            );
          })}
        </div>
      )}
      {outputFiles.length > 0 && (
        <div className="mt-3 flex flex-col gap-2" data-testid="generated-files-list">
          {outputFiles.map(f => {
            const ext = f.name?.split('.').pop()?.toUpperCase() || 'FILE';
            const displayName = fileBasename(f.name) || f.name;
            const info = { artifactId: f.filePath, title: f.name, kind: 'other', filePath: f.filePath };
            return (
              <div
                key={f.filePath}
                className="flex w-full items-center gap-3 rounded-lg border border-[var(--c-border)] bg-[var(--c-bg-page)] p-3 transition-colors hover:border-[var(--c-accent)]/50 hover:bg-[var(--c-bg-card)]"
              >
                <div
                  role="button"
                  tabIndex={0}
                  className="flex min-w-0 flex-1 cursor-pointer items-center gap-3"
                  onClick={(e) => {
                    if ((e.metaKey || e.ctrlKey) && onArtifactOpenExternal) onArtifactOpenExternal(info);
                    else onArtifactClick?.(info);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onArtifactClick?.(info);
                    }
                  }}
                  data-testid={`generated-file-${f.name}`}
                >
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-[var(--c-border)] bg-[var(--c-bg-card)] text-xs font-mono text-[var(--c-text-tertiary)]">
                    {'</>'}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col items-start">
                    <span className="truncate text-sm font-medium text-[var(--c-text-heading)]">{displayName}</span>
                    <span className="text-xs text-[var(--c-text-tertiary)]">Code · {ext}</span>
                  </div>
                </div>
                <div data-testid={`generated-file-actions-${f.filePath}`} className="flex shrink-0 items-center gap-1">
                  {isEditableArtifact({ title: f.name, filePath: f.filePath }) && (
                    <ArtifactEditButton info={info} onArtifactClick={onArtifactClick} />
                  )}
                  <ArtifactKbButton artifactId={f.filePath} title={f.name} filePath={f.filePath} />
                  <ArtifactOpenButton info={info} onArtifactClick={onArtifactClick} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function AssistantMessageBubble({message}:{message:AssistantMessage}){return <article data-testid="assistant-proactive-message" data-message-id={message.id} data-assistant-focus-target={message.kind==='morning'?true:undefined} className="max-w-[663px] text-sm leading-relaxed text-[var(--c-text-primary)]"><div className="mb-2 flex items-center gap-3 text-xs text-[var(--c-text-tertiary)]"><span>{message.title}</span><time dateTime={new Date(message.createdAt).toISOString()}>{new Date(message.createdAt).toLocaleString()}</time></div><div className="whitespace-pre-wrap break-words select-text">{message.text}</div></article>;}
