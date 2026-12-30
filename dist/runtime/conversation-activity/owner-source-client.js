/** Hints only. The daemon independently reads the native facts. */
export class ConversationActivityAttachedSources {
    client;
    constructor(client) {
        this.client = client;
    }
    startWatch(_watchId) { return Promise.resolve(); }
    stopWatch(_watchId) { }
    refreshGroup(workId, _changed = false) { return this.client.request('hint', { source: 'agent_group', workId }); }
    refreshProject(workId, _changed = false) {
        return this.client.hintProject(workId).catch(error => {
            if (!this.client.isProjectForwardUnsupported(error))
                throw error;
            // A legacy hint is negative routing only. It cannot clear the new
            // client's dirty state or mint a project receive receipt.
            return this.client.request('hint', { source: 'kswarm', workId });
        });
    }
    projectConnectionChanged(status) { return this.client.projectConnectionChanged(status); }
    dispose() { }
}
