import {assertNodeChildRuntimeFilesKnown} from '../../src/runtime/node-child-runtime.js';
import {createDesktopScopedControlSources,desktopScopedKSwarmOptions} from './desktop-scoped-control-sources.js';
import {readAssistantAutomationContext} from './assistant-automation-context.js';
import {DEFAULT_PERSONAL_ASSISTANT_ID} from './assistant-types.js';
import {AssistantAnalysisSettings} from './assistant-analysis-settings.js';
import {bootstrapDesktopAssistantAnalysisProvider,checkDesktopAssistantAnalysisProviderSupport} from './assistant-analysis-provider.js';
import {prepareAssistantAnalysisResources,restoreAssistantAnalysisResources} from './assistant-analysis-resources.js';
import {readAssistantModelConfiguration} from '../../src/runtime/assistant/model-identity.js';
import {createAssistantQualityProduct} from './assistant-quality-product.js';
import {createAssistantQualityFilePorts} from './assistant-quality-files.js';
import type {AssistantDesktopSnapshotPorts} from './assistant-desktop-snapshot.js';
import {AssistantPeriodicRuntime,commitOrdinaryAssistantCheck} from './assistant-periodic-runtime.js';
import {AssistantPeriodicPolicyService} from './assistant-periodic-policy.js';
import {AssistantLaunchService} from './assistant-launch-service.js';
import {AssistantActionService} from './assistant-action-service.js';
import {readAssistantTaskMetadata} from './assistant-task-source.js';
import {completeAssistantSource,readAssistantKSwarmProjects} from './assistant-source-ports.js';
import {readInstalledCurrentOwner} from '../../src/runtime/verification/installed-owner-state.js';
import {completionConsumerOwner} from '../../src/runtime/verification/completion-consumer-owner.js';
import {createAssistantRuntimeCollector} from './assistant-runtime-collector.js';
import {getDecisionModelService} from './decision-model-service.js';
import { createDesktopServiceReadiness } from './desktop-service-readiness.js';
import { desktopServiceUrl } from './desktop-service-discovery.js';
import {AssistantMorningNotificationLedger,createAssistantMorningDelivery} from './assistant-morning-delivery.js';
import {MemoryCredentialSettingsStore} from './memory-credential-settings.js';
import {createCredentialInputOwner} from './credential-input-consumers.js';
import {registerCredentialInputIpc} from './credential-input-ipc.js';
import {readProtectedJson} from '../../src/utils/protected-json-async.js';
import { createDesktopAssistantInbox } from './desktop-assistant-inbox.js';
import {defaultKimDecisionRuntime} from '../../src/ai/kim/runtime.js';
import {registerKimDecisionIpc} from './kim-decision-typed-ipc.js';
import { registerAssistantInboxIpc } from './assistant-inbox-ipc.js';
import { MailAccountStore } from './mail-account-store.js';
import { MailConnectorService } from './mail-connector-service.js';
import { registerMailConnectorIpc } from './mail-connector-typed-ipc.js';
import { EnterpriseCliConnectorService } from './enterprise-cli-service.js';
import { registerEnterpriseCliIpc } from './enterprise-cli-typed-ipc.js';
import { configureInstalledEnterpriseClis } from '../../src/runtime/enterprise-cli-runtime.js';
import { YzjCliAuthService } from './yzj-cli-auth-service.js';
import { registerYzjCliAuthIpc, isYzjCliAuthSenderAllowed } from './yzj-cli-auth-typed-ipc.js';
import {bindOriginalMainDshBrokerService} from './broker-protected-service-binding.js';
import {createDesktopDispatchLaunchCapsule} from './default-dispatch-native-bootstrap.js';
import {registerDefaultDispatchIpc} from './default-dispatch-typed-ipc.js';
import { registerKswarmStatusReadonlyIpc } from './runtime-status-readonly-typed-ipc.js';
import { createAutomationConfigOwner } from './automation-config-owner.js';
import { configureBundledYzjCli } from '../../src/runtime/bundled-yzj-cli.js';
import { registerAutomationConfigIpc } from './automation-config-typed-ipc.js';
import { createMobileRelaySignInOwner } from './mobile-relay-signin.js';
import {createOriginalMobileDisclosureOwner} from './mobile-disclosure-owner.js';
import { registerMobileSignInIpc } from './mobile-signin-typed-ipc.js';
import { captureIpcData } from './ipc-data-snapshot.js';
import { createDesktopServiceControl } from './desktop-service-control.js';
import { registerServiceControlIpc } from './service-control-typed-ipc.js';
import { registerMobileReadonlyIpc, captureMobileRelayStatus } from './mobile-readonly-typed-ipc.js';
import { registerUpdaterIpc } from './updater-typed-ipc.js';
import { registerRecorderWindowIpc } from './recorder-window-typed-ipc.js';
import {registerConnectorsIpc} from './connectors-typed-ipc.js';
import {registerScheduledTimedActionIpc} from './scheduled-timed-action-typed-ipc.js';
import type {IpcHandleRegistrar,IpcHandlerListener} from './shutdown-aware-ipc-main.js';
import { registerThreadMetadataIpc } from './thread-metadata-typed-ipc.js';
import { registerDesktopSmallConfigIpc } from './desktop-small-config-typed-ipc.js';
import type { ThreadMetadataSnapshotDto } from '../shared/thread-metadata-ipc-contract.js';
import { createDesktopKSwarmService, startDesktopKSwarmService, startDesktopKSwarmServiceDegrading } from './kswarm-service-lifetime.js';
import {createDesktopWriterControlLaunchCapsule} from './kswarm-writer-control-native-bootstrap.js';
import {createKSwarmWriterControlService} from './kswarm-writer-control-service.js';
import {registerKSwarmWriterControlIpc} from './kswarm-writer-control-typed-ipc.js';
import { registerDesktopBeforeQuit, disposeDesktopLifetimeSteps } from './desktop-before-quit.js';
import { assertStandardIpcPromise } from './ipc-native-promise.js';
import {deferLoopArtifactPickerWindowDestroy} from './loop-artifact-save-picker.js';
import {createLoopOutputService,registerLoopOutputIpc} from './loop-output-service.js';
import {createLoopCurrentViews,registerLoopCurrentViewIpc} from './loop-current-views.js';
import {createLoopTimedCompletionHost} from './loop-timed-completion.js';
import {withDesktopBootstrapWriter} from './desktop-bootstrap-writer.js';
import { startDesktopTaskRecovery } from './desktop-startup-task-recovery.js';
import {createDesktopLoopPublicationService} from './loop-desktop-publication-service.js';
import {registerLoopPublicationIpc,createLoopPublicationIpcAuthorizer} from './loop-publication-ipc.js';
import {createLoopPublicationShutdownOwner} from './loop-publication-shutdown.js';
import {createShutdownAwareTimedActionService} from './timed-action-service-lifetime.js';
import { scheduledRunPresentation } from './scheduled-run-presentation.js';
import {createScheduledTaskDeliveryReconciler} from './scheduled-task-delivery.js';
import type {ScheduledTaskDueEvent} from '../shared/scheduled-task-due-event.js';
import { registerHarnessOptimizationIpc } from './harness-optimization-ipc.js';
import {registerUnavailableDshSettingsIpc,registerDshSettingsIpc} from './dsh-settings-typed-ipc.js';
import {readOriginalProductionRootResourceQualification} from './root-resource-production-qualification.js';
import {createOriginalMainDshServiceSources,prepareOriginalMainDshServiceSources,readOriginalMainDshPreparedSources,closeOriginalMainDshStartupSources} from './main-dsh-service-sources.js';
import {bindOriginalMainDshKSwarmService} from './kswarm-protected-service-binding.js';
import {composeOriginalMainDshRuntime,readOriginalMainDshRuntimeBinding,startOriginalMainDshRuntimePolling,rejectOriginalMainDshRuntimeStartup} from './main-dsh-runtime-composition.js';
import {createMainDshControlSource} from './main-dsh-control-source.js';
import {createMainMaterialSource,sealAndDrainMainMaterialSource} from './main-material-source.js';
import {resolveDesktopServiceScope} from './desktop-service-scope.js';
import {resolveDesktopMainIdentity,mainDshScopeAvailable} from './desktop-main-identity.js';
import {prepareCollaborationRoomDefaults} from './collaboration-room-defaults.js';
import { resolveKSwarmProjectWorkerCapacity } from './kswarm-execution-clock.js';
import { registerCredentialMigrationPrompt, retryCredentialUnlock } from '../../src/utils/mac-credential-session.js';
import { app, safeStorage, BrowserWindow, dialog, ipcMain, session, shell, nativeImage, Menu, powerMonitor, screen } from 'electron';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import {
  createDesktopServices,
  startOriginalMainDshServicesRecovery,
  startOriginalMainDshServicesRemoteRecovery,
  getDesktopMemoryBackend,
  closeDesktopMemoryStore,
  getDesktopMemoryStore,
  resumeOneScriptWorkflow,
} from './desktop-services.js';
import { createDesktopRuntimeActionService } from './runtime-action-service.js';
import { registerRuntimeActionIpc } from './runtime-action-typed-ipc.js';
import { onSkillCatalogChanged } from './skill-catalog-invalidation.js';
import { registerDesktopIpc } from './ipc.js';
import {
  buildBrowserWindowOptions,
  isAllowedNavigationUrl,
  isAllowedShellExternalUrl,
  isTrustedDesktopRendererUrl,
  resolveLocalFileOpenPath,
} from './security.js';
import {
  readMediaTypesFromPermissionDetails,
  shouldAllowDesktopRendererPermission,
} from './desktop-permission-policy.js';
import {
  findIntentBrokerProtocolUrl,
  registerIntentBrokerProtocolClient,
} from './intent-broker-protocol.js';
import { resolveDesktopDockIconPath, resolveDesktopWindowIconPath } from './window-icon.js';
import {
  attachCloseToMinimize,
  attachWindowRepaintHandlers,
  removeWindowsWindowMenu,
  restoreExistingWindow,
} from './window-lifecycle.js';
import { setupMenuBar, destroyMenuBar } from './menubar.js';
import { setupAutoUpdater, checkForUpdates, createUpdaterHandoff, completeUpdaterHandoff, getUpdateStatus } from './updater.js';
import { createOnceNotice } from './activity-owner-startup.js';
import { ACTIVITY_OWNER_RUNTIME_UPGRADE_REQUIRED } from './activity-owner-runtime-upgrade.js';
import { resolveKSwarmServiceLogRoot, type KSwarmService } from './kswarm-service.js';
import {
  deployBundledPluginFiles,
  resolveBundledPluginsDir,
  prepareBundledPluginPythonRuntime,
} from './deploy-bundled-plugins.js';
import { DesktopShutdownGate, ShutdownAwareIpcMain } from './shutdown-aware-ipc-main.js';
import { DesktopShutdownCoordinator, type IngressOwner, type DurableStoreOwner } from './desktop-shutdown-coordinator.js';
import { PluginProviderRuntimeFacade } from './plugin-provider-runtime-facade.js';
import { TimedActionStore } from './timed-action-store.js';
import { ThreadMetaStore } from './thread-meta-store.js';
import { TimedActionService } from './timed-action-service.js';
import { TimedActionScheduler } from './timed-action-scheduler.js';
import { createDesktopTimedActionExecutors } from './timed-action-executors.js';
import {createRoomScheduledTaskDispatch} from './room-scheduled-task.js';
import { createElectronDesktopNotificationPort } from './desktop-notifications.js';
import {
  createMeetingRecorderWindowController,
  type MeetingRecorderSessionState,
  type MeetingRecorderWindowController,
  type MeetingRecorderWindowMode,
} from './meeting-recorder-window.js';
import { createDesktopLoopRuntime } from './loop-executor.js';
import { createDesktopLoopLLMPort } from './loop-llm-port-impl.js';
import { DesktopExecutionCoordinator } from './desktop-execution-coordinator.js';
import { DesktopApplicationWindowOwner } from './desktop-application-window-owner.js';
import { AssistantService } from './assistant-service.js';
import { AssistantController, createAssistantCandidatePromotionTargets } from './assistant-controller.js';
import {createAssistantDerivedMainPorts} from './assistant-derived-main.js';
import { createAssistantPublicationContextReader } from './assistant-publication-context.js';
import { ASSISTANT_EVENING_LOOP_ID, ASSISTANT_MORNING_LOOP_ID } from './assistant-types.js';
import { createAssistantRuntime } from './assistant-runtime.js';
import { createAssistantDesktopSnapshotReader } from './assistant-desktop-snapshot.js';
import { createLoopExecutionAdapter } from './loop-execution-adapter.js';
import { createKSwarmTeamService } from './kswarm-team-service.js';
import {
  createKSwarmSemanticService,
  createProjectCapabilityNeedsProposalPort,
} from './kswarm-semantic-service.js';
import { registerSemanticDesktopIpc } from './semantic-ipc.js';
import { createCollaborationRoomService } from './collaboration-room-service.js';
import { createHash, randomUUID } from 'node:crypto';
import { createCollaborationRoomBrokerClient } from './collaboration-room-broker-client.js';
import { setRoomHistoryBrokerClient } from './room-history-page-tool.js';
import { createRoomProjectSagaJournal } from './collaboration-room-saga-journal.js';
import { createCollaborationRoomWakeDispatcher,bindOriginalScopedRoomWakeDispatcher } from './collaboration-room-wake-dispatcher.js';
import { RoomWorkspaceLocalStore } from './room-workspace-local.js';
import { createRoomWorkspaceService } from './room-workspace-service.js';
import { createRoomWorkspaceBrokerClient } from './room-workspace-broker-client.js';
import { createRoomWorkspaceRuntime } from './room-workspace-runtime.js';
import { createRoomExecutionRouter } from './room-execution-router.js';
import { createRoomExternalDiscussionAdapter } from './room-external-discussion-adapter.js';
import { createRoomWorkspaceRecovery } from './room-workspace-recovery.js';
import { createRoomWorkspaceProjectAdapter } from './room-workspace-project-adapter.js';
import { createRoomProjectScopeGuard } from './room-project-scope-guard.js';
import { registerRoomWorkspaceIpc } from './room-workspace-ipc.js';
import { acquireWorkspaceMutationOwner } from './room-workspace-owner.js';
import { ensureRoomWorkspaceProtocol } from './room-workspace-protocol.js';
import { attachContextApplicationNavigation } from './context-continuity/application-navigation.js';
import { registerContextProtocol } from './context-continuity/navigation.js';
import { buildAutomationOverviewSnapshot } from './automation-overview.js';
import { attachDesktopContextMenu } from './context-menu.js';
import {
  createKSwarmRuntimeBridge,
  createKSwarmRuntimeBridgeBrokerClient,
  submitKSwarmRuntimeResultToBroker,
  submitKSwarmWorkflowNodeResultToBroker,
} from './kswarm-runtime-bridge.js';
import { XIAOK_DESKTOP_HOST_PARTICIPANT_ID, XIAOK_WORKER_SEED_ID } from '../shared/kswarm-seed-contract.js';
import { startKSwarmStreamWhenReady, KSwarmStreamBridge } from './kswarm-stream-bridge.js';
import { registerKSwarmProxy } from './kswarm-ipc-proxy.js';
import { configureDefaultRemoteDebugging } from './remote-debugging.js';
import {
  buildMobilePairingPayload,
  createMobileBonjourAdvertiser,
  createMobileGateway,
  resolveMobileGatewayHost,
  startMobileGatewayDiscovery,
  loadOrCreateMobileIdentity,
  type MobileApprovalDecision,
  type MobileArtifactPreview,
  type MobileChatMessage,
} from './mobile-gateway.js';
import {
  createMobileRelayBridge,
  loadMobileRelayConfig,
  type MobileRelayStatus,
} from './mobile-relay.js';
import {
  buildMobileSnapshotFromSources,
  collectKSwarmProjectArtifacts,
  resolveMobileApprovalAnswer,
  type KSwarmProjectLike,
  type MobileProjectArtifactRecord,
} from './mobile-snapshot.js';
import type { TaskSnapshot } from '../../src/runtime/task-host/types.js';
import { recoverTaskSnapshotSync } from '../../src/runtime/task-host/snapshot-store.js';
import { configureSafeCrashCapture } from '../../src/utils/crash-reporter.js';

// K3 reasoning is task-local heap state. Disable Electron Crashpad before
// app readiness so it cannot be copied into a minidump.
app.commandLine.appendSwitch('disable-crash-reporter');
app.commandLine.appendSwitch('disable-breakpad');
configureSafeCrashCapture();

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * 必须在任何 `app.setName()` 之前解析，且全进程只解析一次。
 *
 * Chromium 的 PathService 缓存 `DIR_USER_DATA`：首次读取即固化。而下面
 * `app.setName('xiaok')` 会把它改成 `~/Library/Application Support/xiaok`，
 * 那个目录在真实机器上已被另一个应用占用。在钉住之前，路径还正确的唯一原因是
 * 一句模块作用域的 `debugMain()` 恰好先读了它 —— 也就是删掉一行日志就会搬走
 * 用户的知识库和会话数据。`tests/main/user-data-path-invariant.test.ts` 守这条。
 */
const USER_DATA_DIR = app.getPath('userData');
let mainWindow: BrowserWindow | null = null;
let meetingRecorderController: MeetingRecorderWindowController | null = null;
/**
 * Design v58 §5.5: the only holder of the raw Electron `ipcMain`. Every invoke
 * — reads included — takes a shutdown-gate token, so no hand-maintained
 * mutation allowlist can miss an entry point.
 */
const desktopShutdownGate = new DesktopShutdownGate();
const shutdownAwareIpc = new ShutdownAwareIpcMain(ipcMain, desktopShutdownGate, authorizeDesktopInvoke);

function authorizeDesktopInvoke(event: Electron.IpcMainInvokeEvent): void {
  try {
    const sender = event.sender;
    if (!sender || sender.isDestroyed()) throw new Error('desktop_user_sender_forbidden');
    const ownedMain = mainWindow && !mainWindow.isDestroyed() && sender === mainWindow.webContents;
    if (!ownedMain && meetingRecorderController?.ownsWebContents(sender) !== true) {
      throw new Error('desktop_user_sender_forbidden');
    }
    const frame = event.senderFrame;
    if (!frame || frame !== sender.mainFrame || !isTrustedDesktopRendererUrl(frame.url, {
      rendererFile: join(__dirname, '../../../renderer/index.html'),
      devServer: process.env['XIAOK_DESKTOP_DEV_SERVER'],
    })) throw new Error('desktop_user_sender_forbidden');
  } catch {
    // Teardown failures are unavailable caller facts, never an admission grant.
    throw new Error('desktop_user_sender_forbidden');
  }
}

/**
 * Design v58 §4: created synchronously before any service or gateway, never
 * replaced. Static gateways capture this identity and get a structured
 * unavailable result until `start()` runs.
 */
