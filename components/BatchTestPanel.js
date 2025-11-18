// components/BatchTestPanel.js
export const BatchTestPanel = {
    template: `
        <div class="batch-test-panel">
            <div class="card">
                <div class="card-title">
                    <i>🔬</i> 智能批量测试
                </div>

                <!-- 测试配置 -->
                <div class="test-config" v-if="!batchState.running && !batchState.finished">
                    <div class="config-section">
                        <h4>测试参数</h4>
                        <div class="config-grid">
                            <div class="control-group">
                                <label>最大测试时间 (分钟)</label>
                                <input type="number" v-model.number="testConfig.maxTime" min="5" max="60">
                            </div>
                            <div class="control-group">
                                <label>模板数量限制</label>
                                <input type="number" v-model.number="testConfig.templateLimit" min="10" max="200">
                            </div>
                            <div class="control-group">
                                <label>快速测试轮数</label>
                                <input type="number" v-model.number="testConfig.quickTestRounds" min="10" max="100">
                            </div>
                            <div class="control-group">
                                <label>详细测试轮数</label>
                                <input type="number" v-model.number="testConfig.detailedTestRounds" min="50" max="500">
                            </div>
                        </div>
                    </div>

                    <!-- 开始测试按钮 -->
                    <div class="test-actions" style="text-align: center; margin-top: 20px;">
                        <button @click="startHierarchicalTest" class="btn btn-success" 
                                :disabled="armyTemplates.length < 2">
                            <i>🚀</i> 开始智能测试 ({{ armyTemplates.length }}个模板)
                        </button>
                    </div>
                </div>

                <!-- 测试进度 -->
                <div v-if="batchState.running" class="test-progress">
                    <div class="progress-header">
                        <h4>批量测试进行中...</h4>
                        <button @click="cancelTest" class="btn btn-danger btn-sm">取消</button>
                    </div>

                    <div class="phase-info">
                        <div class="phase-badge" :class="batchState.phase">
                            {{ getPhaseName(batchState.phase) }}
                        </div>
                        <div class="current-action">{{ batchState.currentAction }}</div>
                    </div>

                    <div class="overall-progress">
                        <div class="progress-labels">
                            <span>总体进度</span>
                            <span>{{ batchState.progress.toFixed(1) }}%</span>
                        </div>
                        <div class="progress-track">
                            <div class="progress-fill" :style="{ width: batchState.progress + '%' }"></div>
                        </div>
                    </div>
                    
                    <div class="live-stats">
                        <div class="stat-item">
                            <div class="stat-value">{{ batchState.testedTemplates || 0 }} / {{ batchState.totalTemplates || 0 }}</div>
                            <div class="stat-label">模板</div>
                        </div>
                        <div class="stat-item">
                            <div class="stat-value">{{ getElapsedTime() }}</div>
                            <div class="stat-label">已用时间</div>
                        </div>
                    </div>
                </div>

                <!-- 测试结果 -->
                <div v-if="batchState.finished && batchState.finalRankings" class="test-results">
                    <div class="results-header">
                        <h4>测试完成</h4>
                        <div>
                            <button @click="exportResults" class="btn btn-sm">📊 导出结果</button>
                            <button @click="resetBatchState" class="btn btn-sm btn-secondary">返回</button>
                        </div>
                    </div>

                    <div class="rankings-list">
                        <div v-for="ranking in batchState.finalRankings" :key="ranking.template.id" 
                             class="ranking-item" :class="getTierClass(ranking.finalScore)">
                            <div class="rank-badge">#{{ ranking.rank }}</div>
                            <div class="ranking-info">
                                <div class="template-name">{{ ranking.template.name }}</div>
                                <div class="ranking-stats">
                                    <span class="score">评分: {{ ranking.finalScore.toFixed(1) }}</span>
                                    <span class="confidence">置信度: {{ ranking.confidence.toFixed(1) }}%</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                 <div v-if="batchState.error" class="error-state">
                    <h4>测试出错</h4>
                    <p>{{ batchState.error }}</p>
                    <button @click="resetBatchState" class="btn btn-sm">返回</button>
                </div>
            </div>
        </div>
    `,
    props: ['batchState', 'armyTemplates'],
    emits: ['start-hierarchical-test', 'cancel-test', 'export-results', 'reset-batch'],
    data() {
        return {
            testConfig: {
                maxTime: 30,
                templateLimit: 50,
                quickTestRounds: 50,
                detailedTestRounds: 100
            }
        };
    },
    methods: {
        startHierarchicalTest() {
            this.$emit('start-hierarchical-test', this.testConfig);
        },
        cancelTest() { this.$emit('cancel-test'); },
        exportResults() { this.$emit('export-results'); },
        resetBatchState() { this.$emit('reset-batch'); },
        getPhaseName(phase) {
            return {
                'initializing': '初始化',
                'stratification': '快速分层',
                'precision': '精准测试', 
                'scoring': '智能评分'
            }[phase] || phase;
        },
        getElapsedTime() {
            if(!this.batchState.startTime) return '0分0秒';
            const elapsed = Date.now() - this.batchState.startTime;
            const minutes = Math.floor(elapsed / 60000);
            const seconds = Math.floor((elapsed % 60000) / 1000);
            return `${minutes}分${seconds}秒`;
        },
        getTierClass(score) {
            if (score >= 80) return 'tier-s';
            if (score >= 70) return 'tier-a';
            if (score >= 60) return 'tier-b';
            if (score >= 50) return 'tier-c';
            return 'tier-d';
        }
    }
};