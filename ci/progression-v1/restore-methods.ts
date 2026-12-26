    /** One read-only projection of the existing records. No new save keys or grants. */
    static readRecords(storage: { getItem(key: string): string | null }, economyKey = 'makar.economy.v1') {
        return [
            storage.getItem('makar.chapter1.unlocked'),
            storage.getItem('makar.chapter1.completed'),
            storage.getItem('makar.campaign.completed.v2'),
            storage.getItem(economyKey),
        ] as const;
    }
    static restoreRecords(records: readonly (string | null)[]) {
        const decode = (raw: string | null | undefined): unknown => {
            try { return JSON.parse(raw || 'null'); } catch { return null; }
        };
        const old = Number(records[0]);
        const legacy = decode(records[1]), extended = decode(records[2]);
        const saved = [
            ...(Array.isArray(legacy) ? legacy.filter(n => Number.isInteger(n) && n >= 1 && n <= 30) : []),
            ...(Array.isArray(extended) ? extended : []),
        ];
        const sizes = [30, 30, 30, 30, 30, 50];
        const legacyUnlocked = Number.isInteger(old) && old >= 1 && old <= 30 ? old : 1;
        const withoutWallet = new CampaignProgress(sizes, legacyUnlocked, saved);
        const wallet = decode(records[3]);
        const stars = wallet && typeof wallet === 'object' && 'bestStars' in wallet ? wallet.bestStars : null;
        const paid: number[] = [];
        if (stars && typeof stars === 'object' && !Array.isArray(stars)) {
            for (let id = 1; id <= 200; id++) {
                const value = Object.hasOwn(stars, String(id)) ? (stars as Record<string, unknown>)[id] : undefined;
                if (typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 3) paid.push(id);
            }
        }
        // Combine evidence before taking the contiguous prefix. A wallet receipt
        // may bridge a gap in a partially written campaign, never skip a locked level.
        const state = new CampaignProgress(sizes, legacyUnlocked, [...saved, ...paid]);
        return { state, recovered: state.count > withoutWallet.count };
    }