const pluginProviderRuntime = new PluginProviderRuntimeFacade();

// Standard bootstrap only; genuine Main async producer, not arbitrary thenables.
const McpNativePromise = Promise;
const mcpPromiseGlobal = globalThis;
const mcpPromiseOwnDescriptor = Object.getOwnPropertyDescriptor;
const mcpPromisePrototype = McpNativePromise.prototype;
const mcpPromiseInitialThen = mcpPromiseOwnDescriptor(mcpPromisePrototype, 'then');
const mcpPreProducerWitness = new McpNativePromise<void>(resolve => resolve());
function assertMcpRegistrationPromiseAmbient(): void {
  // Reuse the real descriptor witness FIRST, before any gate/callback/effect.
  assertStandardIpcPromise(mcpPreProducerWitness, 'mcp_registration_promise_contract');
  const globalPromise = mcpPromiseOwnDescriptor(mcpPromiseGlobal, 'Promise');
  const currentThen = mcpPromiseOwnDescriptor(mcpPromisePrototype, 'then');
  if (!globalPromise || !('value' in globalPromise) || globalPromise.value !== McpNativePromise
    || !mcpPromiseInitialThen || !currentThen || !('value' in mcpPromiseInitialThen) || !('value' in currentThen)
    || currentThen.value !== mcpPromiseInitialThen.value || currentThen.writable !== mcpPromiseInitialThen.writable
    || currentThen.enumerable !== mcpPromiseInitialThen.enumerable || currentThen.configurable !== mcpPromiseInitialThen.configurable) {
    throw Error('mcp_registration_promise_contract');
  }
}
/** Main-only callback ownership. Native await still reads raw.constructor:
 * hostile own constructor, foreign raw and mid-producer mutation are unsupported. */
function startOwnedMcpRegistration(options: {
  isOpen(): boolean;
  acquireWriter(): { release(): void };
  registerFinalLifetime(dispose: () => Promise<void>): void;
  register(): Promise<{ dispose: () => Promise<void> }>;
  startBridge(): void;
  reportRegistrationFailure(error: unknown): void;
  reportOwnershipFailure(error: unknown): void;
}): { registered: Promise<boolean>; dispose(): Promise<void> } {
  assertMcpRegistrationPromiseAmbient();
  if (!options.isOpen()) throw Error('mcp_registration_shutdown');
  const writer = options.acquireWriter();
  let resolveReady!: (dispose: (() => Promise<void>) | undefined) => void;
  let rejectReady!: (error: unknown) => void;
  const ready = new McpNativePromise<(() => Promise<void>) | undefined>((resolve, reject) => {
    resolveReady = resolve; rejectReady = reject;
  });
  let resolveRegistered!: (value: boolean) => void, rejectRegistered!: (error: unknown) => void;
  const registered = new McpNativePromise<boolean>((resolve, reject) => {
    resolveRegistered = resolve; rejectRegistered = reject;
  });
  // Native-await observers, attached before producer; original promises retained.
  void (async () => { try { await ready; } catch (error) { try { options.reportOwnershipFailure(error); } catch {} } })();
  void (async () => { try { await registered; } catch (error) { try { options.reportOwnershipFailure(error); } catch {} } })();
  let disposal: Promise<void> | undefined;
  const dispose = (): Promise<void> => {
    if (disposal) return disposal;
    let complete!: () => void, fail!: (error: unknown) => void;
    const closing = new McpNativePromise<void>((resolve, reject) => { complete = resolve; fail = reject; });
    disposal = closing; // Memoize before observer body, never self-capture a pending local.
    void (async () => {
      try { const returnedDispose = await ready; await returnedDispose?.(); complete(); }
      catch (error) { fail(error); }
    })();
    return closing;
  };
  try { options.registerFinalLifetime(dispose); }
  catch (error) {
    rejectReady(error); rejectRegistered(error);
    try { writer.release(); } catch (releaseError) { try { options.reportOwnershipFailure(releaseError); } catch {} }
    throw error;
  }
  void (async () => {
    let value = false, failure: { reason: unknown } | undefined;
    try {
      let outcome: { ok: true; result: { dispose: () => Promise<void> } } | { ok: false; error: unknown };
      try {
        if (!options.isOpen()) throw Error('mcp_registration_shutdown');
        const raw = options.register(); // Exact known-native async output, captured before await.
        outcome = { ok: true, result: await raw };
      } catch (error) { outcome = { ok: false, error }; }
      if (outcome.ok) {
        resolveReady(outcome.result.dispose);
        if (options.isOpen()) options.startBridge();
        value = true;
      } else {
        const openAtFailure = options.isOpen();
        if (openAtFailure) resolveReady(undefined); else rejectReady(outcome.error);
        options.reportRegistrationFailure(outcome.error);
        if (openAtFailure && options.isOpen()) options.startBridge();
      }
    } catch (error) {
      failure = { reason: error }; rejectReady(error);
    }
    // No downstream lifetime dependency; settle status only after release.
    try { writer.release(); } catch (error) { failure = { reason: error }; rejectReady(error); }
    if (failure) rejectRegistered(failure.reason); else resolveRegistered(value);
  })();
  return { registered, dispose };
}

/**
 * Design v58 §5.5: the only Xiaok-owned `before-quit` owner. Registered at module
 * scope so a quit during startup is still ordered; the lifetime disposer is
 * attached once `createWindow()` has built the per-process resources.
 */
const desktopLifetimeSteps: Array<{ name: string; run: () => Promise<void> }> = [];
const desktopFinalLifetimeSteps: Array<{ name: string; run: () => Promise<void> }> = [];
function registerLifetimeDisposerStep(name: string, run: () => Promise<void>): void {
  desktopLifetimeSteps.push({ name, run });
}
const desktopIngressOwners: IngressOwner[] = [];
const desktopDurableStores: DurableStoreOwner[] = [{name:'packaged-node-runtime-files',async close(){assertNodeChildRuntimeFilesKnown();}}];
const desktopShutdownCoordinator = new DesktopShutdownCoordinator({
  gate: desktopShutdownGate,
  providerRuntime: pluginProviderRuntime,
  ingressOwners: desktopIngressOwners,
  durableStores: desktopDurableStores,
  destroyWindows: () => {
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed() && !deferLoopArtifactPickerWindowDestroy(win)) win.destroy();
    }
  },
  disposeLifetimeResources: async () => {
    // Each step runs at most once, in registration order; a failing step never
    // skips the rest (design §5.5 phase ⑥ independent cleanup).
    await disposeDesktopLifetimeSteps([
      ...desktopLifetimeSteps.splice(0), ...desktopFinalLifetimeSteps.splice(0),
    ], (name, error) => {
      debugMain(`lifetime disposer step failed: ${name}`, error instanceof Error ? error.message : String(error));
    });
  },
  releaseMainSourcePin: async () => {
    // Stage 3 wiring: the trusted source resolver installs the real release here
    // once it owns a pin; before that there is nothing to release.
  },
  continuation: () => {
    app.quit();
  },
});
/**
 * Two-phase install handoff. `platformClass` follows the real electron-updater
 * class: darwin instantiates `MacUpdater` (sticky pending, no retry once the
 * wrapper was entered), every other installer goes through `BaseUpdater`.
 */
const updaterHandoff = createUpdaterHandoff();

registerDesktopBeforeQuit(app, desktopShutdownCoordinator, updaterHandoff, completeUpdaterHandoff, error => {
  debugMain('updater quit hook failed', error instanceof Error ? error.message : String(error));
});

const MAX_MOBILE_ARTIFACT_FILE_BYTES = 20 * 1024 * 1024;

function debugMain(message: string, extra?: unknown): void {
  const suffix = extra === undefined ? '' : ` ${JSON.stringify(extra)}`;
  const line = `[main-debug] ${message}${suffix}`;
  try {
    const logDir = join(USER_DATA_DIR, 'logs');
    mkdirSync(logDir, { recursive: true });
    appendFileSync(join(logDir, 'main-debug.log'), `${new Date().toISOString()} ${line}\n`);
  } catch {}
  console.log(line);
}

function registerDesktopPermissionHandlers(options: {
  devServer?: string;
  rendererFile: string;
}): void {
  const isTrustedMainRenderer = (webContents: Electron.WebContents | null): boolean => (
    webContents === mainWindow?.webContents
      && isTrustedDesktopRendererUrl(webContents?.getURL() ?? '', options)
  );
  session.defaultSession.setPermissionCheckHandler((webContents, permission, _requestingOrigin, details) => {
    return shouldAllowDesktopRendererPermission({
      permission,
      mediaTypes: readMediaTypesFromPermissionDetails(details),
      isMainWindowWebContents: isTrustedMainRenderer(webContents),
      isMeetingRecorderWebContents: meetingRecorderController?.ownsWebContents(webContents) === true,
    });
  });
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback, details) => {
    callback(shouldAllowDesktopRendererPermission({
      permission,
      mediaTypes: readMediaTypesFromPermissionDetails(details),
      isMainWindowWebContents: isTrustedMainRenderer(webContents),
      isMeetingRecorderWebContents: meetingRecorderController?.ownsWebContents(webContents) === true,
    }));
  });
}

function readRecentTaskSnapshots(dataRoot: string, limit = 20): TaskSnapshot[] {
  const snapshotDir = join(dataRoot, 'tasks', 'snapshots');
  if (!existsSync(snapshotDir)) return [];
  return readdirSync(snapshotDir)
    .filter(name => name.endsWith('.json'))
    .map(name => {
      const filePath = join(snapshotDir, name);
      return { filePath, mtimeMs: statSync(filePath).mtimeMs };
    })
    .sort((a, b) => b.mtimeMs - a.mtimeMs)
    .slice(0, limit)
    .flatMap(({ filePath }) => {
      try {
        const taskId = basename(filePath, '.json');
        const snapshot = recoverTaskSnapshotSync(join(dataRoot, 'tasks'), taskId);
        return snapshot ? [snapshot] : [];
      } catch {
        return [];
      }
    });
}

function findMobileArtifactPreview(snapshots: readonly TaskSnapshot[], artifactId: string): MobileArtifactPreview | null {
  for (const snapshot of snapshots) {
    for (const artifact of snapshot.result?.artifacts ?? []) {
      if (artifact.artifactId !== artifactId) continue;
      return buildArtifactPreview({
        artifact: {
          id: artifact.artifactId,
          name: artifact.title || artifact.filePath?.split(/[\\/]/).pop() || artifact.artifactId,
          kind: mapMobileArtifactKind(artifact.kind),
          source: snapshot.taskId,
          status: 'ready',
          previewAvailable: artifact.previewAvailable,
          mimeType: artifact.mimeType,
          sizeBytes: artifact.sizeBytes,
        },
        filePath: artifact.filePath,
        previewAvailable: artifact.previewAvailable,
        mimeType: artifact.mimeType,
        kind: artifact.kind,
      });
    }

    for (const event of snapshot.events) {
      if (event.type !== 'artifact_recorded' || event.artifactId !== artifactId) continue;
      return buildArtifactPreview({
        artifact: {
          id: event.artifactId,
          name: event.label || event.filePath.split(/[\\/]/).pop() || event.artifactId,
          kind: mapMobileArtifactKind(event.kind),
          source: snapshot.taskId,
          status: 'ready',
          previewAvailable: event.previewAvailable,
          mimeType: event.mimeType,
        },
        filePath: event.filePath,
        previewAvailable: event.previewAvailable,
        mimeType: event.mimeType,
        kind: event.kind,
      });
    }
  }
  return null;
}

async function findKSwarmMobileArtifactPreview(
  kswarmService: KSwarmService,
  artifactId: string,
): Promise<MobileArtifactPreview | null> {
  const projects = await fetchKSwarmProjectsForMobile(kswarmService).catch(() => []);
  for (const project of projects) {
    for (const artifact of collectKSwarmProjectArtifacts(project)) {
      if (artifact.id !== artifactId) continue;
      const { filePath: _filePath, artifactPath: _artifactPath, ...artifactSummary } = artifact;
      return buildArtifactPreview({
        artifact: artifactSummary,
        filePath: resolveKSwarmArtifactFilePath(project, artifact),
        previewAvailable: artifact.previewAvailable,
        mimeType: artifact.mimeType,
        kind: artifact.kind,
      });
    }
  }
  return null;
}

function buildArtifactPreview(input: {
  artifact: unknown;
  filePath?: string;
  previewAvailable?: boolean;
  mimeType?: string;
  kind: string;
}): MobileArtifactPreview | null {
  const contentType = input.mimeType || contentTypeForArtifactKind(input.kind);
  const fileExists = Boolean(input.filePath && existsSync(input.filePath));
  if (!input.previewAvailable && !fileExists) return null;
  const preview: MobileArtifactPreview = {
    artifact: input.artifact,
    contentType,
  };
  if (!input.filePath || !fileExists) return preview;

  preview.fileName = basename(input.filePath);
  if (isTextPreviewKind(input.kind, contentType)) {
    preview.text = readFileSync(input.filePath, 'utf8').slice(0, 200_000);
    return preview;
  }

  if (isSystemPreviewFileKind(input.kind, contentType)) {
    const size = statSync(input.filePath).size;
    if (size <= MAX_MOBILE_ARTIFACT_FILE_BYTES) {
      preview.dataBase64 = readFileSync(input.filePath).toString('base64');
    }
  }
  return preview;
}

function mapMobileArtifactKind(kind: string): string {
  if (kind === 'pptx' || kind === 'pdf' || kind === 'html' || kind === 'image' || kind === 'text' || kind === 'markdown') {
    return kind;
  }
  return 'other';
}

function contentTypeForArtifactKind(kind: string): string {
  if (kind === 'markdown') return 'text/markdown';
  if (kind === 'html') return 'text/html';
  if (kind === 'text') return 'text/plain';
  if (kind === 'pdf') return 'application/pdf';
  if (kind === 'pptx') return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
  return 'application/octet-stream';
}

function isTextPreviewKind(kind: string, contentType: string): boolean {
  return kind === 'markdown'
    || kind === 'text'
    || kind === 'html'
    || contentType.startsWith('text/')
    || contentType === 'application/json';
}

function isSystemPreviewFileKind(kind: string, contentType: string): boolean {
  return kind === 'pdf'
    || kind === 'pptx'
    || kind === 'image'
    || contentType === 'application/pdf'
    || contentType.startsWith('image/')
    || contentType.includes('officedocument');
}

async function fetchKSwarmProjectsForMobile(kswarmService: KSwarmService): Promise<KSwarmProjectLike[]> {
  const status = kswarmService.getStatus();
  if (!status.running || !status.port) return [];
  const response = await fetch(`http://127.0.0.1:${status.port}/projects`);
  if (!response.ok) return [];
  const body = await response.json() as { projects?: KSwarmProjectLike[] };
  return Array.isArray(body.projects)
    ? body.projects.map(project => ({
      ...project,
      workspaceArtifacts: [
        ...arrayValue(project.workspaceArtifacts),
        ...readKSwarmWorkspaceArtifacts(project),
      ],
    }))
    : [];
}

function readKSwarmWorkspaceArtifacts(project: KSwarmProjectLike): unknown[] {
  const workFolder = typeof project.workFolder === 'string' && project.workFolder.trim()
    ? project.workFolder.trim()
    : '';
  if (!workFolder) return [];
  const artifactsDir = join(workFolder, 'artifacts');
  if (!existsSync(artifactsDir)) return [];

  try {
    return readdirSync(artifactsDir)
      .sort()
      .flatMap(name => {
        const filePath = join(artifactsDir, name);
        const stats = statSync(filePath);
        if (!stats.isFile()) return [];
        const kind = artifactKindFromFileName(name);
        const mimeType = contentTypeForArtifactKind(kind);
        return [{
          path: `artifacts/${name}`,
          filePath,
          label: name,
          kind,
          mimeType,
          sizeBytes: stats.size,
          previewAvailable: isTextPreviewKind(kind, mimeType),
        }];
      });
  } catch {
    return [];
  }
}

function resolveKSwarmArtifactFilePath(
  project: KSwarmProjectLike,
  artifact: MobileProjectArtifactRecord,
): string | undefined {
  if (artifact.filePath) return artifact.filePath;
  const artifactPath = artifact.artifactPath;
  const workFolder = typeof project.workFolder === 'string' && project.workFolder.trim()
    ? project.workFolder.trim()
    : '';
  if (!artifactPath || !workFolder) return undefined;
  return artifactPath.startsWith('/')
    ? artifactPath
    : join(workFolder, artifactPath);
}

function artifactKindFromFileName(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('.md') || lower.endsWith('.markdown')) return 'markdown';
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'html';
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.pptx')) return 'pptx';
  if (/\.(png|jpg|jpeg|webp|gif|svg)$/.test(lower)) return 'image';
  if (/\.(txt|log|json|csv|xml|yaml|yml)$/.test(lower)) return 'text';
  return 'other';
}

