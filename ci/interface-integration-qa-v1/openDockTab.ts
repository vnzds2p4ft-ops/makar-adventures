    private async openDockTab(i: number, initial = false): Promise<boolean> {
        if (playtestActive() && (i === 1 || i === 3)) {
            window.alert('Рейтинг и команды: выйди из тестового режима для работы с реальными данными.');
            return false;
        }
        const dock = this.sharedDock();
        const epoch = this.dockEpoch;
        const live = () => this.dockEpoch === epoch && this.ready && !this.destroyed &&
            !this.launching && !this.mapLeaving && navigation.currentScreen === this &&
            (initial || !navigation.isScreenTransitioning);
        if (!dock || !live() || !Number.isInteger(i) || i < 0 || i > 4) return false;
        // Coalesce rapid taps, including a tap back to the outgoing tab.
        // The newest intent wins without opening intermediate categories.
        if (this.dockSwitching) {
            this.queuedDockTab = i;
            return false;
        }
        if (this.selected === i) return i === 2 || !!this.categoryDialog(i)?.open;
        const wanted = i;
        this.dockSwitching = true;
        try {
            const popup = navigation.currentPopup;
            if (popup) {
                if (!(popup instanceof ShopPopup)) return false;
                await navigation.dismissPopup();
                if (!live() || navigation.currentPopup) return false;
            }
            if (document.querySelector('dialog[open]:not(.makar-category), .ac-profile-root')) return false;
            const from = this.selected;
            let direction = i < from ? -1 : 1;
            const dialog = this.categoryDialog(from);
            if (dialog?.open) {
                if (this.referenceHome instanceof AdventureCraftedHome)
                    await leaveNavigationSurface(dialog, 'category', direction);
                if (dialog.open) dialog.close();
                dialog.remove();
                if (!this.ready || this.destroyed || this.launching || navigation.isScreenTransitioning) return false;
            }
            if (!live() || navigation.currentPopup || document.querySelector('dialog[open]:not(.makar-category), .ac-profile-root')) return false;
            if (this.queuedDockTab !== undefined) {
                i = this.queuedDockTab;
                this.queuedDockTab = undefined;
                direction = i < from ? -1 : 1;
            }
            if (i === 0 && !(this.referenceHome instanceof AdventureCraftedHome)) {
                if (playtestActive()) void showPlaytestPicker(this.level, campaignSize);
                else this.openStandaloneMap();
                return i === wanted;
            }
            this.selectTab(i);
            dock.setActive(i);
            if (i === 0) this.openCraftedMap();
            if (i === 1 || i === 3) this.openTabAction();
            if (i === 4) openPremiumShop();
            if (this.referenceHome instanceof AdventureCraftedHome)
                enterNavigationSurface(this.categoryDialog(i), 'category', direction);
            return i === wanted && (i === 2 || !!this.categoryDialog(i)?.open);
        } catch (e) {
            console.warn('[Dock] category failed', e);
            if (live()) {
                const failed = this.categoryDialog(this.selected);
                if (failed?.open) failed.close();
                failed?.remove();
                this.selectTab(2);
            }
            return false;
        } finally {
            this.dockSwitching = false;
            if (live()) {
                const queued = this.queuedDockTab;
                this.queuedDockTab = undefined;
                this.syncSharedDock();
                if (queued !== undefined) void this.openDockTab(queued);
            } else if (this.dockEpoch === epoch) {
                this.queuedDockTab = undefined;
            }
        }
    }
