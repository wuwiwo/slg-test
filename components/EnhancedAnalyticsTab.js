// components/EnhancedAnalyticsTab.js
export const EnhancedAnalyticsTab = {
    template: `
        <div class="page" :class="{ active: active }">
            <!-- 当前战斗结果 -->
            <div class="card" v-if="result.winner > 0">
                <div class="card-title">
                    <i>📊</i> 当前战斗分析
                </div>
                
                <div class="battle-result" :class="getResultClass(result.winner)">
                    <div class="result-badge">
                        <span class="result-icon">{{ getResultIcon(result.winner) }}</span>
                        <span class="result-text">{{ getResultText(result.winner) }}</span>
                    </div>
                    <div class="round-info">战斗回合: {{ result.totalRounds }}</div>
                </div>

                <div class="stats-overview">
                    <div class="stat-row">
                        <div class="stat-item">
                            <div class="stat-value">{{ result.killRate[1] }}%</div>
                            <div class="stat-label">{{ armyNames[1] }}击杀率</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value">{{ result.survivabilityRate[1] }}%</div>
                            <div class="stat-label">{{ armyNames[1] }}存活率</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value">{{ result.killRate[2] }}%</div>
                            <div class="stat-label">{{ armyNames[2] }}击杀率</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value">{{ result.survivabilityRate[2] }}%</div>
                            <div class="stat-label">{{ armyNames[2] }}存活率</div>
                        </div>
                    </div>
                </div>

                <div class="unit-performance">
                    <h4 class="section-title">兵种表现分析</h4>
                    
                    <div class="performance-tabs">
                        <div class="tab" :class="{ active: performanceTab === 'damage' }" @click="performanceTab = 'damage'">伤害输出</div>
                        <div class="tab" :class="{ active: performanceTab === 'survival' }" @click="performanceTab = 'survival'">生存能力</div>
                    </div>

                    <div v-if="performanceTab === 'damage'" class="performance-content">
                        <div class="army-performance" v-for="aid in [1,2]" :key="'dmg-'+aid">
                            <h5>{{ armyNames[aid] }} 伤害分布</h5>
                            <div class="damage-breakdown">
                                <div v-for="typeStat in result.statsByType[aid]" :key="typeStat.type" class="damage-item" :class="typeStat.type">
                                    <div class="damage-header">
                                        <span class="unit-type">{{ getUnitName(typeStat.type) }}</span>
                                        <span class="damage-percent">{{ typeStat.dmgDealtPercent }}%</span>
                                    </div>
                                    <div class="damage-bar">
                                        <div class="damage-fill" :style="{ width: typeStat.dmgDealtPercent + '%' }"></div>
                                    </div>
                                    <div class="damage-details">
                                        <span class="damage-total">{{ formatNum(typeStat.dmgDealt) }}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div v-if="performanceTab === 'survival'" class="performance-content">
                         <div class="army-performance" v-for="aid in [1,2]" :key="'tkn-'+aid">
                            <h5>{{ armyNames[aid] }} 承伤分布</h5>
                            <div class="damage-breakdown">
                                <div v-for="typeStat in result.statsByType[aid]" :key="typeStat.type" class="damage-item" :class="typeStat.type">
                                    <div class="damage-header">
                                        <span class="unit-type">{{ getUnitName(typeStat.type) }}</span>
                                        <span class="damage-percent">{{ typeStat.dmgTakenPercent }}%</span>
                                    </div>
                                    <div class="damage-bar">
                                        <div class="damage-fill" :style="{ width: typeStat.dmgTakenPercent + '%', background: 'var(--danger)' }"></div>
                                    </div>
                                    <div class="damage-details">
                                        <span class="damage-total">{{ formatNum(typeStat.dmgTaken) }}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="card">
                <div class="card-title">
                    <i>📈</i> 历史战斗分析
                    <button @click="refreshAnalytics" class="btn btn-sm" style="margin-left: auto;">🔄 刷新</button>
                </div>

                <div class="log-history-enhanced">
                    <div v-for="log in logHistory.slice().reverse()" :key="log.id" class="log-history-item-enhanced">
                        <div class="log-main-info">
                            <div class="log-title">{{ log.title }}</div>
                            <div class="log-meta">
                                <span class="log-result" :class="getResultClassFromText(log.result)">{{ log.result }}</span>
                                <span class="log-date">{{ formatDate(log.id) }}</span>
                            </div>
                        </div>
                        <div class="log-actions">
                            <button @click="viewLog(log.id)" class="btn btn-sm">👁️ 查看</button>
                            <button @click="deleteLog(log.id)" class="btn btn-sm btn-danger">🗑️ 删除</button>
                        </div>
                    </div>
                </div>

                <div v-if="logHistory.length === 0" class="empty-state">
                    <div class="empty-icon">📊</div>
                    <div class="empty-text">暂无历史战斗记录</div>
                </div>
            </div>

            <div class="card" v-if="batchState.finished">
                <div class="card-title">
                    <i>🔬</i> 批量测试分析
                </div>
                
                <div class="batch-results">
                    <div class="batch-summary">
                        <div class="batch-stat">
                            <div class="batch-value">{{ batchState.wins1 }}%</div>
                            <div class="batch-label">{{ armyNames[1] }}胜率</div>
                        </div>
                        <div class="batch-stat">
                            <div class="batch-value">{{ batchState.draws }}%</div>
                            <div class="batch-label">平局率</div>
                        </div>
                        <div class="batch-stat">
                            <div class="batch-value">{{ batchState.wins2 }}%</div>
                            <div class="batch-label">{{ armyNames[2] }}胜率</div>
                        </div>
                        <div class="batch-stat">
                            <div class="batch-value">{{ batchState.avgRounds }}</div>
                            <div class="batch-label">平均回合</div>
                        </div>
                    </div>

                    <div class="win-rate-analysis">
                        <h5>胜率分布</h5>
                        <div class="win-rate-bars">
                            <div class="win-rate-bar army-1" :style="{ width: batchState.wins1 + '%' }">
                                <span class="win-rate-text">{{ batchState.wins1 }}%</span>
                            </div>
                            <div class="win-rate-bar draw" :style="{ width: batchState.draws + '%' }">
                                <span class="win-rate-text">{{ batchState.draws }}%</span>
                            </div>
                            <div class="win-rate-bar army-2" :style="{ width: batchState.wins2 + '%' }">
                                <span class="win-rate-text">{{ batchState.wins2 }}%</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,
    props: [
        'active', 'result', 'armyNames', 'logHistory', 'batchState', 
        'unitTypes'
    ],
    emits: ['refresh-analytics', 'view-log', 'delete-log'],
    data() {
        return {
            performanceTab: 'damage'
        };
    },
    methods: {
        getUnitName(type) { return { shield: '盾兵', spear: '矛兵', archer: '弓兵', mage: '魔兵' }[type]; },
        formatNum(n) { return Math.round(n || 0).toLocaleString(); },
        getResultClass(winner) { return { 1: 'victory-1', 2: 'victory-2',  3: 'draw' }[winner] || 'ongoing'; },
        getResultIcon(winner) { return { 1: '🎉', 2: '🎊', 3: '🤝' }[winner] || '⚔️'; },
        getResultText(winner) {
            return { 1: `${this.armyNames[1]} 获胜`, 2: `${this.armyNames[2]} 获胜`, 3: '平局' }[winner] || '战斗进行中';
        },
        getResultClassFromText(resultText) {
            if (resultText.includes('获胜')) {
                return resultText.includes(this.armyNames[1]) ? 'victory-1' : 'victory-2';
            }
            return 'draw';
        },
        formatDate(timestamp) {
            return new Date(timestamp).toLocaleString('zh-CN');
        },
        refreshAnalytics() { this.$emit('refresh-analytics'); },
        viewLog(logId) { this.$emit('view-log', logId); },
        deleteLog(logId) { this.$emit('delete-log', logId); }
    }
};