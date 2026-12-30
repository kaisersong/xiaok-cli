/** Fixed original KSwarm producer contracts. Structural recognition grants no writer permission. */
export declare const KSWARM_STATE_WRITER_PROFILES: readonly [{
    readonly schemaVersion: 1;
    readonly profile: "sqlite_writer_gate_v1";
    readonly digest: "ec2c3acb698327066ad852ffd0e6f9d1b310aa32e2084bab530617df28d855fe";
    readonly functionName: "kswarm_writer_profile_v1";
}, {
    readonly schemaVersion: 8;
    readonly profile: "dsh_admission_owner_writer_v1";
    readonly digest: "cf8c08d682adfe828d24552cb323169b20d259436acd4e4420062a7e5e1325d8";
    readonly functionName: "kswarm_dsh_admission_owner_writer_v1";
}, {
    readonly schemaVersion: 7;
    readonly profile: "dsh_owner_writer_v1";
    readonly digest: "6f7260aa9ef19eb2c944a3a54e532edfca558d50d99e67fff99ff73b7f50894a";
    readonly functionName: "kswarm_dsh_owner_writer_v1";
}, {
    readonly schemaVersion: 6;
    readonly profile: "ordinary_durable_dispatch_runtime_writer_v1";
    readonly digest: "ec88df642c07e34c9d6112ec5c440c4e23d70500b631cfdf587d1492461a700e";
    readonly functionName: "kswarm_durable_dispatch_runtime_writer_v1";
}, {
    readonly schemaVersion: 5;
    readonly profile: "ordinary_durable_dispatch_writer_v1";
    readonly digest: "cd8dc5739171ce661b6e4480fa30ba9da241d22009ed67dad0503994d20016ee";
    readonly functionName: "kswarm_durable_dispatch_writer_v1";
}, {
    readonly schemaVersion: 4;
    readonly profile: "ordinary_default_dispatch_writer_v1";
    readonly digest: "0b52aece12b995dac1860ad52937745a0279e026e4407211a8e7143566c02660";
    readonly functionName: "kswarm_default_dispatch_writer_v1";
}, {
    readonly schemaVersion: 2;
    readonly profile: "ordinary_initial_plan_acceptance_writer_v1";
    readonly digest: "cbfb86372a4118d45eca444d050c545e7c2c900999d57482a9a5aae3bcae00fc";
    readonly functionName: "kswarm_initial_plan_acceptance_writer_v1";
}, {
    readonly schemaVersion: 3;
    readonly profile: "ordinary_task_addition_writer_v2";
    readonly digest: "61890851fdfcee934f86bfc631b0693285351633b9984a05a769d7d08f58c9d0";
    readonly functionName: "kswarm_task_addition_writer_v2";
}];
export declare const KSWARM_STATE_TRANSITION_WRITER: Readonly<{
    readonly profile: "default_dispatch_transition_writer_v1";
    readonly digest: "5f181cfeea8bc3fff4dd7381663a8a47cb090ca86866073ad01448e9b8e5ea44";
    readonly functionName: "kswarm_default_dispatch_transition_writer_v1";
}>;
