let progress: CampaignProgress | undefined;
let observedProgressRecords: readonly (string | null)[] | undefined;
function loadProgress() {
    let records: readonly (string | null)[];
    try {
        records = CampaignProgress.readRecords(localStorage, ECONOMY_KEY);
    } catch {
        // An inaccessible store is not a reset. Keep the active session intact.
        return progress ??= new CampaignProgress([30, 30, 30, 30, 30, 50]);
    }
    if (progress && observedProgressRecords?.every((raw, index) => raw === records[index])) return progress;
    const restored = CampaignProgress.restoreRecords(records);
    progress = restored.state;
    observedProgressRecords = records;
    if (restored.recovered) persistProgress(progress);
    return progress;
}
