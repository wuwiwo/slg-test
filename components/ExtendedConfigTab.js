// components/ExtendedConfigTab.js
export const ExtendedConfigTab = {
    template: `
        <div class="page" :class="{ active: active }">
            <div class="card">
                <div class="card-title">
                    <i>⚙️</i> 高级战斗配置
                </div>
                
                <div class="tabs" style="margin-bottom: 15px;">
                    <div class="tab" :class="{ active: configSubTab === 'global' }" 
                         @click="configSubTab = 'global'">全局参数</div>
                    <div class="tab" :class="{ active: configSubTab === 'talents' }" 
                         @click="configSubTab = 'talents'">天赋配置</div>
                    <div class="tab" :class="{ active: configSubTab === 'skills' }" 
                         @click="configSubTab = 'skills'">技能配置</div>
                    <div class="tab" :class="{ active: configSubTab === 'synergies' }" 
                         @click="configSubTab = 'synergies'">兵种协同</div>
                </div>

                <!-- 全局参数 -->
                <div v-if="configSubTab === 'global'" class="config-panel">
                    <h4 class="section-title">全局战斗参数</h4>
                    <div class="config-grid">
                        <div class="control-group" v-for="(value, key) in gameConfig.global" :key="key">
                            <label>{{ labels.global[key] || key }}</label>
                            <input type="number" :value="value" 
                                   @input="updateConfig('global', key, $event.target.value)"
                                   step="any" />
                        </div>
                    </div>
                </div>

                <!-- 天赋配置 -->
                <div v-if="configSubTab === 'talents'" class="config-panel">
                    <h4 class="section-title">兵种天赋配置</h4>
                    <div class="unit-tabs">
                        <div class="tab" v-for="unitType in unitTypes" :key="unitType"
                             :class="{ active: selectedUnitType === unitType }"
                             @click="selectedUnitType = unitType">
                            {{ getUnitName(unitType) }}
                        </div>
                    </div>
                    
                    <div class="config-grid" v-if="selectedUnitType && gameConfig.talents[selectedUnitType]">
                        <div class="control-group" v-for="(value, key) in gameConfig.talents[selectedUnitType]" :key="key">
                            <label>{{ getTalentLabel(selectedUnitType, key) }}</label>
                            <input type="number" :value="value" 
                                   @input="updateUnitTalent(selectedUnitType, key, $event.target.value)"
                                   step="any" />
                        </div>
                    </div>
                </div>

                <!-- 技能配置 -->
                <div v-if="configSubTab === 'skills'" class="config-panel">
                    <h4 class="section-title">兵种技能配置</h4>
                    <div class="unit-tabs">
                        <div class="tab" v-for="unitType in unitTypes" :key="unitType"
                             :class="{ active: selectedUnitType === unitType }"
                             @click="selectedUnitType = unitType">
                            {{ getUnitName(unitType) }}
                        </div>
                    </div>
                    
                    <div class="config-grid" v-if="selectedUnitType && gameConfig.skills[selectedUnitType]">
                        <div class="control-group" v-for="(value, key) in gameConfig.skills[selectedUnitType]" :key="key">
                            <label>{{ getSkillLabel(selectedUnitType, key) }}</label>
                            <input type="number" :value="value" 
                                   @input="updateUnitSkill(selectedUnitType, key, $event.target.value)"
                                   step="any" />
                        </div>
                    </div>
                </div>

                <!-- 兵种协同 -->
                <div v-if="configSubTab === 'synergies'" class="config-panel">
                    <h4 class="section-title">兵种协同效果</h4>
                    
                    <!-- 弓兵魔兵协同削弱 -->
                    <div class="synergy-section">
                        <div class="synergy-header">
                            <h5>🏹🔮 弓兵与魔兵协同</h5>
                            <label class="toggle-switch">
                                <input type="checkbox" 
                                       :checked="gameConfig.synergies.archerMagePenalty.active"
                                       @change="updateSynergy('archerMagePenalty', 'active', $event.target.checked)" />
                                <span class="slider"></span>
                            </label>
                        </div>
                        
                        <div class="config-grid" v-if="gameConfig.synergies.archerMagePenalty.active">
                            <div class="control-group">
                                <label>{{ labels.synergies.archerMagePenalty.damageReduction }}</label>
                                <input type="number" 
                                       :value="gameConfig.synergies.archerMagePenalty.damageReduction"
                                       @input="updateSynergy('archerMagePenalty', 'damageReduction', $event.target.value)"
                                       min="0" max="100" step="1" />
                            </div>
                            <div class="control-group">
                                <label>{{ labels.synergies.archerMagePenalty.doubleShotReduction }}</label>
                                <input type="number" 
                                       :value="gameConfig.synergies.archerMagePenalty.doubleShotReduction"
                                       @input="updateSynergy('archerMagePenalty', 'doubleShotReduction', $event.target.value)"
                                       min="0" max="100" step="1" />
                            </div>
                        </div>
                        <div v-else class="synergy-disabled">
                            弓兵与魔兵协同效果已禁用
                        </div>
                    </div>

                    <div class="synergy-info">
                        <p>💡 <strong>协同效果说明：</strong>当弓兵和魔兵出现在同一阵容时，会触发协同削弱效果，以平衡远程和魔法单位的组合强度。</p>
                    </div>
                </div>

                <div style="margin-top: 20px; text-align: center;">
                    <button @click="resetConfig" class="btn btn-danger">
                        <i>🔄</i> 重置为默认配置
                    </button>
                </div>
            </div>
        </div>
    `,
    props: ['active', 'gameConfig', 'labels', 'unitTypes'],
    emits: ['config-update', 'reset-config'],
    data() {
        return {
            configSubTab: 'global',
            selectedUnitType: 'shield'
        };
    },
    methods: {
        getUnitName(type) {
            return { shield: '盾兵', spear: '矛兵', archer: '弓兵', mage: '魔兵' }[type];
        },
        getTalentLabel(unitType, key) {
            return this.labels.talents[unitType]?.[key] || key;
        },
        getSkillLabel(unitType, key) {
            return this.labels.skills[unitType]?.[key] || key;
        },
        updateConfig(category, key, value) {
            this.$emit('config-update', {
                path: `${category}.${key}`,
                value: value
            });
        },
        updateUnitTalent(unitType, key, value) {
            this.$emit('config-update', {
                path: `talents.${unitType}.${key}`,
                value: value
            });
        },
        updateUnitSkill(unitType, key, value) {
            this.$emit('config-update', {
                path: `skills.${unitType}.${key}`,
                value: value
            });
        },
        updateSynergy(synergy, key, value) {
            this.$emit('config-update', {
                path: `synergies.${synergy}.${key}`,
                value: value
            });
        },
        resetConfig() {
            if (confirm('确定要重置所有战斗配置为默认值吗？')) {
                this.$emit('reset-config');
            }
        }
    }
};