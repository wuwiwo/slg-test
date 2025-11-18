// store/watchers.js
export const watchers = {
    gameConfig: {
        handler(newValue) {
            this.saveGameConfig(newValue);
        },
        deep: true
    },
    
    gameMode(newMode) {
        if (newMode === 'bearHunt') {
            this.armies[1].mode = 'total';
            this.armyNames[2] = '巨熊';
        } else {
            this.armyNames[2] = '防守方';
        }
    },
    
    armies: {
        handler(newArmies) {
            [1, 2].forEach(aid => {
                const selectedId = this.selectedTemplates[aid];
                if (selectedId !== 'custom') {
                    const template = this.armyTemplates.find(t => t.id === selectedId);
                    if (template && JSON.stringify(template.data) !== JSON.stringify(newArmies[aid])) {
                        this.selectedTemplates[aid] = 'custom';
                    }
                }
            });
        },
        deep: true
    }
};
// === WATCHERS_END ===