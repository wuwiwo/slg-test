// components/EnhancedBattleTab.js
export const EnhancedBattleTab = {
    template: `
        <div class="page" :class="{ active: active }">
            <!-- 战斗控制栏 -->
            <div class="card">
                <div class="card-title">
                    <i>🎮</i> 战斗控制
                </div>
                <div class="battle-controls">
                    <button @click="startBattle" class="btn" :disabled="battleState.inProgress && !battleState.paused">
                        <i>⚔️</i> {{ battleState.inProgress ? '战斗中...' : '开始新战斗' }}
                    </button>
                    <button @click="togglePause" class="btn btn-secondary" :disabled="!battleState.inProgress">
                        <i>{{ battleState.paused ? '▶️' : '⏸️' }}</i> {{ battleState.paused ? '继续' : '暂停' }}
                    </button>
                    <button @click="resetBattle" class="btn btn-danger">
                        <i>🔄</i> 重置
                    </button>
                    <select :value="battleSpeed" @change="updateBattleSpeed" style="padding: 8px; border-radius: 6px;">
                        <option value="2000">0.5x 速度</option>
                        <option value="1000">1x 速度</option>
                        <option value="500">2x 速度</option>
                        <option value="250">4x 速度</option>
                        <option value="0">瞬间完成</option>
                    </select>
                </div>

                <!-- 战斗进度 -->
                <div v-if="core" class="battle-progress" style="margin-top: 15px;">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
                        <span>第 {{ core?.round || 0 }} 回合</span>
                        <span v-if="battleState.paused" style="color: var(--warning);">⏸️ 已暂停</span>
                    </div>
                    <div class="progress-track">
                        <div class="progress-fill" :style="{ 
                            width: battleProgress + '%', 
                            background: battleProgress >= 100 ? 'var(--danger)' : 'var(--accent)' 
                        }"></div>
                    </div>
                </div>
            </div>

            <!-- 阵容信息展示 -->
            <div class="card" v-if="core">
                <div class="card-title">
                    <i>⚔️</i> 对战阵容
                </div>
                <div class="army-comparison">
                    <!-- 进攻方 -->
                    <div class="army-side army-side-1">
                        <div class="army-header">
                            <h4>{{ armyNames[1] }}</h4>
                            <div class="army-stats">
                                <span>集中度: {{ getArmyHHI(1).toFixed(0) }}</span>
                                <span v-if="core.armyFlags[1].balanceDebuff" class="balance-warning" style="padding: 2px 5px; font-size: 0.7rem; margin-top: 4px;">集中惩罚!</span>
                            </div>
                        </div>
                    </div>

                    <!-- VS 标识 -->
                    <div class="vs-section">
                        <div class="vs-badge">VS</div>
                    </div>

                    <!-- 防守方 -->
                    <div class="army-side army-side-2">
                        <div class="army-header">
                            <h4>{{ armyNames[2] }}</h4>
                            <div class="army-stats">
                                <span>集中度: {{ getArmyHHI(2).toFixed(0) }}</span>
                                 <span v-if="core.armyFlags[2].balanceDebuff" class="balance-warning" style="padding: 2px 5px; font-size: 0.7rem; margin-top: 4px;">集中惩罚!</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 实时战斗单位状态 -->
            <div class="card" v-if="core">
                <div class="card-title">
                    <i>🔍</i> 实时战况
                </div>
                <div class="battle-units-display">
                    <!-- 进攻方单位 -->
                    <div class="battle-side">
                        <h5>{{ armyNames[1] }} ({{ formatNum(getTotalCount(1)) }})</h5>
                        <div class="squads-list">
                            <div v-for="squad in battleUnits[1]" :key="squad.id" class="squad-item" :class="squad.type">
                                <div class="squad-header">
                                    <span class="squad-name">{{ squad.id }}</span>
                                    <span class="squad-count">{{ formatNum(squad.count) }}</span>
                                </div>
                                <div class="squad-hp">
                                    <div class="progress-track">
                                        <div class="progress-fill" :style="{ 
                                            width: squad.hpPercent + '%',
                                            background: getHpColor(squad.hpPercent)
                                        }"></div>
                                    </div>
                                    <span class="hp-text">{{ squad.hpPercent.toFixed(0) }}%</span>
                                </div>
                                <div class="squad-status">
                                    <span v-for="buff in squad.buffs" :title="buff.type" class="buff-indicator">🔼</span>
                                    <span v-for="debuff in squad.debuffs" :title="debuff.type" class="debuff-indicator">🔽</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- 防守方单位 -->
                    <div class="battle-side">
                        <h5>{{ armyNames[2] }} ({{ formatNum(getTotalCount(2)) }})</h5>
                        <div class="squads-list">
                            <div v-for="squad in battleUnits[2]" :key="squad.id" class="squad-item" :class="squad.type">
                                <div class="squad-header">
                                    <span class="squad-name">{{ squad.id }}</span>
                                    <span class="squad-count">{{ formatNum(squad.count) }}</span>
                                </div>
                                <div class="squad-hp">
                                    <div class="progress-track">
                                        <div class="progress-fill" :style="{ 
                                            width: squad.hpPercent + '%',
                                            background: getHpColor(squad.hpPercent)
                                        }"></div>
                                    </div>
                                    <span class="hp-text">{{ squad.hpPercent.toFixed(0) }}%</span>
                                </div>
                                <div class="squad-status">
                                     <span v-for="buff in squad.buffs" :title="buff.type" class="buff-indicator">🔼</span>
                                    <span v-for="debuff in squad.debuffs" :title="debuff.type" class="debuff-indicator">🔽</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 战斗日志 -->
            <div class="card">
                <div class="card-title">
                    <i>📝</i> 战斗日志
                    <button @click="copyBattleLog" class="btn btn-sm" style="margin-left: auto;">📋 复制日志</button>
                </div>
                <div class="battle-log" ref="battleLog" v-html="formattedBattleLog"></div>
            </div>
        </div>
    `,
    props: [
        'active', 'battleState', 'battleUnits', 'battleLog', 'core', 'armyNames',
        'unitTypes', 'gameMode', 'battleSpeed', 'formattedBattleLog'
    ],
    emits: ['start-battle', 'toggle-pause', 'reset-battle', 'toggle-animation', 'update-speed', 'copy-log'],
    computed: {
        battleProgress() {
            if (!this.core || !this.core.round) return 0;
            const maxRounds = this.gameMode === 'bearHunt' ? this.core.cfg.bearHunt.rounds : 100;
            return Math.min((this.core.round / maxRounds) * 100, 100);
        }
    },
    methods: {
        formatNum(n) {
            return Math.round(n || 0).toLocaleString();
        },
        getArmyHHI(aid) {
            const army = this.core.squads.filter(s => s.aid === aid);
            const total = army.reduce((sum, s) => sum + s.initialCount, 0);
            if (total === 0) return 0;

            const hhi = this.unitTypes.reduce((sum, type) => {
                const typeCount = army.filter(s => s.type === type).reduce((s, u) => s + u.initialCount, 0);
                const percentage = (typeCount / total) * 100;
                return sum + Math.pow(percentage, 2);
            }, 0);
            return hhi;
        },
        getTotalCount(aid) {
            return this.battleUnits[aid].reduce((sum, squad) => sum + squad.count, 0);
        },
        getHpColor(percent) {
            if (percent > 70) return 'var(--success)';
            if (percent > 30) return 'var(--warning)';
            return 'var(--danger)';
        },
        startBattle() {
            this.$emit('start-battle');
        },
        togglePause() {
            this.$emit('toggle-pause');
        },
        resetBattle() {
            this.$emit('reset-battle');
        },
        updateBattleSpeed(event) {
            this.$emit('update-speed', parseInt(event.target.value));
        },
        copyBattleLog() {
            this.$emit('copy-log');
        },
        // 在 methods 中添加
        validateBattleData() {
            if (!this.core || !this.core.squads) {
                console.warn('战斗核心未正确初始化');
                return false;
            }

            const validSquads = this.core.squads.filter(s => s.count > 0);
            console.log(`有效士兵小队: ${validSquads.length}/${this.core.squads.length}`);

            validSquads.forEach(squad => {
                console.log(`[${squad.id}] 数量: ${squad.count}, 类型: ${squad.type}`);
            });

            return validSquads.length > 0;
        }
    },
    watch: {
        formattedBattleLog(newValue, oldValue) {
            if (newValue.length > oldValue.length) {
                this.$nextTick(() => {
                    const container = this.$refs.battleLog;
                    if (container) {
                        container.scrollTop = container.scrollHeight;
                    }
                });
            }
        }
    }
};