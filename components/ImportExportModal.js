// components/ImportExportModal.js (Final Fix)
export const ImportExportModal = {
    template: `
        <div class="modal-overlay" :style="{ display: active ? 'flex' : 'none' }" @click.self="close">
            <div class="modal-content">
                <div class="modal-header">
                    <h3>{{ title }}</h3>
                    <button @click="close" class="modal-close-btn">×</button>
                </div>
                
                <div class="import-export-content">
                    <!-- 导出选项 -->
                    <div class="export-section" v-if="mode === 'export'">
                        <div class="option-group">
                            <button @click="exportTemplates" class="btn" style="width: 100%; margin-bottom: 10px;">
                                📁 导出所有阵容模板
                            </button>
                            <button @click="exportUnitConfig" class="btn btn-secondary" style="width: 100%; margin-bottom: 10px;">
                                ⚙️ 导出兵种属性配置
                            </button>
                            <button @click="exportCurrentSetup" class="btn btn-success" style="width: 100%;">
                                💾 导出当前阵容设置
                            </button>
                        </div>
                        
                        <div class="single-template-export" v-if="armyTemplates.length > 0" style="margin-top: 20px;">
                            <h4>导出单个模板</h4>
                            <select v-model="selectedTemplate" style="width: 100%; margin-bottom: 10px;">
                                <option value="">选择模板...</option>
                                <option v-for="t in armyTemplates" :key="t.id" :value="t.id">
                                    {{ t.name }}
                                </option>
                            </select>
                            <button @click="exportSingleTemplate" class="btn btn-sm" 
                                    :disabled="!selectedTemplate" style="width: 100%;">
                                📤 导出选中模板
                            </button>
                        </div>
                    </div>
                    
                    <!-- 导入选项 -->
                    <div class="import-section" v-if="mode === 'import'">
                        <div class="option-group">
                            <div class="import-option">
                                <label>导入阵容模板 / 阵容设置</label>
                                <input type="file" accept=".json" @change="onFileSelect($event, 'templates')" 
                                       ref="templateFile" style="display: none;">
                                <button @click="$refs.templateFile.click()" class="btn" style="width: 100%;">
                                    📁 选择文件
                                </button>
                                <div v-if="selectedTemplateFile" class="file-info">
                                    已选择: {{ selectedTemplateFile.name }}
                                </div>
                            </div>
                            
                            <div class="import-option">
                                <label>导入兵种属性配置</label>
                                <input type="file" accept=".json" @change="onFileSelect($event, 'config')" 
                                       ref="configFile" style="display: none;">
                                <button @click="$refs.configFile.click()" class="btn btn-secondary" style="width: 100%;">
                                    ⚙️ 选择文件
                                </button>
                                <div v-if="selectedConfigFile" class="file-info">
                                    已选择: {{ selectedConfigFile.name }}
                                </div>
                            </div>
                        </div>
                        
                        <div class="import-actions" style="margin-top: 20px;">
                            <button @click="executeImports" class="btn" 
                                    :disabled="!hasSelectedFiles" style="width: 100%;">
                                🚀 执行导入
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `,
    props: ['active', 'mode', 'title', 'armyTemplates'],
    emits: ['close', 'export-templates', 'export-unit-config', 'export-current-setup', 'export-single-template', 'import-templates', 'import-unit-config', 'import-current-setup'],
    data() {
        return {
            selectedTemplate: '',
            selectedTemplateFile: null,
            selectedConfigFile: null,
        };
    },
    computed: {
        hasSelectedFiles() {
            return this.selectedTemplateFile || this.selectedConfigFile;
        }
    },
    methods: {
        close() {
            this.$emit('close');
        },
        resetSelection() {
            this.selectedTemplate = '';
            this.selectedTemplateFile = null;
            this.selectedConfigFile = null;
        },
        exportTemplates() { this.$emit('export-templates'); },
        exportUnitConfig() { this.$emit('export-unit-config'); },
        exportCurrentSetup() { this.$emit('export-current-setup'); },
        exportSingleTemplate() {
            if (this.selectedTemplate) {
                this.$emit('export-single-template', parseInt(this.selectedTemplate));
            }
        },
        onFileSelect(event, type) {
            const file = event.target.files[0];
            if (!file) return;

            if (type === 'templates') this.selectedTemplateFile = file;
            else if (type === 'config') this.selectedConfigFile = file;
        },
        async executeImports() {
            try {
                if (this.selectedTemplateFile) {
                    const fileContent = await this.selectedTemplateFile.text();
                    const data = JSON.parse(fileContent);
                    if (data.templates || data.template) {
                        this.$emit('import-templates', this.selectedTemplateFile);
                    } else if (data.armies) {
                        this.$emit('import-current-setup', this.selectedTemplateFile);
                    } else {
                        alert('文件格式无法识别为阵容模板或阵容设置。');
                    }
                }
                if (this.selectedConfigFile) {
                    this.$emit('import-unit-config', this.selectedConfigFile);
                }
                this.close();
            } catch (error) {
                console.error('导入出错:', error);
                alert('导入失败，请检查文件格式。');
            }
        }
    },
    watch: {
        active(newVal) {
            if (!newVal) {
                this.resetSelection();
            }
        }
    }
};