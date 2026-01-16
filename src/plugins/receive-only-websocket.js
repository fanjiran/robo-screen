// src/plugins/websocket-plugin.js
import { receiveOnlyWebSocketManager } from '@/utils/receive-only-websocket'

/**
 * Vue WebSocket 插件
 * 提供全局的 WebSocket 管理功能
 */
const WebSocketPlugin = {
  /**
   * 安装插件
   * @param {Vue} Vue - Vue 构造函数
   * @param {Object} options - 插件配置
   */
  install(Vue, options = {}) {
    // 应用配置
    if (options.baseUrl) {
      receiveOnlyWebSocketManager.setBaseUrl(options.baseUrl);
    }
    
    if (options.debug !== undefined) {
      receiveOnlyWebSocketManager.setDebug(options.debug);
    }
    
    if (options.reconnectConfig) {
      Object.assign(receiveOnlyWebSocketManager.reconnectConfig, options.reconnectConfig);
    }
    
    // 新增：应用心跳配置
    if (options.heartbeatConfig) {
      receiveOnlyWebSocketManager.setHeartbeatConfig(options.heartbeatConfig);
    }
    
    console.log('🔧 Vue WebSocket 插件配置完成:', options);
    
    // 添加到 Vue 原型
    Vue.prototype.$websocket = receiveOnlyWebSocketManager;
    Vue.$websocket = receiveOnlyWebSocketManager;
    
    // 自动清理资源混入
    Vue.mixin({
      beforeDestroy() {
        // 清理组件级别的 WebSocket 处理器
        if (this._websocketHandlers) {
          this._websocketHandlers.forEach(unsubscribe => {
            if (typeof unsubscribe === 'function') {
              unsubscribe();
            }
          });
          this._websocketHandlers.clear();
        }
      }
    });
    
    // ========== 连接管理方法 ==========
    
    /**
     * 连接到指定车辆
     * @param {number} vehicleId - 车辆ID
     * @returns {Promise} 连接Promise
     */
    Vue.prototype.$connectToVehicle = function(vehicleId) {
      return receiveOnlyWebSocketManager.connectToVehicle(vehicleId);
    };
    
    /**
     * 断开车辆连接
     * @param {number} vehicleId - 车辆ID
     */
    Vue.prototype.$disconnectVehicle = function(vehicleId) {
      receiveOnlyWebSocketManager.disconnectVehicle(vehicleId);
    };
    
    /**
     * 断开所有车辆连接
     */
    Vue.prototype.$disconnectAllVehicles = function() {
      receiveOnlyWebSocketManager.disconnectAll();
    };
    
    /**
     * 获取车辆状态
     * @param {number} vehicleId - 车辆ID
     * @returns {Object} 连接状态（包含心跳信息）
     */
    Vue.prototype.$getVehicleStatus = function(vehicleId) {
      return receiveOnlyWebSocketManager.getVehicleStatus(vehicleId);
    };
    
    /**
     * 检查车辆是否连接
     * @param {number} vehicleId - 车辆ID
     * @returns {boolean} 连接状态
     */
    Vue.prototype.$isVehicleConnected = function(vehicleId) {
      return receiveOnlyWebSocketManager.isVehicleConnected(vehicleId);
    };
    
    /**
     * 获取车辆数据
     * @param {number} vehicleId - 车辆ID
     * @param {string} messageType - 消息类型（可选）
     * @returns {Object} 车辆数据
     */
    Vue.prototype.$getVehicleData = function(vehicleId, messageType = null) {
      return receiveOnlyWebSocketManager.getVehicleData(vehicleId, messageType);
    };
    
    // ========== 新增：心跳管理方法 ==========
    
    /**
     * 配置心跳参数
     * @param {Object} config - 心跳配置
     */
    Vue.prototype.$setHeartbeatConfig = function(config) {
      receiveOnlyWebSocketManager.setHeartbeatConfig(config);
    };
    
    /**
     * 获取车辆心跳状态
     * @param {number} vehicleId - 车辆ID
     * @returns {Object} 心跳状态信息
     */
    Vue.prototype.$getVehicleHeartbeatStatus = function(vehicleId) {
      const status = receiveOnlyWebSocketManager.getVehicleStatus(vehicleId);
      return status.heartbeat || {
        isActive: false,
        lastPing: 0,
        lastPong: 0,
        timeoutCount: 0
      };
    };

    // 停止心跳disconnectVehicleWithWait
     Vue.prototype.$disconnectVehicleWithWait = function(vehicleId) {
      return receiveOnlyWebSocketManager.disconnectVehicleWithWait(vehicleId);
    };
    
    // ========== 消息监听方法 ==========
    
    /**
     * 监听特定车辆的所有消息
     * @param {number} vehicleId - 车辆ID
     * @param {Function} handler - 消息处理函数
     * @returns {Function} 取消订阅函数
     */
    Vue.prototype.$onVehicleMessages = function(vehicleId, handler) {
      if (typeof handler !== 'function') {
        console.error('❌ 消息处理器必须是函数');
        return () => {};
      }
      
      // 初始化处理器集合
      if (!this._websocketHandlers) {
        this._websocketHandlers = new Set();
      }
      
      console.log(`🎯 注册车辆 ${vehicleId} 的消息处理器`);
      
      // 注册消息处理器
      const unsubscribe = receiveOnlyWebSocketManager.onMessage(handler, { vehicleId });
      
      // 存储取消订阅函数
      this._websocketHandlers.add(unsubscribe);
      
      return unsubscribe;
    };
    
    /**
     * 监听特定消息类型（所有车辆）
     * @param {string} messageType - 消息类型
     * @param {Function} handler - 消息处理函数
     * @returns {Function} 取消订阅函数
     */
    Vue.prototype.$onMessageType = function(messageType, handler) {
      if (typeof handler !== 'function') {
        console.error('❌ 消息处理器必须是函数');
        return () => {};
      }
      
      if (!this._websocketHandlers) {
        this._websocketHandlers = new Set();
      }
      
      console.log(`🎯 注册消息类型 ${messageType} 的处理器`);
      
      const unsubscribe = receiveOnlyWebSocketManager.onMessage(handler, { messageType });
      this._websocketHandlers.add(unsubscribe);
      
      return unsubscribe;
    };
    
    /**
     * 监听所有消息（全局）
     * @param {Function} handler - 消息处理函数
     * @returns {Function} 取消订阅函数
     */
    Vue.prototype.$onAllMessages = function(handler) {
      if (typeof handler !== 'function') {
        console.error('❌ 消息处理器必须是函数');
        return () => {};
      }
      
      if (!this._websocketHandlers) {
        this._websocketHandlers = new Set();
      }
      
      console.log('🎯 注册全局消息处理器');
      
      const unsubscribe = receiveOnlyWebSocketManager.onMessage(handler, {});
      this._websocketHandlers.add(unsubscribe);
      
      return unsubscribe;
    };
    
    /**
     * 监听特定车辆的特定消息类型
     * @param {number} vehicleId - 车辆ID
     * @param {string} messageType - 消息类型
     * @param {Function} handler - 消息处理函数
     * @returns {Function} 取消订阅函数
     */
    Vue.prototype.$onVehicleMessageType = function(vehicleId, messageType, handler) {
      if (typeof handler !== 'function') {
        console.error('❌ 消息处理器必须是函数');
        return () => {};
      }
      
      if (!this._websocketHandlers) {
        this._websocketHandlers = new Set();
      }
      
      console.log(`🎯 注册车辆 ${vehicleId} 的 ${messageType} 消息处理器`);
      
      const unsubscribe = receiveOnlyWebSocketManager.onMessage(handler, { vehicleId, messageType });
      this._websocketHandlers.add(unsubscribe);
      
      return unsubscribe;
    };
    
    // ========== 工具方法 ==========
    
    /**
     * 获取已连接的车辆列表
     * @returns {Array} 已连接车辆ID数组
     */
    Vue.prototype.$getConnectedVehicles = function() {
      const connected = [];
      receiveOnlyWebSocketManager.vehicleConnections.forEach((connection, vehicleId) => {
        if (connection.isConnected) {
          connected.push(vehicleId);
        }
      });
      return connected;
    };
    
    /**
     * 设置调试模式
     * @param {boolean} enabled - 是否启用调试
     */
    Vue.prototype.$setWebSocketDebug = function(enabled) {
      receiveOnlyWebSocketManager.setDebug(enabled);
    };
    
    console.log('✅ Vue WebSocket 插件安装完成（已支持心跳功能）');
  }
};

export default WebSocketPlugin;