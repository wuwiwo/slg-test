// store/actions/index.js
import { uiActions } from './ui-actions.js';
import { armyActions } from './army-actions.js';
import { storageActions } from './storage-actions.js';
import { battleActions } from './battle-actions.js';
import { utilsActions } from './utils-actions.js';
import { batchTestActions } from './batch-test-actions.js';

export const actions = {
    // UI 交互方法
    ...uiActions,
    
    // 阵容管理方法
    ...armyActions,
    
    // 本地存储方法
    ...storageActions,
    
    // 战斗相关方法
    ...battleActions,
    
    // 工具方法
    ...utilsActions,
    
    // 批量测试方法
    ...batchTestActions
};