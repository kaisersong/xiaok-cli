export function assistantAnalysisContractAvailable(port) {
    const c = port?.contract;
    return !!c && [c.id, c.provider, c.model, c.tokenizer].every(value => typeof value === 'string' && !!value && value.length <= 256) && c.protocolOverheadMeasured === true && c.maxOutputTokensEnforced === true && c.usageIncludesReasoningAndProtocol === true && typeof port?.measureInput === 'function' && typeof port.complete === 'function';
}
