// store/actions/ui-actions.js (最终修复版)

export const uiActions = {
    handlePercentageUpdate(context, { armyId, type, value }) {
        context.state.armies[armyId][type].percentage = value;
        context.actions.updateCountsFromPercentages(context, armyId, type);
    },

    handleGameConfigUpdate(context, { path, value }) {
        const set = (obj, path, value) => {
            const keys = path.split('.');
            const lastKey = keys.pop();
            const target = keys.reduce((o, key) => o[key] = o[key] || {}, obj);
            // 确保数值类型正确
            const numericValue = Number(value);
            target[lastKey] = isNaN(numericValue) ? value : numericValue;
        };
        
        set(context.state.gameConfig, path, value);

        // --- CRITICAL FIX: Explicitly call the save function after mutation ---
        // The watcher is unreliable; an explicit call is robust.
        // We pass the entire updated gameConfig object to the dispatcher.
        context.actions.saveGameConfig(context.state.gameConfig);
        // --- END OF FIX ---
    },

    updateUI(context) {
        if (!context.state.core) return;

        context.state.battleLog = context.state.core.log;
        context.state.battleUnits = { 1: [], 2: [] };

        context.state.core.squads.forEach(s => {
            if (s.count > 0) {
                const squadData = { ...s };
                squadData.hpPercent = s.isBear ? 100 : (s.hp / (s.initialCount * s.maxHp)) * 100;
                context.state.battleUnits[s.aid].push(squadData);
            }
        });
    },

    openModal(context, type, title) {
        context.state.modal = { active: true, type, title };
    },

    closeModal(context) {
        context.state.modal.active = false;
    }
};