function arrayValue(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

// Suppress EPIPE errors from console.log after stdout pipe closes
process.on('uncaughtException', (err) => {
  if ((err as NodeJS.ErrnoException).code === 'EPIPE') return;
  console.error('[main] uncaughtException:', err);
});
process.on('unhandledRejection', (reason) => {
  console.error('[main] unhandledRejection:', reason);
});
process.on('exit', (code) => {
  debugMain('process exit', { code });
});
const remoteDebuggingConfig = configureDefaultRemoteDebugging(app.commandLine, process.argv, {
  isPackaged: app.isPackaged,
  env: process.env,
});
debugMain('remote-debugging:configured', remoteDebuggingConfig);
const singleInstanceDisabled = process.env.XIAOK_DESKTOP_DISABLE_SINGLE_INSTANCE === '1';
const singleInstanceLock = singleInstanceDisabled ? true : app.requestSingleInstanceLock();
if (singleInstanceDisabled) {
  debugMain('single-instance-lock:disabled-by-env');
}

const applicationWindowOwner = new DesktopApplicationWindowOwner<BrowserWindow>({
  current: () => mainWindow && !mainWindow.isDestroyed() ? mainWindow : null,
  bootstrap: createInitialWindow,
  createView: createReplacementWindow,
});

function createWindow(): Promise<BrowserWindow> { return applicationWindowOwner.open(); }

/** No services, schedulers, sidecars or IPC are created on this path. */
async function createReplacementWindow(): Promise<BrowserWindow> {
  const preloadPath = join(__dirname, 'preload.cjs');
  const rendererFile = join(__dirname, '../../../renderer/index.html');
  const devServer = process.env['XIAOK_DESKTOP_DEV_SERVER'];
  const window = new BrowserWindow(buildBrowserWindowOptions(preloadPath, {
    platform: process.platform, iconPath: resolveDesktopWindowIconPath(__dirname, process.platform),
  }));
  mainWindow = window;
  removeWindowsWindowMenu(window, process.platform);
  attachDesktopContextMenu(window, Menu);
  configureDesktopView(window, devServer);
  setupMenuBar(window);
  if (process.env.NODE_ENV !== 'development' && !devServer) {
    void setupAutoUpdater(window, (event, diagnostic) => debugMain(`updater:${event}`, diagnostic), { requestSource: 'scheduler' }).catch(error => debugMain('setupAutoUpdater failed', String(error)));
  }
  if (devServer) await window.loadURL(devServer); else await window.loadFile(rendererFile);
  return window;
}

function createInitialWindow(): Promise<BrowserWindow> {
  return withDesktopBootstrapWriter(desktopShutdownGate, createInitialWindowResources);
}

async function createInitialWindowResources(): Promise<BrowserWindow> {
  debugMain('createWindow:start');
  configureBundledYzjCli();
  configureInstalledEnterpriseClis();
  const preloadPath = join(__dirname, 'preload.cjs');
  const rendererFile = join(__dirname, '../../../renderer/index.html');
  const devServer = process.env['XIAOK_DESKTOP_DEV_SERVER'];
  const window = new BrowserWindow(buildBrowserWindowOptions(preloadPath, {
    platform: process.platform,
    iconPath: resolveDesktopWindowIconPath(__dirname, process.platform),
  }));
  debugMain('createWindow:browserWindow-created');
  removeWindowsWindowMenu(window, process.platform);
  attachDesktopContextMenu(window, Menu);
  mainWindow = window;
  configureDesktopView(window, devServer);
  meetingRecorderController ??= createMeetingRecorderWindowController({
    BrowserWindow,
    getMainWindow: () => mainWindow,
    notificationPort: createElectronDesktopNotificationPort(),
    platform: process.platform,
    preloadPath,
    rendererFile,
    devServer,
    screen,
  });
  registerDesktopPermissionHandlers({ rendererFile, devServer });
  const isMainWindowSender = (sender: Electron.WebContents): boolean => sender === mainWindow?.webContents;
  const assistantCrypto: import('./mail-account-store.js').MailSafeStorage = { isEncryptionAvailable: () => safeStorage.isEncryptionAvailable(), encryptString: value => safeStorage.encryptString(value), decryptString: value => safeStorage.decryptString(value), ...(process.platform === 'linux' ? { getSelectedStorageBackend: () => safeStorage.getSelectedStorageBackend() } : {}) };
  let assistantInbox: ReturnType<typeof createDesktopAssistantInbox> | undefined;
  const mailConnectors = new MailConnectorService({store:new MailAccountStore(app.getPath('userData'),assistantCrypto),openExternal:url=>shell.openExternal(url)});
  registerMailConnectorIpc(shutdownAwareIpc, mailConnectors, event => isYzjCliAuthSenderAllowed(event, mainWindow, { rendererFile, devServer }));
  registerLifetimeDisposerStep('mail-connectors', async () => { mailConnectors.dispose(); });
  const yzjCliAuth = new YzjCliAuthService({ openExternal: url => shell.openExternal(url), connectionHistoryPath: join(app.getPath('userData'), 'connectors', 'yzj-cli-connection.json') });
  const enterpriseClis = {
    dingtalk: new EnterpriseCliConnectorService('dingtalk', { openExternal: url => shell.openExternal(url), historyPath: join(app.getPath('userData'), 'connectors', 'dingtalk-connection.json') }),
    feishu: new EnterpriseCliConnectorService('feishu', { openExternal: url => shell.openExternal(url), historyPath: join(app.getPath('userData'), 'connectors', 'feishu-connection.json') }),
    wecom: new EnterpriseCliConnectorService('wecom', { openExternal: url => shell.openExternal(url), historyPath: join(app.getPath('userData'), 'connectors', 'wecom-connection.json') }),
  };
  registerEnterpriseCliIpc(shutdownAwareIpc, enterpriseClis, event => isYzjCliAuthSenderAllowed(event, mainWindow, { rendererFile, devServer }));
  registerLifetimeDisposerStep('enterprise-cli-connectors', async () => { await Promise.all(Object.values(enterpriseClis).map(service => service.dispose())); });
  registerLifetimeDisposerStep('yzj-cli-auth', () => yzjCliAuth.dispose());
  registerYzjCliAuthIpc(shutdownAwareIpc, yzjCliAuth, event => isYzjCliAuthSenderAllowed(event, mainWindow, { rendererFile, devServer }));
  const isRecorderWindowSender = (sender: Electron.WebContents): boolean => (
    meetingRecorderController?.ownsWebContents(sender) === true
  );
  const recorderWindowProducers = new Map<string, IpcHandlerListener>();
  const recorderWindowIpc: IpcHandleRegistrar = { handle(channel, listener) { recorderWindowProducers.set(channel, listener); } };
  recorderWindowIpc.handle('desktop:meetingOpenRecorderWindow', (event, input: { collectionId?: unknown }) => {
    if (!isMainWindowSender(event.sender)) return { ok: false, error: 'unauthorized_sender' };
    if (typeof input?.collectionId !== 'string' || !input.collectionId.trim()) {
      return { ok: false, error: 'collection_id_required' };
    }
    return meetingRecorderController!.open({ collectionId: input.collectionId });
  });
  recorderWindowIpc.handle('desktop:meetingSetRecorderWindowMode', (event, input: { mode?: unknown }) => {
    if (!isRecorderWindowSender(event.sender)) return { ok: false, error: 'unauthorized_sender' };
    const mode = input?.mode;
    if (mode !== 'workbench' && mode !== 'compact' && mode !== 'summary') {
      return { ok: false, error: 'invalid_mode' };
    }
    return meetingRecorderController!.setMode(mode as MeetingRecorderWindowMode);
  });
  recorderWindowIpc.handle('desktop:meetingSetRecorderSessionState', (event, input: { state?: unknown }) => {
    if (!isRecorderWindowSender(event.sender)) return { ok: false, error: 'unauthorized_sender' };
    const state = input?.state;
    if (state !== 'idle' && state !== 'recording' && state !== 'processing' && state !== 'summary') {
      return { ok: false, error: 'invalid_state' };
    }
    return meetingRecorderController!.setSessionState(state as MeetingRecorderSessionState);
  });
  recorderWindowIpc.handle('desktop:meetingNotifyRecorderSummaryReady', (event, input: { title?: unknown }) => {
    if (!isRecorderWindowSender(event.sender)) return { ok: false, error: 'unauthorized_sender' };
    return meetingRecorderController!.notifySummaryReady({
      title: typeof input?.title === 'string' ? input.title : '',
    });
  });
  recorderWindowIpc.handle('desktop:meetingNotifyRecordingSaved', (event, input: { collectionId?: unknown }) => {
    if (!isRecorderWindowSender(event.sender)) return { ok: false, error: 'unauthorized_sender' };
    if (typeof input?.collectionId !== 'string' || !input.collectionId.trim()) {
      return { ok: false, error: 'collection_id_required' };
    }
    return meetingRecorderController!.notifySaved({ collectionId: input.collectionId });
  });
  recorderWindowIpc.handle('desktop:meetingCloseRecorderWindow', (event) => {
    if (!isRecorderWindowSender(event.sender)) return { ok: false, error: 'unauthorized_sender' };
    return meetingRecorderController!.close();
  });
  registerRecorderWindowIpc(shutdownAwareIpc, recorderWindowProducers, { isMainWindowSender, isRecorderWindowSender });
  const { getConfigDir, loadConfig, updateGlobalBackgroundAutoRun } = await import('../../src/utils/config.js');
  const dataRoot = getConfigDir('desktop');
  const harnessUserActor = Object.freeze({ requestSource: 'user' as const, principalId: 'desktop-main-window' });
  // #233: resolve the profile once, before Services writes any scope row; Services gets the same value.
  const mainIdentity=resolveDesktopMainIdentity(dataRoot);
  debugMain(`[context-continuity] profile scope ${mainIdentity.scope} (profile ${mainIdentity.profileId.slice(0,12)})`);
  if(mainIdentity.failure!==undefined)debugMain(`[context-continuity] identity refused, continuity degrades: ${mainIdentity.failure}`);
  const serviceScope=resolveDesktopServiceScope({dataRoot,profileId:mainIdentity.profileId});
  const mainUserControlSource=createMainDshControlSource({windowOwner:applicationWindowOwner,scope:{profileId:serviceScope.profileId,workspaceId:serviceScope.workspaceId},isTrustedUrl:url=>isTrustedDesktopRendererUrl(url,{rendererFile,devServer})});
  desktopIngressOwners.push(mainUserControlSource.ingress);
  if(desktopShutdownCoordinator.isQuitting)mainUserControlSource.seal();
  // Only the original installed profile may enter. There is no env/UI opt-in.
  const dshQualification=readOriginalProductionRootResourceQualification();
  const dshSources=dshQualification.qualified&&mainDshScopeAvailable(mainIdentity)?createOriginalMainDshServiceSources({scope:{profileId:serviceScope.profileId,workspaceId:serviceScope.workspaceId},userSource:mainUserControlSource}):undefined;
  let dshServicesTransferred=false;
  if(dshSources){
    desktopFinalLifetimeSteps.push({name:'main-dsh-startup-sources',async run(){if(!dshServicesTransferred)await closeOriginalMainDshStartupSources(dshSources);}});
    try{await prepareOriginalMainDshServiceSources(dshSources,{dataRoot,profileId:serviceScope.profileId,harnessUserActor});}
    catch(raw){
      try{await closeOriginalMainDshStartupSources(dshSources,{raw});}catch{/* The original Sources retains cleanup faults and all physical tails. */}
      throw raw;
    }
    if(!desktopShutdownGate.isOpen)return window;
  }
  const dshPrepared=dshSources?readOriginalMainDshPreparedSources(dshSources):undefined;
  const scopedControls=createDesktopScopedControlSources({identity:mainIdentity,window,getWindow:()=>mainWindow,
    getScope:()=>({profileId:serviceScope.profileId,workspaceId:createHash('sha256').update(resolve(process.cwd())).digest('hex')}),
    isTrustedUrl:url=>isTrustedDesktopRendererUrl(url,{rendererFile,devServer}),
    registerIngress:owner=>desktopIngressOwners.push(owner),registerFinalStep:step=>desktopFinalLifetimeSteps.push(step)});
  const preparationOwner=scopedControls?.preparationOwner,defaultDispatchController=scopedControls?.defaultDispatchController,writerSource=scopedControls?.writerSource;
  // KSwarm service — manages kswarm server as a child process
  const kswarmService = createDesktopKSwarmService(desktopShutdownCoordinator, desktopFinalLifetimeSteps, {
    activityOwnerPending: Boolean(scopedControls) && !dshPrepared && process.env.XIAOK_CONVERSATION_ACTIVITY !== '0',
    ...(dshPrepared?{ownedDshAdmission:dshPrepared.businessSource.admission}:{}),
    ...desktopScopedKSwarmOptions(scopedControls),
  });
  if (!kswarmService) {writerSource?.seal();defaultDispatchController?.seal();preparationOwner?.seal();return window;}
  if(preparationOwner)try{preparationOwner.bindService(kswarmService);}catch(error){preparationOwner.seal();console.warn('[default-dispatch-preparation] service binding unavailable',error);}
  writerSource?.bindService(kswarmService);defaultDispatchController?.bindService(kswarmService);if(writerSource)desktopIngressOwners.push(writerSource.ingress);
  const defaultDispatchBootstrap=defaultDispatchController?{controller:defaultDispatchController,capsule:createDesktopDispatchLaunchCapsule(defaultDispatchController,kswarmService)}:undefined;
  const writerControlBootstrap=writerSource?{source:writerSource,capsule:createDesktopWriterControlLaunchCapsule({source:writerSource,service:kswarmService,window})}:undefined;
  if(writerSource)registerKSwarmWriterControlIpc(shutdownAwareIpc,createKSwarmWriterControlService({source:writerSource,service:kswarmService}));
  let kswarmStartPromise: Promise<void>;
  registerKswarmStatusReadonlyIpc(shutdownAwareIpc, () => kswarmService.getStatus());
  const runtimeActions = createDesktopRuntimeActionService({
    start: () => kswarmService.start(), stop: () => kswarmService.stop(), restart: () => kswarmService.restart(),
    resumeWorkflowRun: input => resumeOneScriptWorkflow(kswarmService, input.projectId, input.workflowRunId),
  });
  const runtimeActionProducers = new Map<string, IpcHandlerListener>([
    ['desktop:kswarm:start', () => runtimeActions.start('user')],
    ['desktop:kswarm:stop', () => runtimeActions.stop('user')],
    ['desktop:kswarm:restart', () => runtimeActions.restart('user')],
    ['desktop:kswarm:resumeWorkflowRun', (_event, input) => runtimeActions.resumeWorkflowRun(input, 'user')],
  ]);
  registerRuntimeActionIpc(shutdownAwareIpc, runtimeActionProducers);
  const runtimeBridgeClients: Array<{ start(): Promise<void>; stop(): Promise<void> }> = [];
  let runtimeBridgeStarted = false;
  let restartRuntimeBridgeService: () => Promise<void> = async () => { throw Error('service_runtime_unavailable'); };
  const serviceControl = createDesktopServiceControl({
    getSdkSnapshot: () => kswarmService.getServiceStatus(),
    restartSdk: serviceId => kswarmService.restartRelatedService(serviceId),
    getRuntimeBridgeFacts: () => ({ started: runtimeBridgeStarted, clients: runtimeBridgeClients.length }),
    getRuntimeBridgeRestart: () => restartRuntimeBridgeService,
  });
  const serviceControlProducers = new Map<string, IpcHandlerListener>([
    ['desktop:services:getStatus', () => serviceControl.getStatus()],
    ['desktop:services:restart', (_event, serviceId) => serviceControl.restart(serviceId, 'user')],
  ]);
  registerServiceControlIpc(shutdownAwareIpc, serviceControlProducers);
  kswarmService.onStatusChange((status) => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.send('desktop:kswarm:statusChange', status);
  });

  const kswarmStreamBridge = new KSwarmStreamBridge(() => dshSources ? 'ws://127.0.0.1:4400/ws' : `${desktopServiceUrl('kswarm').replace(/^http/, 'ws')}/ws`);
  const stopStreamReadiness = startKSwarmStreamWhenReady(kswarmService, kswarmStreamBridge);
  registerLifetimeDisposerStep('kswarm-stream-readiness', async () => stopStreamReadiness());

  let dispatchWorkspaceProject: (projectId: string, body?: unknown) => Promise<Record<string, unknown> | null> = async () => { throw new Error('workspace_initializing'); };
  registerKSwarmProxy(shutdownAwareIpc, kswarmStreamBridge, kswarmService, {
    dispatchProject: async () => ({ok:false,code:'default_dispatch_requires_user_action'}),
    authorize: event => {
      const source = event as { sender?: unknown; senderFrame?: unknown };
      return !!mainWindow && !mainWindow.isDestroyed() && source.sender === mainWindow.webContents
        && source.senderFrame === mainWindow.webContents.mainFrame
        && isTrustedDesktopRendererUrl(mainWindow.webContents.mainFrame.url, { rendererFile, devServer });
    },
  });

  for(;;){
    try{
      await loadConfig();
      await readProtectedJson(join(dataRoot,'connectors.json'));
      break;
    }catch(error){
      if(process.platform!=='darwin'||!(error instanceof Error))throw error;
      if(error.message==='credential_migration_required'){
        app.quit();
        return window;
      }
      if(error.message!=='credential_store_unavailable')throw error;
      const zh=app.getLocale().toLowerCase().startsWith('zh');
      const result=await dialog.showMessageBox({
        type:'warning',defaultId:0,cancelId:0,
        message:zh?'无法读取启动所需的凭证':'Startup credentials are unavailable',
        detail:zh?'请检查钥匙串是否已解锁。已迁移的凭证会保留，重试时无需重新导入。':
          'Check that your keychain is unlocked. Retrying keeps credentials already migrated.',
        buttons:zh?['退出','重试']:['Quit','Retry'],
      });
      if(result.response!==1){app.quit();return window;}
      await retryCredentialUnlock();
    }
  }
  let credentialInputs:ReturnType<typeof createCredentialInputOwner>|undefined;
  const executionCoordinator = new DesktopExecutionCoordinator({ backgroundCapacity: 1, projectControlCapacity: 1, projectWorkerCapacity: resolveKSwarmProjectWorkerCapacity((await loadConfig()).kswarm?.maxConcurrentTasks) });
  let managedPythonCommand: string | undefined;
  const computerUseAppIdentity = process.platform === 'win32'
    ? await (await import('./windows-computer-use-identity.js')).resolveWindowsComputerUseIdentity({
      platform: process.platform, executablePath: process.execPath, resourcesPath: process.resourcesPath,
      isPackaged: app.isPackaged, devServerUrl: process.env.XIAOK_DESKTOP_DEV_SERVER, nodeEnv: process.env.NODE_ENV,
    }) : undefined;
  if (!desktopShutdownGate.isOpen) return window;
  const services = createDesktopServices({
    activityOwnerLog: line => debugMain(line),
    continuityLog: line => debugMain(line),
    mainIdentity,
    credentialInputs:{targets:()=>credentialInputs?.targets()??[],request:(targetId,context,source)=>{if(!credentialInputs)return Promise.reject(Error('credential_not_ready'));return credentialInputs.request(targetId,context,source);}},
    mailConnectors,
    assistantOutbox: {proposeMail(input,source,taskId) { if(!assistantInbox)throw Error('assistant_not_ready');return assistantInbox.outbox.proposeMail(input,source,taskId); },waitForDecision(id,signal){if(!assistantInbox)throw Error('assistant_not_ready');return assistantInbox.outbox.waitForDecision(id,signal);}},
    onAssistantTaskEvent: input => {assistantInbox?.service.onTask(input.snapshot,'scheduler');if(input.event.type==='task_terminal'&&input.snapshot.prompt.startsWith('[xiaok-assistant-watch:'))void assistantInbox?.service.refresh('scheduler').catch(()=>{});},
    writerControlBootstrap,defaultDispatchBootstrap,defaultDispatchPreparationOwner:preparationOwner,
    harnessOptimizationUserActor: harnessUserActor,
    ...(dshSources?{dshServiceSources:dshSources}:{}),
    modelProbeUserSource:mainUserControlSource,
    materialUserSource:mainUserControlSource,
    dataRoot,
    kswarmService,
    notifyConversationActivity: async activity => {
      const terminal = ['completed', 'failed', 'cancelled'].includes(activity.projection.executionState);
      const failed = activity.projection.businessOutcome === 'error' || activity.projection.executionState === 'failed';
      const result = await createElectronDesktopNotificationPort().show({
        title: terminal ? failed ? 'xiaok 工作执行失败' : 'xiaok 工作状态已更新' : 'xiaok 工作需要你处理',
        body: '会话中有新的工作进展，请打开原会话查看。',
        onClick: () => { mainWindow?.show(); mainWindow?.focus(); },
      });
      return result.ok ? 'shown' : result.skipped ? 'suppressed' : 'failed';
    },
    restoreHistoricalLaunchWorkspaces: true,
    computerUseAppIdentity,
    computerUseBundledPluginDir: process.platform === 'win32' ? (() => { const root = resolveBundledPluginsDir(); return root ? join(root, 'cua-computer-use') : undefined; })() : undefined,
    getComputerUseReadinessTarget: () => {
      if (process.platform !== 'win32' || !mainWindow || mainWindow.isDestroyed()) return null;
      const handle = mainWindow.getNativeWindowHandle();
      const hwnd = handle.length >= 8 ? Number(handle.readBigUInt64LE()) : handle.readUInt32LE();
      return Number.isSafeInteger(hwnd) && hwnd > 0 ? { pid: process.pid, window_id: hwnd } : null;
    },
    // Design v58 §4/§9.3: the facade exists before services, so every static
    // gateway captures one stable identity instead of a temporary runtime.
    pluginProviderRuntime,
    executionCoordinator,
    getManagedPythonCommand: () => managedPythonCommand,
  });
  dshServicesTransferred=!!dshSources;
  // Ordinary initialization starts inside the factory; DSH uses its private barrier.
  // Own its original completion before
  // any later await, including renderer load failure or shutdown during loading.
  const taskInitialization = startDesktopTaskRecovery(desktopShutdownGate, async () => {
    debugMain('task-initialization:started');
    await services.multiAgent?.ready;
    debugMain('task-initialization:completed');
  }, 'startup-multi-agent-initialization');
  void taskInitialization?.catch(error => {
    debugMain('task-initialization:failed');
    console.error('[main] task initialization failed:', error);
  });
  if(defaultDispatchController)registerDefaultDispatchIpc(shutdownAwareIpc,defaultDispatchController,preparationOwner);
  desktopIngressOwners.push(services.goalShutdown.ingress,services.kswarmBootstrapShutdown,services.taskShutdown.ingress);
  const decisionModelOwner=getDecisionModelService(services.getDataRoot());
  decisionModelOwner.setPythonCommandResolver(()=>managedPythonCommand);
  desktopIngressOwners.push({name:'decision-models',stopAccepting:()=>decisionModelOwner.beginShutdown(),abortAllActive:()=>decisionModelOwner.beginShutdown(),drain:async()=>{await decisionModelOwner.dispose();return true;}});
  if(desktopShutdownCoordinator.isQuitting)decisionModelOwner.beginShutdown();
  registerLifetimeDisposerStep('decision-models',()=>decisionModelOwner.dispose());
  desktopDurableStores.push(services.taskShutdown.durable);
  if(desktopShutdownCoordinator.isQuitting){
    for(const owner of [services.goalShutdown.ingress,services.kswarmBootstrapShutdown,services.taskShutdown.ingress]){owner.stopAccepting();owner.abortAllActive('app_shutdown');}
  }
  const activityOwnerNoticeOnce = createOnceNotice(text => {
    void createElectronDesktopNotificationPort().show({ title: 'xiaok', body: text, onClick: () => { mainWindow?.show(); mainWindow?.focus(); } });
  },app.getLocale().toLowerCase().startsWith('zh')?'zh':'en');
  let desktopServicesDegradedNoticeShown = false;
  const desktopServicesDegradedNoticeOnce = (code: string) => {
    if (code === ACTIVITY_OWNER_RUNTIME_UPGRADE_REQUIRED) {
      activityOwnerNoticeOnce(code);
      return;
    }
    if (desktopServicesDegradedNoticeShown) return;
    desktopServicesDegradedNoticeShown = true;
    try { void Promise.resolve(createElectronDesktopNotificationPort().show({ title: 'xiaok', body: `后台服务未能启动，已降级运行 / Background services unavailable, running in limited mode (${code})`, onClick: () => { mainWindow?.show(); mainWindow?.focus(); } })).catch(() => undefined); } catch { /* a notice failure must not break startup */ }
  };
  // DSH keeps its own rejection path. Ordinary Main keeps 1.6.2 parity (#235):
  // services that cannot start degrade the window with one non-blocking
  // notice and never a blocking error dialog.
  const startMainKSwarm = () => dshSources
    ? startDesktopKSwarmService(desktopShutdownGate, kswarmService).then(() => {
      const status = kswarmService.getStatus();
      if (!status.running || status.lastError) throw new Error(status.lastError ?? 'KSwarm service failed to start');
    })
    : startDesktopKSwarmServiceDegrading(desktopShutdownGate, kswarmService,
      scopedControls && process.env.XIAOK_CONVERSATION_ACTIVITY !== '0' ? config => services.attachConversationActivityOwner(config) : undefined,
      error => {
        const code = error instanceof Error ? error.message : 'activity_owner_attach_failed';
        console.error(`[main] Activity owner attach failed (${code}); starting KSwarm without it`);
        debugMain(`Activity owner attach failed (${code}); starting KSwarm without it`);
        activityOwnerNoticeOnce(code);
      },
      desktopServicesDegradedNoticeOnce,
    );
  if(!dshSources)kswarmStartPromise=startMainKSwarm();
  registerLifetimeDisposerStep('local-memory', async () => { await closeDesktopMemoryStore(dataRoot); });
  const stopActivityProjectEvents = kswarmStreamBridge.observeEvents(event => {
    if (event.type === 'project_activity' && typeof event.projectId === 'string') return services.conversationActivity?.projectChanged(event.projectId);
  });
  registerLifetimeDisposerStep('activity-project-events', async () => stopActivityProjectEvents());
  const stopActivityProjectConnection = kswarmStreamBridge.observeConnection(status => services.conversationActivity?.projectConnectionChanged(status));
  registerLifetimeDisposerStep('activity-project-connection', async () => stopActivityProjectConnection());
  let loopStoreRef: import('./loop-store.js').LoopStore | undefined;
  const mobileIdentity = loadOrCreateMobileIdentity(dataRoot);
  const mobileBonjourAdvertiser = createMobileBonjourAdvertiser();
  const mobileMessages: MobileChatMessage[] = [];
  const mobileDisclosure=createOriginalMobileDisclosureOwner(services);
  registerLifetimeDisposerStep('mobile-disclosure-read-owner',()=>mobileDisclosure.close());
  const getMobileSnapshot = async () => {
    const activeTask = await services.getActiveTask().catch(() => null);
    const read=await mobileDisclosure.recentTasks(20);
    const snapshots=[...read.snapshots];
    const loopDefinitions = loopStoreRef?.listLoopDefinitions() ?? [];
    const loopRunsByLoopId = new Map(loopDefinitions.map(definition => [
      definition.id,
      loopStoreRef?.listLoopRuns(definition.id, 1) ?? [],
    ]));
    const value=buildMobileSnapshotFromSources({
      desktopName: 'Xiaok Desktop',
      activeTaskId: activeTask?.taskId ?? null,
      mobileMessages,
      snapshots,
      kswarmProjects: await fetchKSwarmProjectsForMobile(kswarmService).catch(() => []),
      loopDefinitions,
      userLoopTemplates: loopStoreRef?.listUserLoopTemplates() ?? [],
      loopRunsByLoopId,
    });
    return mobileDisclosure.bind('snapshot',value,read.cut);
  };
  const sendMobileMessage = async (text: string) => {
    const cut=mobileDisclosure.emptyCut();
    const created = await services.createTask({ prompt: text, materials: [] });
    const sequence = Date.now();
    const userMessage = {
      id: `mobile-user-${sequence}`,
      conversationId: created.taskId,
      role: 'user' as const,
      text,
      createdAt: new Date(sequence).toISOString(),
      deliveryStatus: 'sent' as const,
    };
    mobileMessages.push(userMessage);
    mobileMessages.splice(0, Math.max(0, mobileMessages.length - 30));
    const events = [
      {
        type: 'chat.message_appended' as const,
        sequence,
        message: userMessage,
      },
      {
        type: 'turn.started' as const,
        sequence: sequence + 1,
        turn: {
          id: created.taskId,
          title: text.slice(0, 80) || 'Mobile message',
          status: 'running' as const,
        },
      },
      { type: 'snapshot.required' as const, sequence: sequence + 2 },
    ];
    return mobileDisclosure.bind('chat.send',events,cut);
  };
  const respondMobileApproval = async (input: { id: string; decision: MobileApprovalDecision }) => {
    const [taskId, questionId] = input.id.split(':');
    if (!taskId || !questionId) throw new Error('invalid_mobile_approval_id');
    const read = await mobileDisclosure.task(taskId);
    const event = read.snapshot.events.find(candidate => (
      candidate.type === 'needs_user' && candidate.question.questionId === questionId
    ));
    if (!event || event.type !== 'needs_user') throw new Error('mobile_approval_not_found');
    const answer = resolveMobileApprovalAnswer(event.question, input.decision);
    if (!answer) throw new Error('mobile_approval_not_resolvable');
    mobileDisclosure.assertCurrent(read.cut);
    await services.answerQuestion({ taskId, answer });
    mobileDisclosure.assertCurrent(read.cut);
    return mobileDisclosure.bind('approval.respond',{
      id: input.id,
      title: event.question.prompt.slice(0, 80),
      detail: event.question.choices?.map(choice => choice.label).join(' / ') ?? event.question.kind,
      risk: 'low',
      status: input.decision === 'approve' ? 'approved' : 'rejected',
      createdAt: new Date().toISOString(),
    },read.cut);
  };
  const getMobileArtifactPreview = async (artifactId: string) => {
    const read=await mobileDisclosure.recentTasks(30);
    const value=findMobileArtifactPreview(read.snapshots,artifactId)??await findKSwarmMobileArtifactPreview(kswarmService,artifactId);
    return value?mobileDisclosure.bind('artifact.preview',value,read.cut):null;
  };
  const mobileGateway = createMobileGateway({
    host: resolveMobileGatewayHost(process.env.XIAOK_MOBILE_GATEWAY_HOST),
    port: Number(process.env.XIAOK_MOBILE_GATEWAY_PORT ?? '47891'),
    desktopName: 'Xiaok Desktop',
    desktopId: mobileIdentity.desktopId,
    requireDisclosurePolicy:true,assertOutputCurrent:mobileDisclosure.assertOutputCurrent,
    mobileAccessToken: mobileIdentity.mobileAccessToken,
    getSnapshot: getMobileSnapshot,
    sendMessage: sendMobileMessage,
    respondToApproval: respondMobileApproval,
    getArtifactPreview: getMobileArtifactPreview,
    onRequest: (event) => {
      debugMain('mobile-gateway:request', event);
    },
  });
  const mobileRelayConfig = loadMobileRelayConfig();
  /**
   * Kept so the renderer can ask for the current relay state at any time. When no
   * credentials file exists at all, there is no bridge to report status, so we
   * synthesise the `missing` state rather than showing nothing.
   */
  let latestMobileRelayStatus: MobileRelayStatus = mobileRelayConfig
    ? {
      running: false,
      connected: false,
      relayUrl: mobileRelayConfig.relayUrl,
      roomId: '',
      lastError: null,
      credentialState: 'ok',
      requiresUserReauth: false,
    }
    : {
      running: false,
      connected: false,
      relayUrl: '',
      roomId: '',
      lastError: 'no relay credentials found; sign in to enable mobile access',
      credentialState: 'missing',
      requiresUserReauth: true,
    };

  /**
   * Deliberately not a generic "open any URL" bridge: the renderer can only ask
   * for the relay's own sign-in page, and the URL is derived here from the relay
   * config rather than accepted from the caller.
   */
  const mobileSignInOwner = createMobileRelaySignInOwner({
    getRelayUrl: () => {
      try {
        return mobileRelayConfig
          ? captureIpcData(mobileRelayConfig, 'mobile_signin_operation_unknown').relayUrl
          : captureMobileRelayStatus(latestMobileRelayStatus).relayUrl;
      } catch { throw Error('mobile_signin_operation_unknown'); }
    },
    openExternal: url => shell.openExternal(url),
    onOpened: () => debugMain('mobile-relay:sign-in-opened', { targetKind: 'relay-auth-login' }),
  });
  const mobileSignInProducers = new Map<string, IpcHandlerListener>([
    ['desktop:mobile:openRelaySignIn', () => mobileSignInOwner.open('user')],
  ]);
  registerMobileSignInIpc(shutdownAwareIpc, mobileSignInProducers);
  const mobileReadonlyProducers = new Map<string, IpcHandlerListener>([
    ['desktop:mobile:getRelayStatus', () => latestMobileRelayStatus],
    ['desktop:mobile:getPairingInfo', () => buildMobilePairingPayload({
      desktopName: 'Xiaok Desktop',
      identity: mobileIdentity,
      gatewayStatus: mobileGateway.getStatus(),
      relayUrl: mobileRelayConfig?.relayUrl,
      relayJwt: mobileRelayConfig?.relayJwt,
    })],
  ]);
  registerMobileReadonlyIpc(shutdownAwareIpc, mobileReadonlyProducers);

  const mobileRelayBridge = mobileRelayConfig
    ? createMobileRelayBridge({
      identity: mobileIdentity,
      requireDisclosurePolicy:true,assertOutputCurrent:mobileDisclosure.assertOutputCurrent,
      desktopName: 'Xiaok Desktop',
      relayUrl: mobileRelayConfig.relayUrl,
      relayJwt: mobileRelayConfig.relayJwt,
      getHello: () => ({
        desktopId: mobileIdentity.desktopId,
        desktopName: 'Xiaok Desktop',
        protocol: 'mobile-v1',
        health: 'online',
        reachableURLs: mobileGateway.getStatus().reachableURLs,
      }),
      getSnapshot: getMobileSnapshot,
      sendMessage: sendMobileMessage,
      respondToApproval: respondMobileApproval,
      getArtifactPreview: getMobileArtifactPreview,
      onStatus: (status) => {
        latestMobileRelayStatus = status;
        let snapshot: MobileRelayStatus;
        try { snapshot = captureMobileRelayStatus(status); }
        catch {
          debugMain('mobile-relay:projection-unavailable', { code: 'mobile_projection_unavailable' });
          return;
        }
        debugMain('mobile-relay:status', {
          running: snapshot.running,
          connected: snapshot.connected,
          relayUrl: snapshot.relayUrl,
          roomId: snapshot.roomId,
          credentialState: snapshot.credentialState,
          ...(snapshot.credentialExpiresAt ? { credentialExpiresAt: snapshot.credentialExpiresAt } : {}),
          requiresUserReauth: snapshot.requiresUserReauth,
          lastError: snapshot.lastError,
        });
        // A credential problem is terminal until the user signs in again, so say
        // exactly that once instead of repeating a bare 401 every 30 seconds.
        if (snapshot.requiresUserReauth) {
          debugMain('mobile-relay:reauth-required', {
            credentialState: snapshot.credentialState,
            credentialExpiresAt: snapshot.credentialExpiresAt ?? null,
            action: `open ${snapshot.relayUrl.replace(/^ws/, 'http').replace(/\/ws$/, '')}/auth/login to sign in again`,
          });
        }
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('desktop:mobileRelayStatus', snapshot);
        }
      },
    })
    : null;
  mobileGateway.start()
    .then((status) => {
      debugMain('mobile-gateway:started', status);
      startMobileGatewayDiscovery(mobileBonjourAdvertiser, status);
      debugMain('mobile-gateway:bonjour', mobileBonjourAdvertiser.getStatus());
    })
    .catch((err) => debugMain('mobile-gateway:start-failed', err instanceof Error ? err.message : String(err)));
  if (mobileRelayBridge) {
    mobileRelayBridge.start();
  } else {
    debugMain('mobile-relay:disabled', 'missing relay credentials');
  }
  const acquireAutomationWriter = (label:string) => desktopShutdownGate.acquire('external',label);
  const loopNotificationPort = createElectronDesktopNotificationPort();
  const loopLlmPort = createDesktopLoopLLMPort(executionCoordinator);
  const loopRuntime = createDesktopLoopRuntime({
    dataRoot,
    acquireWriter: acquireAutomationWriter,
    taskPort: {
      createTask: (input) => services.createBackgroundTask(input),
      reserveTask:(input,context)=>services.reserveBackgroundTask(input,context),
      createReservedTask:(control,guard)=>services.createReservedBackgroundTask(control,guard),
      discardReservedTask:control=>services.discardReservedBackgroundTask(control),
      recoverTask: (taskId) => services.recoverTask(taskId),
      cancelTask: (taskId, reason) => services.cancelTask(taskId, reason),
    },
    llmPort: loopLlmPort,
    onConstraintAdded: (constraint) => {
      try {
        const template = loopStoreRef?.getUserLoopTemplate(constraint.loopId);
        const definition = loopStoreRef?.getLoopDefinition(constraint.loopId);
        const loopTitle = definition?.title ?? template?.prompt?.slice(0, 60) ?? constraint.loopId;
        const sourceLabel = constraint.source === 'llm_extraction' ? 'AI 分析' : '规则匹配';
        void loopNotificationPort.show({
          title: `循环改进建议（${sourceLabel}）：${loopTitle}`,
          body: `${constraint.rule}\n点击查看 Automations → 约束规则`,
          silent: false,
          onClick: () => {
            try {
              const window = mainWindow;
              if (!window || window.isDestroyed()) return;
              if (window.isMinimized()) window.restore();
              window.show();
              window.focus();
              window.webContents.send('desktop:loops:constraintAdded', constraint);
            } catch {
              // ignore window restore failures
            }
          },
        });
      } catch (e) {
        console.warn('[main] loop constraint notification failed:', (e as Error)?.message);
      }
      try {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('desktop:loops:constraintAdded', constraint);
        }
      } catch (e) {
        console.warn('[main] loop constraint IPC send failed:', (e as Error)?.message);
      }
    },
    kswarmHealthProbe: () => kswarmService.getHealthDiagnosticInput(),
    kswarmHealthLogPaths: [
      join(resolveKSwarmServiceLogRoot(USER_DATA_DIR), 'server.log'),
      join(resolveKSwarmServiceLogRoot(USER_DATA_DIR), 'broker.log'),
    ],
  });
  loopStoreRef = loopRuntime.loopStore;



  const reconcileStartupArtifacts=async()=>{try {
    await services.reconcileArtifactWorkspace();
  } catch (err) {
    console.error('[main] reconcileArtifactWorkspace failed (startup continues):', err);
  }};
  if(!dshSources)await reconcileStartupArtifacts();

  // Current installed P4 is unavailable; this branch creates no DSH resources.
  if(!dshSources)registerUnavailableDshSettingsIpc(shutdownAwareIpc);

  registerHarnessOptimizationIpc(shutdownAwareIpc, services, event => {
    return mainWindow && !mainWindow.isDestroyed() && event.sender === mainWindow.webContents
      && event.senderFrame === mainWindow.webContents.mainFrame
      && isTrustedDesktopRendererUrl(mainWindow.webContents.mainFrame.url, { rendererFile, devServer })
      ? harnessUserActor : null;
  });
  const connectorsProducers = new Map<string, IpcHandlerListener>();
  const connectorsIpc: IpcHandleRegistrar = {handle(channel, listener) {connectorsProducers.set(channel, listener);}};
  registerConnectorsIpc(shutdownAwareIpc, connectorsProducers);
  connectorsIpc.handle('desktop:getConnectorsConfig', () => services.getConnectorsConfig({requestSource:'user'}));
  connectorsIpc.handle('desktop:saveConnectorsConfig', (_event, input) => services.setConnectorsConfig(input, {requestSource:'user'}));
  connectorsIpc.handle('desktop:listConnectorRuntimes', () => services.listConnectorRuntimes());
  connectorsIpc.handle('desktop:testConnectorProvider', (_event, kind) => services.testConnectorProvider(kind, {requestSource:'user'}));

  // Register update IPC handlers
  const updaterProducers = new Map<string, IpcHandlerListener>();
  const updaterIpc: IpcHandleRegistrar = { handle(channel, listener) { updaterProducers.set(channel, listener); } };
  updaterIpc.handle('desktop:getUpdateStatus', () => {
    return { ...getUpdateStatus(), currentVersion: app.getVersion() };
  });
  updaterIpc.handle('desktop:checkForUpdates', async () => {
    try {
      await checkForUpdates({ requestSource: 'user' });
    } catch (e) {
      // Error already handled in checkForUpdates
    }
  });
  /**
   * Design v58 §5.5 / R28-05: this handler must never write `isQuitting`. On
   * macOS the updater may only register an `update-downloaded` listener and
   * return, and during that wait closing the window must still hide rather than
   * quit. Only the coordinator's real `before-quit` phase ① sets the flag.
   */
  updaterIpc.handle('desktop:quitAndInstall', () => {
    const outcome = updaterHandoff.begin({ requestSource: 'user' });
    return { ...outcome, projection: updaterHandoff.projection() };
  });

  registerUpdaterIpc(shutdownAwareIpc, updaterProducers, isMainWindowSender);

  let assistantPeriodicRuntime:AssistantPeriodicRuntime|undefined;
  let assistantPeriodicPolicy:AssistantPeriodicPolicyService|undefined;
  let globalBackgroundAutoRunEnabled = (await loadConfig()).automations?.globalBackgroundAutoRunEnabled !== false;
  const automationConfigOwner = createAutomationConfigOwner({
    getEnabled: () => globalBackgroundAutoRunEnabled,
    onCommitted: enabled => { globalBackgroundAutoRunEnabled = enabled;assistantPeriodicRuntime?.cancelCurrent();assistantPeriodicPolicy?.syncSchedule({requestSource:'scheduler'}); },
    persist: (enabled, source) => updateGlobalBackgroundAutoRun(enabled, source),
  });
  const automationConfigProducers = new Map<string, IpcHandlerListener>([
    ['desktop:automations:getConfig', () => automationConfigOwner.getConfig()],
    ['desktop:automations:setGlobalBackgroundAutoRun', (_event, input) => automationConfigOwner.setEnabled(input, 'user')],
  ]);
  registerAutomationConfigIpc(shutdownAwareIpc, automationConfigProducers);

  // Unified timed action daemon: notification reminders and automatic AI tasks share one scheduler.
  const timedActionStore = new TimedActionStore(join(dataRoot, 'timed-actions.sqlite'));
  const timedActionService = createShutdownAwareTimedActionService(new TimedActionService(timedActionStore), desktopShutdownGate);
  let timedStoreClosed = false;
  desktopDurableStores.push({name: 'timed-actions', async close() {
    if (timedStoreClosed) return;
    if (desktopShutdownGate.isOpen || desktopShutdownGate.outstanding !== 0) throw Error('timed_action_shutdown_not_drained');
    timedActionStore.close(); timedStoreClosed = true;
  }});
  const threadMetaStore = new ThreadMetaStore(join(dataRoot, 'thread-meta.sqlite'));
  services.registerTimedActionService(timedActionService);
  const assistantService = new AssistantService({
    loopStore: loopRuntime.loopStore,
    timedActionService,
  });
  assistantService.bootstrap();
  const projectCwdById = new Map<string, string>();
  void fetchKSwarmProjectsForMobile(kswarmService).then(projects => {
    for (const project of projects) {
      if (typeof project.id === 'string' && typeof project.workFolder === 'string' && project.workFolder.trim()) {
        projectCwdById.set(project.id, project.workFolder.trim());
      }
    }
  }).catch(() => {});
  const knowledgeBaseStore = services.getKnowledgeBaseStore();
  const loopPublicationService = createDesktopLoopPublicationService({
    store: loopRuntime.loopStore,
    assistantTargets: createAssistantCandidatePromotionTargets({memoryStore: getDesktopMemoryStore(dataRoot), memoryBackend: getDesktopMemoryBackend(dataRoot), kbStore: knowledgeBaseStore}),
    assistantProjectCwd: projectId => projectCwdById.get(projectId),
    sessionRoot: join(dataRoot, 'loop-verification-sessions'),
    workspaceRoot: process.cwd(),
    getWindow: () => mainWindow ?? undefined,
    taskPort: {recoverTask: async taskId => (await services.recoverTask(taskId)).snapshot ?? undefined},
    captureAdmission() {
      const view = mainWindow;
      const original = services.captureLoopPublicationAdmission();
      const current = () => {
        original();
        if (!desktopShutdownGate.isOpen || !view || view.isDestroyed() || mainWindow !== view
          || !isTrustedDesktopRendererUrl(view.webContents.mainFrame.url, {rendererFile, devServer})) {
          throw Error('loop_desktop_publication_view_changed');
        }
      };
      current();
      return current;
    },
  });
  const authorizeLoopCurrentView=createLoopPublicationIpcAuthorizer({getWindow:()=>mainWindow,isTrustedUrl:url=>isTrustedDesktopRendererUrl(url,{rendererFile,devServer})});
  const loopCurrentViews=createLoopCurrentViews({loopStore:loopRuntime.loopStore,timedStore:timedActionStore,gate:desktopShutdownGate,
    taskPort:{recoverTask:async taskId=>(await services.recoverTask(taskId)).snapshot??undefined},
    captureAdmission(){const view=mainWindow,original=services.captureLoopPublicationAdmission();return()=>{original();if(!desktopShutdownGate.isOpen||!view||view.isDestroyed()||mainWindow!==view||!isTrustedDesktopRendererUrl(view.webContents.mainFrame.url,{rendererFile,devServer}))throw Error('loop_view_changed');};},
  });
  registerLoopCurrentViewIpc(shutdownAwareIpc,loopCurrentViews,authorizeLoopCurrentView);
  const loopOutputService=createLoopOutputService({store:loopRuntime.loopStore,evidenceStore:loopRuntime.evidenceStore,gate:desktopShutdownGate,
    taskPort:{recoverTask:async id=>(await services.recoverTask(id)).snapshot??undefined},openPath:path=>shell.openPath(path),
    captureAdmission(){const view=mainWindow,original=services.captureLoopPublicationAdmission();return()=>{original();if(!desktopShutdownGate.isOpen||!view||view.isDestroyed()||mainWindow!==view||!isTrustedDesktopRendererUrl(view.webContents.mainFrame.url,{rendererFile,devServer}))throw Error('loop_output_view_changed');};},
  });
  registerLoopOutputIpc(shutdownAwareIpc,loopOutputService,authorizeLoopCurrentView);
  const closeLoopOutputs=()=>{void loopOutputService.close().catch(()=>{});};
  desktopIngressOwners.push({name:'loop-output-consumers',stopAccepting:closeLoopOutputs,abortAllActive:closeLoopOutputs,drain:ms=>desktopShutdownGate.drain(ms)});
  if(desktopShutdownCoordinator.isQuitting)closeLoopOutputs();

  const closeLoopViews=()=>{void loopCurrentViews.close().catch(()=>{});};
  desktopIngressOwners.push({name:'loop-current-views',stopAccepting:closeLoopViews,abortAllActive:closeLoopViews,drain:ms=>desktopShutdownGate.drain(ms)});
  if(desktopShutdownCoordinator.isQuitting)closeLoopViews();
  const loopPublicationShutdown = createLoopPublicationShutdownOwner(loopPublicationService, desktopShutdownGate, () => loopRuntime.close());
  desktopIngressOwners.push(loopPublicationShutdown.ingress);
  desktopDurableStores.push(loopPublicationShutdown.durable);
  if (desktopShutdownCoordinator.isQuitting) loopPublicationShutdown.ingress.stopAccepting();
  registerLoopPublicationIpc(shutdownAwareIpc, loopPublicationService, createLoopPublicationIpcAuthorizer({
    getWindow: () => mainWindow,
    isTrustedUrl: url => isTrustedDesktopRendererUrl(url, {rendererFile, devServer}),
  }));
  let assistantContextReader=createAssistantPublicationContextReader({store:loopRuntime.loopStore,evidenceStore:loopRuntime.evidenceStore,publication:loopPublicationService});
  const assistantSnapshotPorts:AssistantDesktopSnapshotPorts = {
    listTaskSnapshots:query=>readAssistantTaskMetadata(dataRoot,query),
    listKSwarmProjects: async ({ from, to }) => {
      const receipt = await readAssistantKSwarmProjects(kswarmService);
      return {...receipt, items: receipt.items.flatMap(project => {
        const id = typeof project.id === 'string' ? project.id : '';
        const name = typeof project.name === 'string' ? project.name : '';
        const updatedAt = typeof project.updatedAt === 'number'
          ? project.updatedAt
          : typeof project.createdAt === 'number' ? project.createdAt : 0;
        if (!id || !name || updatedAt < from || updatedAt > to) return [];
        if (typeof project.workFolder === 'string' && project.workFolder.trim()) {
          projectCwdById.set(id, project.workFolder.trim());
        }
        return [{
          id,
          name,
          status: typeof project.status === 'string' ? project.status : undefined,
          summary: typeof project.summary === 'string' ? project.summary : undefined,
          updatedAt,
        }];
      }) };
    },
    listTimedActions: ({ from, to }) => completeAssistantSource(timedActionService.getActions().flatMap(action => {
      const dueAt = action.lastDueAt ?? action.nextDueAt;
      const occurrenceAt = typeof dueAt === 'number' && dueAt >= from && dueAt <= to ? dueAt : action.updatedAt;
      if (occurrenceAt < from || occurrenceAt > to) return [];
      return [{
        id: action.id,
        title: action.title,
        status: action.status,
        triggerKind: action.trigger.kind,
        dueAt,
        updatedAt: action.updatedAt,
      }];
    })),
    listMeetingMetadata: ({ from, to }) => completeAssistantSource(knowledgeBaseStore.listMeetings()
      .filter(meeting => meeting.updatedAt >= from && meeting.updatedAt <= to)
      .map(meeting => ({
        id: meeting.id,
        title: meeting.title || meeting.id,
        status: meeting.status,
        summary: meeting.failureReason || undefined,
        updatedAt: meeting.updatedAt,
      }))),
    listKnowledgeSourceMetadata: ({ from, to }) => completeAssistantSource(knowledgeBaseStore.listCollections()
      .flatMap(collection => knowledgeBaseStore.listSources(collection.id))
      .filter(source => source.updatedAt >= from && source.updatedAt <= to)
      .map(source => ({
        id: source.id,
        collectionId: source.collectionId,
        title: source.title,
        status: source.parseStatus,
        summary: typeof source.metadata.summary === 'string' ? source.metadata.summary : undefined,
        updatedAt: source.updatedAt,
      }))),
  };
  const assistantSnapshotReader=createAssistantDesktopSnapshotReader(assistantSnapshotPorts);
  const assistantQualitySnapshotReader=createAssistantDesktopSnapshotReader({...assistantSnapshotPorts,listTaskSnapshots:query=>readAssistantTaskMetadata(dataRoot,query,10000)},{limits:{maxItemsPerScope:10000,maxSerializedBytes:3*1024*1024,maxSummaryChars:500}});
  assistantInbox = createDesktopAssistantInbox({kim:defaultKimDecisionRuntime,calendarStore:loopRuntime.loopStore,
    dataRoot,credentialWaitingTasks:()=>credentialInputs?.waitingTaskIds()??[],crypto:assistantCrypto,mail:mailConnectors,llm:loopLlmPort,
    profile:()=>{const profile=loopRuntime.loopStore.getAssistantProfile('default-personal-assistant');return {active:profile?.status==='active',locale:profile?.locale??'zh',timeZone:profile?.timeZone??Intl.DateTimeFormat().resolvedOptions().timeZone};},
    search:(query,signal)=>services.searchForAssistant(query,signal),
    launch:input=>services.createTask({prompt:input.prompt,materials:[],context:{threadId:input.threadId}}),
    canLaunch:()=>services.assertAssistantExecutor(),
    reminders:{create:(item,at)=>timedActionService.createReminder(item.title,at,undefined,{requestSource:'user',ownerKind:'user',ownerId:'desktop-user'}).reminderId,cancel:id=>{timedActionService.cancelReminder(id,{requestSource:'user'});}},
    changed:()=>{if(mainWindow&&!mainWindow.isDestroyed())mainWindow.webContents.send('desktop:assistantInbox:changed');},
    automations:()=>readAssistantAutomationContext({canRead:()=>{const profile=loopRuntime.loopStore.getAssistantProfile('default-personal-assistant');return profile?.status==='active'&&['automations','tasks'].every(scope=>(profile.dataScopes??[]).includes(scope as never));},listActions:()=>timedActionService.getActions(),listRuns:id=>timedActionStore.listRuns(id),readTask:id=>services.readScheduledTaskSnapshot(id)}),
    internal:()=>assistantContextReader.listMorningSuggestions(),
    facts:()=>readRecentTaskSnapshots(dataRoot,2000).map(snapshot=>({...snapshot,status:snapshot.executionProtected?'unknown':snapshot.status})),
  });
  services.bindAssistantTools(assistantInbox.tools,'user');
  credentialInputs=createCredentialInputOwner({dataRoot,mail:mailConnectors,refreshConnectors:()=>services.refreshConnectorCredentials(),changed:()=>{mainWindow?.webContents.send('desktop:credentialInput:changed');mainWindow?.webContents.send('desktop:assistantInbox:changed');}});
  registerCredentialInputIpc(shutdownAwareIpc,credentialInputs,event=>isYzjCliAuthSenderAllowed(event as Electron.IpcMainInvokeEvent,mainWindow,{rendererFile,devServer}),new MemoryCredentialSettingsStore(dataRoot));
  registerLifetimeDisposerStep('credential-inputs',async()=>{credentialInputs?.dispose();});
  registerKimDecisionIpc(shutdownAwareIpc,defaultKimDecisionRuntime,event=>isYzjCliAuthSenderAllowed(event as Electron.IpcMainInvokeEvent,mainWindow,{rendererFile,devServer}));
  registerAssistantInboxIpc(shutdownAwareIpc,assistantInbox.service,assistantInbox.outbox,event=>isYzjCliAuthSenderAllowed(event as Electron.IpcMainInvokeEvent,mainWindow,{rendererFile,devServer}));
  const inboxOwner=assistantInbox;
  registerLifetimeDisposerStep('assistant-inbox',async()=>{inboxOwner.dispose();await inboxOwner.drain();});
  const assistantCalendarSource=inboxOwner.calendarSource;if(!assistantCalendarSource)throw Error('assistant_calendar_unavailable');
  registerLifetimeDisposerStep('assistant-calendar',()=>assistantCalendarSource.close());
  const assistantDerivedPorts=createAssistantDerivedMainPorts({store:loopRuntime.loopStore,evidenceStore:loopRuntime.evidenceStore,publication:loopPublicationService,calendarSource:assistantCalendarSource,memoryStore:()=>getDesktopMemoryStore(dataRoot),dataRoot,cwd:()=>process.cwd(),projectCwd:id=>projectCwdById.get(id)});
  assistantContextReader=assistantDerivedPorts.contextReader;
  desktopDurableStores.push({name:'assistant-inbox',async close(){inboxOwner.close();}});
  const assistantRuntime = createAssistantRuntime({
    derived:assistantDerivedPorts.derived,
    loopStore: loopRuntime.loopStore,
    evidenceStore: loopRuntime.evidenceStore,
    llmPort: loopLlmPort,
    collect:createAssistantRuntimeCollector({inbox:inboxOwner.service,snapshotReader:assistantSnapshotReader,calendarSource:assistantCalendarSource,contextReader:assistantContextReader,threadMetaStore}),
  });
    const assistantAnalysisSettings=new AssistantAnalysisSettings({store:loopRuntime.loopStore,
    models:()=>{const {config}=readAssistantModelConfiguration();return Object.entries(config.models).flatMap(([modelId,model])=>checkDesktopAssistantAnalysisProviderSupport(config,modelId).supported?[{modelId,label:(typeof model.label==='string'?model.label:modelId).slice(0,200)}]:[]);},
    bootstrap:async(modelId,prepare)=>{
      const {resolvePythonCommand}=await import('../../src/platform/plugins/install/dependencies.js');
      const pythonCommand=managedPythonCommand??resolvePythonCommand();
      const resources=await (prepare?prepareAssistantAnalysisResources:restoreAssistantAnalysisResources)({dataRoot,pythonCommand});
      return bootstrapDesktopAssistantAnalysisProvider({dataRoot:resources.dataRoot,pythonExecutable:resources.pythonExecutable,modelId});
    },onInvalidated:()=>{assistantPeriodicRuntime?.cancelCurrent();assistantPeriodicPolicy?.syncSchedule({requestSource:'scheduler'});},
  });
  await assistantAnalysisSettings.restore();
  const qualityFiles=createAssistantQualityFilePorts({
    chooseSave:async()=>{
      const zh=loopRuntime.loopStore.getAssistantProfile(DEFAULT_PERSONAL_ASSISTANT_ID)?.locale==='zh';
      const picked=await dialog.showSaveDialog({title:zh?'导出真实案例供人工复核（案例ID、摘要与时间；已遮盖已知凭据）':'Export real cases for human review (case IDs, summaries and times; known credentials redacted)',defaultPath:'assistant-quality-review.json',filters:[{name:'JSON',extensions:['json']}]});
      return picked.canceled||!picked.filePath?null:picked.filePath;
    },
    chooseOpen:async()=>{const picked=await dialog.showOpenDialog({properties:['openFile'],filters:[{name:'JSON',extensions:['json']}]});return picked.canceled||picked.filePaths.length!==1?null:picked.filePaths[0];},
  });
  registerLifetimeDisposerStep('assistant-quality-files',()=>qualityFiles.close());
  const assistantQualityProduct=createAssistantQualityProduct({knownSecrets:()=>assistantAnalysisSettings.current()?.knownSecrets?.()??[],store:loopRuntime.loopStore,dataRoot,provider:()=>assistantAnalysisSettings.current(),files:qualityFiles,
    collect:async profile=>{const now=Date.now();return assistantQualitySnapshotReader.collect({kind:'morning',profile,now,window:{from:now-14*86400000,to:now}});},
    confirmHumanReview:async kind=>{
      const zh=loopRuntime.loopStore.getAssistantProfile(DEFAULT_PERSONAL_ASSISTANT_ID)?.locale==='zh';
      const text=zh?(kind==='risk_review'?'我确认这些严重风险标签由人工在模型预测前核实，并按冻结的风险规则标注。':'我确认这些行动标签和分歧裁决来自人工复核，没有将模型生成的标签冒充人工标签。'):(kind==='risk_review'?'I confirm these severe-risk labels were reviewed by a human before model predictions, under the frozen risk rules.':'I confirm the action labels and adjudications are human-reviewed; model-generated labels are not represented as human labels.');
      const picked=await dialog.showMessageBox({type:'question',message:text,buttons:zh?['取消','确认人工复核并导入']:['Cancel','Confirm human review and import'],defaultId:0,cancelId:0});
      return picked.response===1?{userId:'desktop-user:'+createHash('sha256').update(dataRoot).digest('hex'),text}:false;
    },onCommitted:()=>{assistantPeriodicRuntime?.cancelCurrent();assistantPeriodicPolicy?.syncSchedule({requestSource:'scheduler'});},
  });
  assistantPeriodicPolicy=new AssistantPeriodicPolicyService({store:loopRuntime.loopStore,timeZone:loopRuntime.loopStore.getAssistantProfile(DEFAULT_PERSONAL_ASSISTANT_ID)!.timeZone,timedActionService,globalEnabled:()=>globalBackgroundAutoRunEnabled,
    onCommitted:()=>assistantPeriodicRuntime?.cancelCurrent(),
    qualification:()=>{const readiness=assistantPeriodicRuntime?.readiness();return readiness?.available?{qualityDigest:readiness.qualityDigest!,analysisContract:readiness.analysisContract!}:undefined;},
    delivery:services.assistantDigestDelivery,
  });
  assistantPeriodicRuntime=new AssistantPeriodicRuntime({store:loopRuntime.loopStore,policy:assistantPeriodicPolicy,globalEnabled:()=>globalBackgroundAutoRunEnabled,
    analysisPort:()=>assistantAnalysisSettings.current()?.port,quality:()=>assistantQualityProduct.quality(),
    collect:async({now,signal})=>{
      const profile=loopRuntime.loopStore.getAssistantProfile(DEFAULT_PERSONAL_ASSISTANT_ID)!;
      const profileJson=JSON.stringify(profile),snapshot=await assistantSnapshotReader.collect({kind:'morning',profile,now});signal?.throwIfAborted();
      const structuralRevisions=new Map(timedActionService.getActions().map(action=>[JSON.stringify(['timed_action',action.id]),JSON.stringify(action.nextDueAt??null)]));
      return {snapshot:{current:snapshot},coverage:snapshot.coverage,structuralRevisions,isCurrent:()=>JSON.stringify(loopRuntime.loopStore.getAssistantProfile(profile.id))===profileJson};
    },
    publish:async input=>{
      commitOrdinaryAssistantCheck({...input,store:loopRuntime.loopStore,evidenceStore:loopRuntime.evidenceStore});
      if(!input.output.recommendations.length)return;
      const source=await assistantContextReader.readMorningActionSource('scheduler');if(!source||source.runId!==input.runId||!source.isCurrent()||!input.isCurrent())return;
      const actions=loopRuntime.loopStore.projectAssistantActions(source,Date.now()).filter(proposal=>proposal.decision==='open'&&proposal.originRunId===input.runId);
      const revisions=actions.map(proposal=>({workItemIdentity:proposal.workItemIdentity,notifiableRevision:createHash('sha256').update(JSON.stringify([proposal.workItemIdentity,proposal.actionKind,proposal.evidenceRefs.map(ref=>input.structuralRevisions?.get(JSON.stringify([ref.kind,ref.id]))??null)])).digest('hex')}));
      const delivery=assistantPeriodicPolicy!.prepareDigest({runId:input.runId,revisions,isCurrent:()=>source.isCurrent()&&input.isCurrent(),requestSource:'scheduler'});
      if(delivery.status==='prepared')await assistantPeriodicPolicy!.dispatchDigest(delivery.envelope,{requestSource:'scheduler'});
    },
  });
  const periodicRunner=assistantPeriodicRuntime.runner();
  assistantPeriodicPolicy.syncSchedule({requestSource:'scheduler'});
  desktopIngressOwners.push({name:'assistant-periodic-runtime',stopAccepting:()=>{void assistantPeriodicRuntime!.close().catch(()=>{});},abortAllActive:()=>{void assistantPeriodicRuntime!.close().catch(()=>{});},drain:deadlineMs=>desktopShutdownGate.drain(deadlineMs)});
  registerLifetimeDisposerStep('assistant-periodic-runtime',()=>assistantPeriodicRuntime!.close());
  const assistantAwareRunner = createLoopExecutionAdapter({
    genericRunner: loopRuntime.runner,
    assistantRuntime,
    periodicRuntime:periodicRunner,
  });

  const assistantLaunchService=new AssistantLaunchService({store:loopRuntime.loopStore,port:services.assistantTaskAdmission,threadTargets:services.assistantThreadTargets,
    readSource:()=>assistantContextReader.readMorningActionSource('user'),
    readFollowUpSource:candidateId=>assistantContextReader.readAcceptedFollowUpSource(candidateId),
    isSourceLaunchable:source=>process.env.XIAOK_ASSISTANT_LOCAL_LAUNCH_PILOT==='1'&&!loopRuntime.loopStore.getLoopRunPublicationBasis(source.runId)&&readInstalledCurrentOwner(completionConsumerOwner({ownerKind:'loop_run',ownerId:source.runId})).kind==='ordinary',
  });
  const unsubscribeAssistantTaskTerminal=services.subscribeAssistantTaskTerminal(taskId=>{
    if(!desktopShutdownGate.isOpen)return;
    const writer=acquireAutomationWriter('assistant:terminal-projection');
    void assistantLaunchService.observeTask({taskId,requestSource:'scheduler'}).catch(()=>{console.warn('[assistant] task projection pending');}).finally(()=>writer.release());
  });
  registerLifetimeDisposerStep('assistant-launch-observations',async()=>{unsubscribeAssistantTaskTerminal();await assistantLaunchService.close();});
  const assistantActionService=new AssistantActionService({store:loopRuntime.loopStore,profileId:DEFAULT_PERSONAL_ASSISTANT_ID,readSource:requestSource=>assistantContextReader.readMorningDisplaySource(requestSource),canStart:()=>assistantLaunchService.available()});

  const assistantController = new AssistantController({
    actionService:assistantActionService,launchService:assistantLaunchService,analysisSettings:assistantAnalysisSettings,qualityReview:assistantQualityProduct,periodicPolicy:assistantPeriodicPolicy,periodicRuntime:assistantPeriodicRuntime,notificationReady:()=>services.assistantDigestDelivery.available(),isGlobalBackgroundEnabled:()=>globalBackgroundAutoRunEnabled,onProfileStatusChanged:()=>{assistantPeriodicRuntime?.cancelCurrent();assistantPeriodicPolicy?.syncSchedule({requestSource:'scheduler'});},
    calendarSource:assistantCalendarSource,calendarMemory:assistantDerivedPorts.calendarMemory,
    assistantService,
    candidates: loopRuntime.loopStore,
    memoryStore: getDesktopMemoryStore(dataRoot),
    memoryBackend: getDesktopMemoryBackend(dataRoot),
    kbStore: knowledgeBaseStore,
    resolveProjectCwd: projectId => projectCwdById.get(projectId),
    assistantPublication: loopPublicationService,
    readMorningConversation:()=>assistantContextReader.readMorningConversation(loopRuntime.loopStore.getAssistantProfile('default-personal-assistant')?.locale??'zh'),
  });
  const kswarmTeamService = createKSwarmTeamService({
    kswarmService,
    needsProposal: createProjectCapabilityNeedsProposalPort(loopLlmPort),
  });
  const kswarmSemanticService = createKSwarmSemanticService({
    kswarmService,
    teamService: kswarmTeamService,
  });
  const brokerReady = createDesktopServiceReadiness(() => kswarmStartPromise, () => kswarmService.getStatus());
  const rawCollaborationRoomBrokerClient = createCollaborationRoomBrokerClient({
    token: kswarmService.getIntentBrokerRoomToken(),
    ready: brokerReady,
  });
  // design §6.2 RoomHistoryReadCapability：getRoomMessagesPage 工具（进程级
  // 单例，desktop-services.ts 创建时已注册）需要延迟绑定这个 broker
  // client——它在 createDesktopServices 之后才创建，不能作为构造参数传入。
  const emitCollaborationRoomEvent = (event: unknown) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('desktop:collaborationRoom:event', event);
    }
  };
  const roomWorkspaceOwner = await acquireWorkspaceMutationOwner().catch(error => {
    console.warn('[room-workspace] physical owner unavailable:', (error as Error).message);
    return null;
  });
  const roomWorkspaceStore = new RoomWorkspaceLocalStore(join(USER_DATA_DIR, 'room-workspace.sqlite'));
  // macOS volume device ids drift across OS updates; without this sweep every
  // room binding would fail verifyRoot as "identity changed" after an update.
  void roomWorkspaceStore.healBindingRoots().then(healed => { if (healed.length) debugMain('room-workspace:identity-healed', healed); }).catch(() => undefined);
  const rawRoomWorkspaceBroker = createRoomWorkspaceBrokerClient({ ready: brokerReady, token: kswarmService.getIntentBrokerRoomToken(), isMutationOwner: () => roomWorkspaceOwner?.isOwner() === true });
  const scopedRoomClients = createRoomProjectScopeGuard({
    roomClient: rawCollaborationRoomBrokerClient, workspaceBroker: rawRoomWorkspaceBroker,
    kswarmRequest: (path, init) => kswarmService.request(path, { ...init, headers: { ...init?.headers, 'x-kswarm-mutation-token': kswarmService.getDesktopMutationToken() } }),
  });
  const collaborationRoomBrokerClient = scopedRoomClients.roomClient;
  services.bindConversationProjectRoomClient(collaborationRoomBrokerClient);
  services.bindRoomConversionBroker(collaborationRoomBrokerClient);
  const roomWorkspaceBroker = scopedRoomClients.workspaceBroker;
  setRoomHistoryBrokerClient(collaborationRoomBrokerClient);
  const ensureWorkspaceProtocol = () => ensureRoomWorkspaceProtocol({
    brokerProbe: () => roomWorkspaceBroker.probe(),
    kswarmProbe: async () => { const response = await kswarmService.request('/health'); return response.ok ? response.json() : { ok: false }; },
  });
  const roomWorkspaceProjectAdapter = createRoomWorkspaceProjectAdapter({
    broker: roomWorkspaceBroker, journal: roomWorkspaceStore,
    kswarmRequest: (path, init) => kswarmService.request(path, { ...init, headers: { ...init?.headers, 'x-kswarm-mutation-token': kswarmService.getDesktopMutationToken() } }),
  });
  const roomExecutionRouter = createRoomExecutionRouter({
    request: path => kswarmService.request(path),
    makeAdapter: options => createRoomExternalDiscussionAdapter(options),
  });
  const roomWorkspaceRuntime = createRoomWorkspaceRuntime({
    kswarmService,
    store: roomWorkspaceStore, broker: roomWorkspaceBroker, wake: collaborationRoomBrokerClient,
    execute: services.runCollaborationRoomAgentTask,
    projectAdapter: roomWorkspaceProjectAdapter,
    externalDiscussion: {
      resolve: (logicalAgentId,beforeEffects) => roomExecutionRouter.resolve(logicalAgentId,beforeEffects),
      execute: input => roomExecutionRouter.execute(input),
      getHostIdentity: roomId => rawRoomWorkspaceBroker.getHost(roomId),
    },
    executeProject: services.runWorkspaceProjectTask,
    ensureProtocol: ensureWorkspaceProtocol, notify: emitCollaborationRoomEvent,
    flushOutbox: () => roomWorkspaceService.flushOutbox(),
  });
  const roomWorkspaceService = createRoomWorkspaceService({
    cancelRoomExecution: roomId => roomWorkspaceRuntime.cancelRoom(roomId),
    store: roomWorkspaceStore, broker: roomWorkspaceBroker, isMutationOwner: () => roomWorkspaceOwner?.isOwner() === true,
    ensureProtocol: ensureWorkspaceProtocol,
    kswarmRequest: (path, init) => kswarmService.request(path, { ...init, headers: { ...init?.headers, 'x-kswarm-mutation-token': kswarmService.getDesktopMutationToken() } }),
    getRoomProjects: async roomId => {
      const snapshot = await collaborationRoomService.getRoom(roomId);
      return ('projects' in snapshot ? snapshot.projects : []) ?? [];
    },
  });
  const roomWorkspaceRecovery = createRoomWorkspaceRecovery({
    store: roomWorkspaceStore, broker: roomWorkspaceBroker,
    isMutationOwner: () => roomWorkspaceOwner?.isOwner() === true,
    flushOutbox: () => roomWorkspaceService.flushOutbox(),
    recoverAdditional: async () => {
      await roomWorkspaceRuntime.recoverExternalDiscussions();
      for (const roomId of await roomWorkspaceService.recoverMappings()) emitCollaborationRoomEvent({ type: 'workspace_changed', kind: 'workspace_changed', roomId });
      await roomWorkspaceProjectAdapter.retryPending();
    },
    notify: roomId => emitCollaborationRoomEvent({ type: 'workspace_changed', kind: 'workspace_changed', roomId }),
  });
  if(!dshSources)roomWorkspaceRecovery.start();
  registerLifetimeDisposerStep('room-workspace', async () => {
    await roomWorkspaceRecovery.stop();
    await roomWorkspaceRuntime.shutdown();
    roomWorkspaceStore.close();
    await roomWorkspaceOwner?.close();
  });
  registerRoomWorkspaceIpc(shutdownAwareIpc, roomWorkspaceService, event => {
    const source = event as { sender?: unknown; senderFrame?: unknown };
    return !!mainWindow && !mainWindow.isDestroyed() && source.sender === mainWindow.webContents
      && source.senderFrame === mainWindow.webContents.mainFrame
      && isTrustedDesktopRendererUrl(mainWindow.webContents.mainFrame.url, { rendererFile, devServer });
  }, emitCollaborationRoomEvent);
  const collaborationRoomWakeDispatcher = createCollaborationRoomWakeDispatcher({
    brokerClient: collaborationRoomBrokerClient,
    canExecute: async logicalAgentId => {
      const external = await roomExecutionRouter.resolve(logicalAgentId);
      return external === null || external.supported;
    },
    execute: services.runCollaborationRoomAgentTask,
    // Wake failures are otherwise invisible (dispatcher settles silently); keep
    // a main-debug trace so stalls like a drifted workspace root stay diagnosable.
    executeTurn: async input => {
      try {
        return await roomWorkspaceRuntime.run(input);
      } catch (error) {
        debugMain('room-wake:turn-failed', { roomId: input.roomId, roomMessageId: input.roomMessageId, logicalAgentId: input.logicalAgentId, error: String(error) });
        throw error;
      }
    },
    onEvent: emitCollaborationRoomEvent,
  });
  if(dshSources)bindOriginalScopedRoomWakeDispatcher(collaborationRoomWakeDispatcher,kswarmService);
  const collaborationRoomService = createCollaborationRoomService({
    prepareRoomDefaults: (input,signal) => prepareCollaborationRoomDefaults(input, {signal,llm:loopLlmPort,loadAgents:async()=>{const response=await kswarmService.request('/agents');if(!response.ok)throw Error('room_agents_unavailable');const body=await response.json();return Array.isArray(body.agents)?body.agents:[];}}),
    brokerClient: collaborationRoomBrokerClient,
    getExecutionCapabilities: agentIds => roomExecutionRouter.capabilities(agentIds),
    kswarmClient: {
      request: (path, init) => kswarmService.request(path, {
        ...(init as RequestInit | undefined),
        headers: {
          'x-kswarm-mutation-token': kswarmService.getDesktopMutationToken(),
          ...((init as RequestInit | undefined)?.headers ?? {}),
        },
      }),
    },
    sagaJournal: createRoomProjectSagaJournal({
      dbPath: join(USER_DATA_DIR, 'room-project-saga.sqlite'),
    }),
    wakeDispatcher: collaborationRoomWakeDispatcher,
    emitRoomEvent: emitCollaborationRoomEvent,
    stopRoomExecution: roomId => roomWorkspaceRuntime.cancelRoom(roomId),
  });
  services.bindConversationRoomCreator((input, context) => context.requestSource==='user' ? collaborationRoomService.createRoom(input,context) : Promise.resolve({ok:false,code:'room_actor_forbidden'}));
  registerSemanticDesktopIpc(shutdownAwareIpc, {
    assistant: assistantController,
    authorizeAssistant: createLoopPublicationIpcAuthorizer({getWindow: () => mainWindow, isTrustedUrl: url => isTrustedDesktopRendererUrl(url, {rendererFile, devServer})}),
    authorizeRoomDeletion: event => {
      const source = event as Electron.IpcMainInvokeEvent;
      return Boolean(mainWindow && !mainWindow.isDestroyed()
        && source.sender === mainWindow.webContents
        && source.senderFrame === mainWindow.webContents.mainFrame
        && isTrustedDesktopRendererUrl(mainWindow.webContents.mainFrame.url, {rendererFile, devServer}));
    },
    kswarm: kswarmSemanticService,
    collaborationRooms: {
      ...collaborationRoomService,
      cancelDiscussion: async (input: unknown) => {
        const value = input as { roomId?: unknown; requestId?: unknown };
        if (typeof value?.roomId !== 'string') return { ok: false, code: 'room_input_invalid' };
        const localCancel = roomWorkspaceRuntime.cancelRoom(value.roomId);
        const outcome = await collaborationRoomService.cancelDiscussion({ ...value, requestId: typeof value.requestId === 'string' ? value.requestId : randomUUID() });
        await localCancel.catch(() => undefined);
        return outcome;
      },
    },
  });
  const kswarmHandoffRoots = [join(app.getPath('home'), '.kswarm', 'handoff-packages'), join(app.getPath('home'), '.kswarm', 'projects')];
  const createMainRuntimeBridge = (brokerUrl = 'http://127.0.0.1:4318') => createKSwarmRuntimeBridge({
    kswarmService,
    allowedRoots: kswarmHandoffRoots,
    runDesktopTask: services.runKSwarmHandoffTask,
    runWorkspaceTask: input => roomWorkspaceRuntime.runProjectTask(input),
    runWorkflowNode: services.runKSwarmWorkflowNode,
    submitResult: (input) => submitKSwarmRuntimeResultToBroker({
      brokerUrl,
      participantId: XIAOK_DESKTOP_HOST_PARTICIPANT_ID,
      logicalParticipantId: input.targetParticipantId || XIAOK_WORKER_SEED_ID,
      projectId: input.projectId,
      taskId: input.taskId,
      runId: input.runId,
      result: input.result,
    }),
    submitWorkflowNodeResult: (input) => submitKSwarmWorkflowNodeResultToBroker({
      brokerUrl,
      participantId: XIAOK_DESKTOP_HOST_PARTICIPANT_ID,
      logicalParticipantId: input.targetParticipantId || XIAOK_WORKER_SEED_ID,
      handoff: input.handoff,
      output: input.output,
      reviewDecision: input.reviewDecision,
    }),
    });
  const dshRuntimeBridge=dshSources?createMainRuntimeBridge():undefined;
  const materialSourceCreation=createMainMaterialSource({userSource:mainUserControlSource,services});
  desktopFinalLifetimeSteps.push({name:'main-material-source',async run(){await sealAndDrainMainMaterialSource(await materialSourceCreation);}});
  const mainMaterialSource=await materialSourceCreation;
  if(desktopShutdownCoordinator.isQuitting){await sealAndDrainMainMaterialSource(mainMaterialSource);return window;}
  if(dshSources){
    const composition=await composeOriginalMainDshRuntime({services,sources:dshSources,roomRuntime:roomWorkspaceRuntime,roomDispatcher:collaborationRoomWakeDispatcher,directBridge:dshRuntimeBridge!,materialSource:mainMaterialSource,brokerClient:rawCollaborationRoomBrokerClient});
    const original=readOriginalMainDshRuntimeBinding(services,dshSources,composition);
    await bindOriginalMainDshKSwarmService(services,dshSources).catch(raw=>rejectOriginalMainDshRuntimeStartup(services,dshSources,composition,raw));
    await bindOriginalMainDshBrokerService(services,dshSources).catch(raw=>rejectOriginalMainDshRuntimeStartup(services,dshSources,composition,raw));
    desktopIngressOwners.push(original.ingress);
    if(!desktopShutdownGate.isOpen){original.ingress.stopAccepting();return window;}
    registerDshSettingsIpc(shutdownAwareIpc,original.controller,mainUserControlSource);
    await startOriginalMainDshServicesRecovery(services,dshSources,composition);
    if(!desktopShutdownGate.isOpen)return window;
    kswarmStartPromise=startMainKSwarm().then(async()=>{
      if(!desktopShutdownGate.isOpen)return;
      await startOriginalMainDshServicesRemoteRecovery(services,dshSources,composition);
      await startOriginalMainDshRuntimePolling(services,dshSources,composition);
      if(!desktopShutdownGate.isOpen)return;
      roomWorkspaceRecovery.start();
    }).catch(raw=>rejectOriginalMainDshRuntimeStartup(services,dshSources,composition,raw));
    // Retain the rejection before later callers await the same startup.
    void kswarmStartPromise.catch(()=>undefined);
    await reconcileStartupArtifacts();
  }

  await registerDesktopIpc(shutdownAwareIpc, window, services, {
    materialSource:mainMaterialSource,
    materialUserSource:mainUserControlSource,
    modelProbeUserSource:mainUserControlSource,
    loopRuntime: { ...loopRuntime, runner: assistantAwareRunner },
    getMainWindow: () => mainWindow,
    registerLifetimeDisposer: dispose => registerLifetimeDisposerStep('desktop-ipc-views', async () => { dispose(); }),
    multiAgentAuthorize: event => {
      if (!mainWindow || mainWindow.isDestroyed() || event.sender.isDestroyed() || event.sender !== mainWindow.webContents
        || event.senderFrame !== mainWindow.webContents.mainFrame
        || !isTrustedDesktopRendererUrl(mainWindow.webContents.mainFrame.url, { rendererFile, devServer })) return null;
      return { actorId: `desktop-user:${services.multiAgent?.profileId ?? 'unavailable'}` };
    },
  });
  debugMain('createWindow:ipc-registered');
  automationConfigProducers.set('desktop:automations:getOverviewSnapshot', () => buildAutomationOverviewSnapshot({
    loopStore: loopRuntime.loopStore,
    timedActionStore,
    globalBackgroundAutoRunEnabled,
  }));

  // Register channel tools with AI runner (for sending messages to yunzhijia, discord, etc.)
  services.registerChannelTools();

  // Register skill tools with AI runner (for installing/uninstalling skills)
  services.registerSkillTools();

  // Deploy bundled plugins (report-creator, slide-creator) to ~/.xiaok/plugins/
  const pluginDeployment = deployBundledPluginFiles();
  debugMain('createWindow:plugins-deployed', {
    deployed: pluginDeployment.deployed,
    pythonState: pluginDeployment.pythonState,
  });

  // Register MCP plugin tools (connects to MCP servers declared in the plugins dir)
  let runtimeBridgeFallbackTimer: ReturnType<typeof setTimeout> | null = null;
  let runtimeBridgeStartEpoch = 0;
  let runtimeBridgeStopping: Promise<void> | undefined;
  const stopRuntimeBridge = (): Promise<void> => {
    if (runtimeBridgeStopping) return runtimeBridgeStopping;
    let complete!: () => void, fail!: (error: unknown) => void;
    const stopping = new Promise<void>((resolve, reject) => { complete = resolve; fail = reject; });
    runtimeBridgeStopping = stopping; // Capture before a synchronous close can reenter.
    void (async () => { try { await stopping; } catch {} })();
    runtimeBridgeStartEpoch += 1;
    if (runtimeBridgeFallbackTimer) {
      clearTimeout(runtimeBridgeFallbackTimer);
      runtimeBridgeFallbackTimer = null;
    }
    const owned = [...runtimeBridgeClients];
    runtimeBridgeStarted = false;
    // Every original synchronous stop is attempted before the first await.
    const pending: Promise<void>[] = [], failures: unknown[] = [];
    for (const client of owned) {
      try { pending.push(client.stop()); } catch (error) { failures.push(error); }
    }
    void (async () => {
      for (const raw of pending) { try { await raw; } catch (error) { failures.push(error); } }
      if (failures.length) {
        fail(new AggregateError(failures, 'runtime_bridge_clients_stop_unconfirmed'));
        return; // Retain memo and client references; never reopen an unconfirmed generation.
      }
      for (const client of owned) {
        const index = runtimeBridgeClients.indexOf(client);
        if (index >= 0) runtimeBridgeClients.splice(index, 1);
      }
      runtimeBridgeStopping = undefined;
      complete();
    })();
    return stopping;
  };
  const startRuntimeBridge = () => {
    if (runtimeBridgeStopping || runtimeBridgeStarted || !desktopShutdownGate.isOpen) return;
    const startEpoch = ++runtimeBridgeStartEpoch;
    runtimeBridgeStarted = true;
    if (runtimeBridgeFallbackTimer) {
      clearTimeout(runtimeBridgeFallbackTimer);
      runtimeBridgeFallbackTimer = null;
    }
    void brokerReady().then(async () => {
      if (!desktopShutdownGate.isOpen || startEpoch !== runtimeBridgeStartEpoch) return;
      const { loadConfig } = await import('../../src/utils/config.js');
      if (!desktopShutdownGate.isOpen || startEpoch !== runtimeBridgeStartEpoch) return;
      const cfg = await loadConfig();
      if (!desktopShutdownGate.isOpen || startEpoch !== runtimeBridgeStartEpoch) return;
      const rawConcurrency = cfg.kswarm?.maxConcurrentTasks ?? 3;
      const maxConcurrentTasks = Math.max(1, Math.min(10, rawConcurrency));
      const brokerUrl = dshSources ? 'http://127.0.0.1:4318' : desktopServiceUrl('broker');
      const originalRuntimeBridge=dshRuntimeBridge??createMainRuntimeBridge(brokerUrl);
      const runtimeBridge = {
        ...originalRuntimeBridge,
        handleAssignPo: (input: { payload: Record<string, unknown>; targetParticipantId?: string }) => services.runKSwarmAssignPo({ ...input, startAfterPlanning: true }),
        handleReviewSubmission: (input: { payload: Record<string, unknown>; targetParticipantId?: string }) => services.runKSwarmReviewSubmission(input),
        handlePlanApproved: (input: { payload: Record<string, unknown>; targetParticipantId?: string }) => services.runKSwarmPlanApproved(input),
        handleReadinessProbe: (input: { payload: Record<string, unknown>; targetParticipantId?: string }) => services.runKSwarmReadinessProbe(input),
      };
      runtimeBridgeClients.push(
        createKSwarmRuntimeBridgeBrokerClient({
          kswarmService,
          brokerUrl,
          participantId: XIAOK_DESKTOP_HOST_PARTICIPANT_ID,
          participantKind: 'service',
          alias: 'Xiaok Desktop',
          roles: ['desktop_runtime_host'],
          capabilities: ['research', 'analysis', 'coding', 'testing', 'design', 'planning', 'reporting', 'slides'],
          allowedRoots: kswarmHandoffRoots,
          bridge: runtimeBridge,
          maxConcurrentTasks,
        }),
      );
      for (const client of runtimeBridgeClients) {
        client.start().catch((error) => {
          console.warn('[main] Failed to start kswarm runtime bridge client:', (error as Error).message);
        });
      }
    }).catch(error => {
      if (dshSources) { debugMain('runtime-bridge:startup-unconfirmed'); return; }
      if (startEpoch === runtimeBridgeStartEpoch) runtimeBridgeStarted = false;
      console.warn('[main] Runtime bridge startup failed:', error instanceof Error ? error.message : 'runtime_bridge_startup_failed');
      desktopServicesDegradedNoticeOnce(error instanceof Error ? error.message : 'runtime_bridge_startup_failed');
    });
  };
  const stopRuntimeReadiness = kswarmService.onStatusChange(status => {
    if (status.running && !status.lastError) startRuntimeBridge();
  });
  registerLifetimeDisposerStep('runtime-bridge-readiness', async () => stopRuntimeReadiness());
  restartRuntimeBridgeService = async () => {
    await stopRuntimeBridge();
    startRuntimeBridge();
  };

  let powerSuspendedAtMs = 0;
  const postRuntimePower = async (path: '/runtime/suspend' | '/runtime/resume', body?: unknown) => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2_000);
    try {
      await brokerReady();
      await fetch(`${desktopServiceUrl('kswarm')}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (error) {
      console.warn(`[main] kswarm ${path} call failed:`, (error as Error).message);
    } finally {
      clearTimeout(timer);
    }
  };
  powerMonitor.on('suspend', () => {
    powerSuspendedAtMs = Date.now();
    debugMain('powerMonitor:suspend');
    void postRuntimePower('/runtime/suspend');
  });
  powerMonitor.on('resume', () => {
    const sleptMs = powerSuspendedAtMs ? Date.now() - powerSuspendedAtMs : 0;
    powerSuspendedAtMs = 0;
    debugMain('powerMonitor:resume');
    void restartRuntimeBridgeService().catch(error => { debugMain('runtime-bridge:restart-unconfirmed', error instanceof Error ? error.message : String(error)); });
    void postRuntimePower('/runtime/resume', { sleptMs });
  });

  assertMcpRegistrationPromiseAmbient();
  if (!desktopShutdownGate.isOpen) return window;
  // Pre-register before MCP's unshift: final MCP precedes this gateway join.
  let mobileGatewayStopRetirement: Promise<void> | undefined;
  let mobileGatewaySuffixFailure: { error: unknown } | undefined;
  desktopFinalLifetimeSteps.unshift({ name: 'mobile-gateway-stop', run: async () => {
    const retirement = mobileGatewayStopRetirement;
    if (!retirement) return; // No stop started; no closed/retired assertion.
    try { await retirement; }
    catch (error) {
      if (mobileGatewaySuffixFailure) throw new AggregateError([error, mobileGatewaySuffixFailure.error], 'mobile_gateway_and_lifetime_cleanup_failed');
      throw error;
    }
  } });
  runtimeBridgeFallbackTimer = setTimeout(startRuntimeBridge, 10_000);
  const mcpRegistrationOwner = startOwnedMcpRegistration({
    isOpen: () => desktopShutdownGate.isOpen,
    acquireWriter: () => desktopShutdownGate.acquire('bootstrap_queue', 'mcp-tools-registration'),
    // Original ordinary bridge cleanup still closes first. This early-owned
    // final fallback also covers startup abort before that step is installed.
    registerFinalLifetime: dispose => { desktopFinalLifetimeSteps.unshift({ name: 'mcp-tools-registration', run: dispose }); },
    register: () => services.registerMcpTools(),
    startBridge: startRuntimeBridge,
    reportRegistrationFailure: error => debugMain('createWindow:mcp-registration-failed', error instanceof Error ? error.message : String(error)),
    reportOwnershipFailure: error => debugMain('createWindow:mcp-registration-ownership-failed', error instanceof Error ? error.message : String(error)),
  });
  const mcpRegistrationPromise = mcpRegistrationOwner.registered;
  debugMain('createWindow:mcp-registration-started');

  const assistantMorningDelivery=createAssistantMorningDelivery({
    loopStore:loopRuntime.loopStore,timedStore:timedActionStore,ledger:new AssistantMorningNotificationLedger(inboxOwner.store.db),
    profile:()=>loopRuntime.loopStore.getAssistantProfile('default-personal-assistant'),
    readMorningRun:id=>assistantContextReader.readMorningRun(id),notificationPort:createElectronDesktopNotificationPort(),
    ready:()=>!!mainWindow&&!mainWindow.isDestroyed()&&!mainWindow.webContents.isDestroyed()&&!mainWindow.webContents.isLoadingMainFrame(),
    isOpen:()=>desktopShutdownGate.isOpen,
    refresh:()=>mainWindow?.webContents.send('desktop:assistantInbox:changed'),
    focus:()=>{const window=mainWindow;if(!window||window.isDestroyed())return;if(window.isMinimized())window.restore();window.show();window.focus();window.webContents.send('desktop:assistantInbox:focus');},
  });
  desktopIngressOwners.push({name:'assistant-morning-delivery',stopAccepting:()=>assistantMorningDelivery.stopAccepting(),abortAllActive:()=>assistantMorningDelivery.stopAccepting(),drain:async()=>{await assistantMorningDelivery.close();return true;}});
  registerLifetimeDisposerStep('assistant-morning-delivery',()=>assistantMorningDelivery.close());

  const loopTimedCompletion=createLoopTimedCompletionHost({
    timedStore:timedActionStore,loopStore:loopRuntime.loopStore,
    taskPort:{recoverTask:async taskId=>(await services.recoverTask(taskId)).snapshot??undefined},
    captureAdmission(){const original=services.captureLoopPublicationAdmission();return()=>{original();if(!desktopShutdownGate.isOpen)throw Error('loop_timed_shutdown');};},
  });
  const publishScheduledTaskEvent = (event: ScheduledTaskDueEvent): boolean => {
    const window = mainWindow;
    if (!window || window.isDestroyed() || window.webContents.isDestroyed() || window.webContents.isLoadingMainFrame()) return false;
    try { window.webContents.send('desktop:scheduledTaskDue', event); }
    catch (error) { debugMain('scheduled:send-failed', String(error)); return false; }
    if (event.completed || !event.success) {
      const title = event.title || event.taskId;
      void Promise.resolve(createElectronDesktopNotificationPort().show({
        title: event.completed && event.success ? `定时任务已完成：${title}` : `定时任务失败：${title}`,
        body: event.success ? '结果已生成，点击查看。' : (event.error || '点击查看运行详情。'),
        silent: false,
        onClick: () => {
          const current = mainWindow;
          if (!current || current.isDestroyed()) return;
          if (current.isMinimized()) current.restore();
          current.show(); current.focus();
          current.webContents.send('desktop:scheduledTaskFocus', {taskId: event.taskId, runtimeTaskId: event.runtimeTaskId});
        },
      })).catch(error => debugMain('scheduled:notification-failed', String(error)));
    }
    return true;
  };
  const reconcileScheduledTasks = createScheduledTaskDeliveryReconciler({
    store: timedActionStore,
    readSnapshot: taskId => services.readScheduledTaskSnapshot(taskId),
    publish: publishScheduledTaskEvent,
    onError: error => debugMain('scheduled:completion-reconcile-failed', String(error)),
  });
  const timedActionScheduler = new TimedActionScheduler(timedActionStore, {
    reconcileScheduledTasks:async signal=>{await reconcileScheduledTasks(signal);await assistantMorningDelivery.reconcile();},
    loopCompletion:loopTimedCompletion,
    acquireWriter: acquireAutomationWriter,
    executors: createDesktopTimedActionExecutors({
      getMainWindow: () => mainWindow,
      loopRuntime,
      assistantRuntime,
      periodicRuntime:periodicRunner,
      createTask: (input) => services.createBackgroundTask(input),
      executeRoomTask: createRoomScheduledTaskDispatch({
        getWorkspace: roomId=>roomWorkspaceService.getCollaborationRoomWorkspace({roomId}),
        sendWake: collaborationRoomBrokerClient.sendScheduledRoomWake,
        dispatch: input=>collaborationRoomWakeDispatcher.dispatchMessage(input),
        onError: error=>debugMain('room-scheduled-task:dispatch-failed',String(error)),
      }),
    }),
    isGlobalBackgroundAutoRunEnabled: () => globalBackgroundAutoRunEnabled,
    resolveLinkedLoopRun: ({ action, timedActionRunId }) => loopRuntime.resolveTimedActionLoopRun({
      action,
      timedActionRunId,
    }),
    onRunComplete: event => {
      if(event.action.executor.kind==='loop')return assistantMorningDelivery.handle(event);
      if (event.action.executor.kind !== 'agent_task' || event.action.executor.roomTarget || event.status === 'publication_pending') return;
      publishScheduledTaskEvent({
        taskId: event.action.id, runId: event.runId, runtimeTaskId: event.runtimeTaskId,
        ...scheduledRunPresentation({status: event.status, runtimeTaskId: event.runtimeTaskId}),
        success: event.status === 'success', title: event.action.title || event.action.id,
        lastRunAt: event.action.lastDueAt ?? event.finishedAt, nextRunAt: event.action.nextDueAt, error: event.error,
      });
    },
  });
  desktopIngressOwners.push({
    name: 'timed-action-scheduler',
    stopAccepting: () => {timedActionScheduler.stopAccepting();void loopTimedCompletion.close().catch(()=>{});},
    abortAllActive: reason => timedActionScheduler.abortAllActive(reason),
    drain: deadlineMs => desktopShutdownGate.drain(deadlineMs),
  });
  if (desktopShutdownCoordinator.isQuitting) timedActionScheduler.stopAccepting();
  else timedActionScheduler.start();

  const scheduledProducers = new Map<string, IpcHandlerListener>();
  const scheduledIpc: IpcHandleRegistrar = {handle(channel, listener) {scheduledProducers.set(channel, listener);}};
  registerScheduledTimedActionIpc(shutdownAwareIpc, scheduledProducers);

  scheduledIpc.handle('desktop:syncScheduledTasks', (_event, tasks) => {
    // Deprecated compatibility endpoint. Renderer must not replace main state.
    return timedActionService.listScheduledTasks();
  });
  scheduledIpc.handle('desktop:getScheduledTasks', () => {
    return timedActionService.listScheduledTasks();
  });
  scheduledIpc.handle('desktop:createScheduledTask', (_event, input) => {
    return timedActionService.createScheduledTask(input, {requestSource: 'user'});
  });
  scheduledIpc.handle('desktop:loops:createSchedule', (_event, input) => {
    debugMain('loops:createSchedule', { loopId: (input as any)?.loopId, title: (input as any)?.title });
    try {
      if (!input || typeof input !== 'object' || Array.isArray(input)) {
        throw new Error('loop schedule input must be an object');
      }
      const record = input as Record<string, unknown>;
      const loopId = typeof record.loopId === 'string' && record.loopId.trim().length > 0
        ? record.loopId
        : '';
      if (!loopId) {
        throw new Error('loopId must be a non-empty string');
      }
      const template = loopRuntime.loopStore.getUserLoopTemplate(loopId);
      if (!template) {
        throw new Error('user loop template does not exist');
      }
      if (!record.trigger || typeof record.trigger !== 'object' || Array.isArray(record.trigger)) {
        throw new Error('trigger must be an object');
      }
      const result = timedActionService.createLoopSchedule({
        id: typeof record.id === 'string' ? record.id : undefined,
        loopId,
        title: typeof record.title === 'string' && record.title.trim().length > 0
          ? record.title
          : loopRuntime.loopStore.getLoopDefinition(loopId)?.title ?? 'Loop schedule',
        description: typeof record.description === 'string' ? record.description : undefined,
        trigger: record.trigger as never,
        source: 'user',
      }, {requestSource: 'user'});
      debugMain('loops:createSchedule ok', { loopId, actionId: (result as any)?.id });
      return result;
    } catch (e) {
      debugMain('loops:createSchedule failed', { error: String(e) });
      throw e;
    }
  });
  scheduledIpc.handle('desktop:loops:getScheduleBindings', () => {
    return timedActionService.listLoopScheduleBindings();
  });
  scheduledIpc.handle('desktop:updateScheduledTask', (_event, input) => {
    return timedActionService.updateScheduledTask(input, {requestSource: 'user'});
  });
  scheduledIpc.handle('desktop:setScheduledTaskStatus', (_event, id: string, status: 'active' | 'paused') => {
    return timedActionService.setScheduledTaskStatus(id, status, undefined, {requestSource: 'user'}) ?? null;
  });
  scheduledIpc.handle('desktop:cancelScheduledTask', (_event, id: string) => {
    return timedActionService.cancelScheduledTask(id, undefined, {requestSource: 'user'});
  });
  scheduledIpc.handle('desktop:getTimedActions', () => {
    return timedActionService.getActions();
  });
  scheduledIpc.handle('desktop:getRecentScheduledDeliveries', () => timedActionService.getRecentScheduledDeliveries());
  scheduledIpc.handle('desktop:getTimedActionRuns', (_event, actionId: string) => {
    return timedActionService.getRuns(actionId);
  });
  scheduledIpc.handle('desktop:scheduledTasks:clearRunHistory', (_event, actionId: string, statuses?: unknown) => {
    if (typeof actionId !== 'string' || actionId.trim().length === 0) {
      throw new Error('actionId must be a non-empty string');
    }
    const validStatuses = Array.isArray(statuses) && statuses.every((s) => typeof s === 'string')
      ? (statuses as string[])
      : undefined;
    return timedActionService.clearScheduledTaskRunHistory(actionId, validStatuses, {requestSource: 'user'});
  });
  scheduledIpc.handle('desktop:timedAction:approveAuto', (_event, actionId: string) => {
    return timedActionService.approveAuto(actionId, {requestSource: 'user'}) ?? null;
  });
  scheduledIpc.handle('desktop:timedAction:revokeAuto', (_event, actionId: string) => {
    return timedActionService.revokeAuto(actionId, {requestSource: 'user'}) ?? null;
  });

  // Thread meta (GTD / pinned) — persistent via SQLite in main process
  onSkillCatalogChanged(() => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send('desktop:skillsChanged');
  });
  const broadcastThreadMeta = (snapshot: ThreadMetadataSnapshotDto) => {
    if (!mainWindow || mainWindow.isDestroyed()) return;
    mainWindow.webContents.send('desktop:threadMetaChanged', snapshot);
  };
  registerThreadMetadataIpc(shutdownAwareIpc, threadMetaStore, broadcastThreadMeta);

  // Design v58 §5.5: both former `before-quit` listeners are now steps of the
  // single coordinator-owned lifetime disposer, so each runs at most once and
  // provider close is actually awaited before the process exits.
  registerLifetimeDisposerStep('provider-runtime', () => pluginProviderRuntime.dispose());
  registerLifetimeDisposerStep('kswarm-and-bridges', async () => {
    runtimeBridgeStartEpoch += 1;
    runtimeBridgeStarted = false;
    kswarmStreamBridge.dispose();
    if (runtimeBridgeFallbackTimer) {
      clearTimeout(runtimeBridgeFallbackTimer);
      runtimeBridgeFallbackTimer = null;
    }
    await stopRuntimeBridge();
    timedActionScheduler.stop();
    // SQLite owners close only in the coordinator durable-store phase.
    mobileBonjourAdvertiser.stop();
    // Same known-native async stop/receiver/arguments; own its first exact raw.
    assertMcpRegistrationPromiseAmbient();
    let completeGateway!: () => void, failGateway!: (error: unknown) => void;
    const gatewayRetirement = new McpNativePromise<void>((resolve, reject) => { completeGateway = resolve; failGateway = reject; });
    mobileGatewayStopRetirement = gatewayRetirement; // Before producer/prefix reentry.
    void (async () => { try { await gatewayRetirement; } catch {} })();
    void (async () => {
      const failures: unknown[] = [];
      try {
        const raw = mobileGateway.stop();
        await raw;
      } catch (error) {
        failures.push(error);
        try { debugMain('mobileGateway.stop failed', error instanceof Error ? error.message : String(error)); }
        catch (logError) { failures.push(logError); }
      }
      if (failures.length === 1) failGateway(failures[0]);
      else if (failures.length > 1) failGateway(new AggregateError(failures, 'mobile_gateway_stop_failed'));
      else completeGateway();
    })();
    // Keep invocation timing: gateway starts, then relay, then MCP.
    try { mobileRelayBridge?.stop(); await mcpRegistrationOwner.dispose(); }
    catch (error) {
      mobileGatewaySuffixFailure = { error };
      throw error; // Let existing final MCP run before the gateway fallback join.
    }
    await gatewayRetirement; // Normal tail join; error paths join in final fallback.
  });

  // Reminder IPC handlers
  scheduledIpc.handle('desktop:createReminder', (_event, input: { content: string; scheduleAt: number; timezone?: string }) => {
    return timedActionService.createReminder(input.content, input.scheduleAt, input.timezone, {requestSource: 'user', ownerKind: 'user', ownerId: 'desktop-user'});
  });
  scheduledIpc.handle('desktop:listReminders', () => timedActionService.listReminders());
  scheduledIpc.handle('desktop:cancelReminder', (_event, id: string) => timedActionService.cancelReminder(id, {requestSource: 'user'}));
  scheduledIpc.handle('desktop:getReminderStatus', () => timedActionService.getReminderStatus());

  // Skill debug config IPC handlers
  registerDesktopSmallConfigIpc(shutdownAwareIpc, services);

  // Setup menubar with K icon
  setupMenuBar(window);
  debugMain('createWindow:menubar-ready');

  // Setup auto-updater (production only)
  if (process.env.NODE_ENV !== 'development' && !process.env.XIAOK_DESKTOP_DEV_SERVER) {
    setupAutoUpdater(window, (event, diagnostic) => debugMain(`updater:${event}`, diagnostic), { requestSource: 'scheduler' }).catch((err) => {
      debugMain('setupAutoUpdater failed', err instanceof Error ? err.message : String(err));
    });
  }
  debugMain('createWindow:before-load');

  if (devServer) {
    await window.loadURL(devServer);
  } else {
    await window.loadFile(rendererFile);
  }
  debugMain('createWindow:loaded');
  // Historical validation stays behind existing task/agent admission gates,
  // while the first frame can load. Shutdown owns the full recovery operation.
  const taskRecovery = startDesktopTaskRecovery(desktopShutdownGate, async () => {
    debugMain('task-recovery:started');
    await services.recoverStaleTasks();
    debugMain('task-recovery:completed');
  });
  void taskRecovery?.catch(error => {
    debugMain('task-recovery:failed');
    console.error('[main] recoverStaleTasks failed (startup continues):', error);
  });
  if (desktopShutdownGate.isOpen) {
    const writer = acquireAutomationWriter('assistant:recover-accepting');
    void assistantController.recoverAccepting({requestSource: 'scheduler'}).catch(error => {
      console.warn('[main] assistant candidate recovery failed:', (error as Error).message);
    }).finally(() => writer.release());
  }

  // Python discovery, venv creation and dependency checks are intentionally
  // post-interactive. Static plugin files are already available, while Python
  // MCP servers remain fail-closed until this main-process-owned command exists.
  if (!desktopShutdownGate.isOpen) return window;
  // Register ownership before the real producer starts; retirement is not a
  // physical child/process-tree ACK. Standard native-Promise realm required.
  const pythonWriter = desktopShutdownGate.acquire('bootstrap_queue', 'plugin-python-runtime');
  let completePythonRetirement!: () => void;
  let failPythonRetirement!: (error: unknown) => void;
  const pythonRetirement = new Promise<void>((resolve, reject) => {
    completePythonRetirement = resolve; failPythonRetirement = reject;
  });
  registerLifetimeDisposerStep('plugin-python-runtime-preparation', () => pythonRetirement);
  // Observe before producer. The lifecycle receives the exact same reservation
  // and its original rejected reason, not a swallowed-error replacement.
  void (async () => {
    try { await pythonRetirement; }
    catch (error) {
      try { debugMain('createWindow:python-retirement-failed', error instanceof Error ? error.message : String(error)); } catch {}
    }
  })();
  const runPythonPreparation = async (): Promise<void> => {
    try {
      const pythonResult = await prepareBundledPluginPythonRuntime(pluginDeployment);
      if (!desktopShutdownGate.isOpen) return;
      managedPythonCommand = pythonResult.pythonCommand;
      debugMain('createWindow:python-runtime-ready', pythonResult);
      const mcpRegistered = await mcpRegistrationPromise;
      if (!desktopShutdownGate.isOpen) return;
      if (!mcpRegistered) {
        services.markDeferredPythonMcpToolsUnavailable();
        return;
      }
      if (managedPythonCommand) {
        await services.registerDeferredPythonMcpTools();
      } else {
        services.markDeferredPythonMcpToolsUnavailable();
      }
      if (!desktopShutdownGate.isOpen) return;
      const started = await services.startPluginProviderRuntime().catch((error) => {
        debugMain('provider-runtime:start-failed', error instanceof Error ? error.message : String(error));
        return { started: false as const };
      });
      debugMain('provider-runtime:start', started);
    } catch (error) {
      debugMain('createWindow:python-runtime-failed', error instanceof Error ? error.message : String(error));
      if (!desktopShutdownGate.isOpen) throw error;
      const mcpRegistered = await mcpRegistrationPromise;
      if (!desktopShutdownGate.isOpen) throw error;
      services.markDeferredPythonMcpToolsUnavailable();
      if (!mcpRegistered) return;
      const started = await services.startPluginProviderRuntime().catch(() => ({ started: false as const }));
      debugMain('provider-runtime:start-after-python-failure', started);
    }
  };
  void (async () => {
    try {
      try { await runPythonPreparation(); }
      finally { pythonWriter.release(); }
      completePythonRetirement();
    } catch (error) { failPythonRetirement(error); }
  })();
  return window;
}

function configureDesktopView(window: BrowserWindow, devServer?: string): void {
  window.on('closed', () => {
    destroyMenuBar();
    if (mainWindow === window) {
      mainWindow = null;
    }
  });
  attachCloseToMinimize(window, process.platform, () => !desktopShutdownCoordinator.isQuitting);
  attachWindowRepaintHandlers(window);

  window.webContents.setWindowOpenHandler(({ url }) => {
    const filePath = resolveLocalFileOpenPath(url);
    if (filePath) {
      void shell.openPath(filePath);
    } else if (isAllowedShellExternalUrl(url)) {
      void shell.openExternal(url);
    } else {
      debugMain('external-open:blocked', { url });
    }
    return { action: 'deny' };
  });
  window.webContents.on('will-navigate', (event, url) => {
    if (url.startsWith('file://')) return;
    if (!isAllowedNavigationUrl(url)) {
      event.preventDefault();
      if (isAllowedShellExternalUrl(url)) {
        void shell.openExternal(url);
      } else {
        debugMain('navigation-external-open:blocked', { url });
      }
    }
  });

  // CSP — Report-Only mode to observe violations before enforcing
  const isDev = !!devServer;
  const cspDirectives = [
    "default-src 'self'",
    `script-src 'self'${isDev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self' data:",
    `connect-src 'self' ws://127.0.0.1:* http://127.0.0.1:* https:${isDev ? ' ws://localhost:*' : ''}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    if (details.resourceType === 'mainFrame' || details.resourceType === 'subFrame') {
      callback({
        responseHeaders: {
          ...details.responseHeaders,
          'Content-Security-Policy-Report-Only': [cspDirectives],
        },
      });
    } else {
      callback({});
    }
  });

}

function restoreOrCreateWindow(): void {
  const window = mainWindow && !mainWindow.isDestroyed() ? mainWindow : BrowserWindow.getAllWindows()[0];
  if (window) {
    restoreExistingWindow(window);
    return;
  }
  void createWindow();
}

const packagedKimiSmokeResultPath = process.env.XIAOK_KIMI_PACKAGED_SMOKE_RESULT;

if (packagedKimiSmokeResultPath) {
  app.whenReady().then(async () => {
    const { runPackagedKimiSmoke } = await import('./kimi-packaged-smoke.js');
    await runPackagedKimiSmoke(packagedKimiSmokeResultPath, {
      packagedApp: { resourcesPath: process.resourcesPath, isPackaged: app.isPackaged },
    });
    app.exit(0);
  }).catch((error) => {
    console.error('[main] packaged Kimi smoke failed:', error);
    app.exit(1);
  });
} else if (!singleInstanceLock) {
  debugMain('single-instance-lock:failed');
  app.quit();
} else {
  const contextApplicationNavigation = attachContextApplicationNavigation({
    argv: process.argv,
    isReady: () => app.isReady(),
    isOpen: () => desktopShutdownGate.isOpen,
    open: async () => {
      const window = await createWindow();
      if (!desktopShutdownGate.isOpen || window.isDestroyed()) throw Error('context_navigation_closed');
      restoreExistingWindow(window);
      return { getURL: () => window.webContents.getURL(), loadURL: (url: string) => window.loadURL(url) };
    },
    isTrusted: url => isTrustedDesktopRendererUrl(url, { rendererFile: join(__dirname, '../../../renderer/index.html'), devServer: process.env['XIAOK_DESKTOP_DEV_SERVER'] }),
    registerProtocol: () => registerContextProtocol(app, process.platform),
    subscribeOpenUrl: handler => { app.on('open-url', handler); return () => { app.removeListener('open-url', handler); }; },
    unavailable: () => debugMain('context-navigation:unavailable'),
  });
  app.whenReady().then(async () => {
    debugMain('app:whenReady');
    if(process.platform==='darwin')registerCredentialMigrationPrompt(async()=>{
      const zh=app.getLocale().toLowerCase().startsWith('zh');
      const result=await dialog.showMessageBox({
        type:'question',defaultId:0,cancelId:0,
        message:zh?'迁移旧钥匙串凭证？':'Migrate older Keychain credentials?',
        detail:zh?'旧凭证分别受 macOS 保护，迁移时可能逐条询问。已迁移的凭证将使用当前存储设置，钥匙串模式下共用一个主密钥。文件模式不加密。若启动需要这些凭证，跳过将退出应用。':
          'macOS may ask about each old item during migration. Migrated credentials use your current storage setting and share one master key in Keychain mode. File mode is unencrypted. Skipping will quit the app if startup requires these credentials.',
        buttons:zh?['暂不迁移','开始迁移']:['Not now','Migrate'],
      });
      return result.response===1;
    });
    const protocolRegistered = registerIntentBrokerProtocolClient(app, {
      platform: process.platform,
      execPath: process.execPath,
    });
    debugMain('intent-broker-protocol:registration', {
      platform: process.platform,
      registered: protocolRegistered,
    });
    const launchProtocolUrl = findIntentBrokerProtocolUrl(process.argv);
    if (launchProtocolUrl) {
      debugMain('intent-broker-protocol:launch', { url: launchProtocolUrl });
    }
    if (process.platform === 'darwin') {
      app.setName('xiaok');
      const iconPath = resolveDesktopDockIconPath(__dirname, process.resourcesPath, process.platform);
      if (iconPath && app.dock) {
        app.dock.setIcon(nativeImage.createFromPath(iconPath));
      }
    }
    await createWindow();
    await contextApplicationNavigation.ready();
  }).catch((error) => {
    console.error('[main] whenReady failed:', error);
  });
  app.on('second-instance', (_event, commandLine) => {
    const protocolUrl = findIntentBrokerProtocolUrl(commandLine);
    debugMain('app:second-instance', protocolUrl ? { protocolUrl } : undefined);
    if (!contextApplicationNavigation.secondInstance(commandLine)) restoreOrCreateWindow();
  });
  // Quitting state belongs to the coordinator's synchronous phase ①.
  registerLifetimeDisposerStep('window-scoped', async () => {
    contextApplicationNavigation.dispose();
    meetingRecorderController?.dispose();
    destroyMenuBar();
    debugMain('app:before-quit');
  });
  app.on('window-all-closed', () => {
    debugMain('app:window-all-closed', { platform: process.platform });
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
  app.on('activate', () => {
    debugMain('app:activate');
    restoreOrCreateWindow();
  });
}
