// src/utils/receive-only-websocket.js
/**
 * 只接收模式的 WebSocket 管理器
 * 负责管理多车辆的 WebSocket 连接和消息分发
 */
class ReceiveOnlyWebSocketManager {
    constructor() {
      // 车辆连接映射表 {vehicleId: WebSocketConnection}
      this.vehicleConnections = new Map();
      
      // 消息处理器映射表 {handlerKey: Set<handlers>}
      this.messageHandlers = new Map();
      
      // 车辆数据存储 {vehicleId: {messageType: data}}
      this.vehicleData = new Map();
      
      // 基础 WebSocket URL
      this.baseUrl = 'ws://10.0.72.22:8000/rebo-system/vebskoot/vehicle';
      
      // 重连配置
      this.reconnectConfig = {
        maxAttempts: 5,      // 最大重连尝试次数
        interval: 3000,     // 重连间隔(毫秒)
        currentAttempts: 0   // 当前重连次数
      };
  
      // 新增：心跳配置
      this.heartbeatConfig = {
        interval: 10000,     // 心跳发送间隔(毫秒)
        timeout: 30000,       // 心跳超时时间(毫秒)
        message: {           // 心跳消息内容
          websocketType: 'HEARTBEAT',
          action: 'ping',
          timestamp: 0
        }
      };
      
      // 调试模式
      this.debug = true;
      
      console.log('🚀 WebSocket 管理器初始化完成');
    }
  
    /**
     * 连接到指定车辆
     * @param {number} vehicleId - 车辆ID
     * @returns {Promise} 连接Promise
     */
    async connectToVehicle(vehicleId) {
      // 检查车辆ID有效性
      if (!vehicleId || vehicleId <= 0) {
        throw new Error(`无效的车辆ID: ${vehicleId}`);
      }
  
      // 如果已连接，直接返回现有连接
      if (this.vehicleConnections.has(vehicleId)) {
        const existingConnection = this.vehicleConnections.get(vehicleId);
        if (existingConnection.isConnected) {
          console.log(`✅ 车辆 ${vehicleId} 已连接，跳过重复连接`);
          return existingConnection;
        }
      }
  
      // 构建完整的 WebSocket URL
      const vehicleUrl = `${this.baseUrl}/${vehicleId}`;
      console.log(`🔌 连接车辆 ${vehicleId}: ${vehicleUrl}`);
  
      // 新增：传入心跳配置
      const connection = new VehicleWebSocketConnection(
        vehicleId, 
        vehicleUrl, 
        this.reconnectConfig,
        this.heartbeatConfig
      );
  
      try {
        // 设置消息处理器
        connection.onMessage((data) => {
          this.handleVehicleMessage(vehicleId, data);
        });
  
        // 建立连接
        await connection.connect();
        
        // 新增：启动心跳
        connection.startHeartbeat();
        
        // 存储连接
        this.vehicleConnections.set(vehicleId, connection);
        
        // 初始化车辆数据存储
        if (!this.vehicleData.has(vehicleId)) {
          this.vehicleData.set(vehicleId, new Map());
        }
        
        // 重置重连计数器
        this.reconnectConfig.currentAttempts = 0;
        
        console.log(`✅ 车辆 ${vehicleId} 连接成功`);
        return connection;
        
      } catch (error) {
        console.error(`❌ 车辆 ${vehicleId} 连接失败:`, error);
        throw error;
      }
    }
  
    /**
     * 处理车辆消息 - 核心消息分发逻辑
     * @param {number} vehicleId - 车辆ID
     * @param {Object} data - 消息数据
     */
    handleVehicleMessage(vehicleId, data) {
      if (this.debug) {
        // console.group(`📨 处理车辆 ${vehicleId} 的消息`);
        // console.log('原始数据:', data);
      }
  
      try {
        const messageType = data.websocketType;
        
        // 验证消息格式
        if (!messageType) {
          // console.warn('⚠️ 消息缺少 websocketType 字段');
          return;
        }
  
        // 新增：处理心跳响应
        if (messageType === 'HEARTBEAT' && data.action === 'pong') {
          if (this.vehicleConnections.has(vehicleId)) {
            this.vehicleConnections.get(vehicleId).handleHeartbeatResponse(data);
          }
        }
        
        // 1. 更新车辆数据存储
        this.updateVehicleData(vehicleId, messageType, data);
        
        // 2. 分发消息给所有注册的处理器
        this.dispatchToHandlers(vehicleId, messageType, data);
        
        // 3. 触发自定义事件（用于Vue组件监听）
        this.dispatchCustomEvent(vehicleId, messageType, data);
        
        if (this.debug) {
          // console.log('✅ 消息处理完成');
        }
        
      } catch (error) {
        console.error('❌ 消息处理错误:', error);
      } finally {
        if (this.debug) {
          console.groupEnd();
        }
      }
    }
  
    /**
     * 更新车辆数据存储
     * @param {number} vehicleId - 车辆ID
     * @param {string} messageType - 消息类型
     * @param {Object} data - 消息数据
     */
    updateVehicleData(vehicleId, messageType, data) {
      if (!this.vehicleData.has(vehicleId)) {
        this.vehicleData.set(vehicleId, new Map());
      }
      
      const vehicleData = this.vehicleData.get(vehicleId);
      const timestamp = new Date().toLocaleTimeString();
      
      // 存储消息数据，包含时间戳
      vehicleData.set(messageType, {
        ...data,
        _metadata: {
          receivedAt: Date.now(),
          formattedTime: timestamp,
          messageCount: (vehicleData.get(messageType)?._metadata?.messageCount || 0) + 1
        }
      });
      
      if (this.debug) {
        // console.log(`💾 更新车辆 ${vehicleId} 的 ${messageType} 数据`);
      }
    }
  
    /**
     * 分发消息给所有注册的处理器
     * @param {number} vehicleId - 车辆ID
     * @param {string} messageType - 消息类型
     * @param {Object} data - 消息数据
     */
    dispatchToHandlers(vehicleId, messageType, data) {
      if (this.debug) {
        // console.log(`🔄 分发消息到处理器...`);
      }
      
      let totalHandlersCalled = 0;
      
      // 定义所有可能的处理器键
      const handlerKeys = [
        '*', // 全局处理器
        messageType, // 特定消息类型
        `${vehicleId}_*`, // 特定车辆的所有消息
        `${vehicleId}_${messageType}` // 特定车辆+特定消息类型
      ];
      
      // 遍历所有可能的处理器键
      handlerKeys.forEach(key => {
        if (this.messageHandlers.has(key)) {
          const handlers = this.messageHandlers.get(key);
          
          if (this.debug) {
            // console.log(`🎯 找到 ${handlers.size} 个处理器 [${key}]`);
          }
          
          // 调用每个处理器
          // handlers.forEach(handler => {
          //   if (typeof handler === 'function') {
          //     totalHandlersCalled++;
          //     try {
          //       // 传递车辆ID、消息数据和消息类型
          //       handler(data, vehicleId, messageType);
          //       if (data && typeof data === 'object') {
          //          console.log(dat)
          //           handler(data, vehicleId, messageType);
          //         } else {
          //           console.warn('消息数据data为空，跳过处理器调用');
          //         }
             
                
          //       if (this.debug) {
          //         // console.log(`✅ 成功调用处理器 [${key}]`);
          //       }
          //     } catch (error) {
          //       console.error(`❌ 处理器执行错误 [${key}]:`, error);
          //     }
          //   }
          // });
  
          handlers.forEach(handler => {
            if (typeof handler === 'function') {
              totalHandlersCalled++;
              try {
                // 先校验data是否存在且为有效对象
                if (!data || (typeof data !== 'object' || data === null)) {
                  console.warn("消息数据data无效，跳过处理器调用");
                  return; // 直接跳过，避免后续错误
                }
                // 校验消息类型字段是否存在（比如websocketType）
                if (!data.websocketType) {
                  console.warn("消息数据缺少websocketType字段，跳过处理器调用");
                  return;
                }
  
                // 传递参数（确保data、vehicleId、messageType都有效）
                handler(data, vehicleId, messageType);
                
                if (this.debug) {
                  // console.log(`✅ 成功调用处理器 [${key}]`);
                }
              } catch (error) {
                console.error(`❌ 处理器执行错误 [${key}]：`, error);
              }
            }
          });
        }
      });
      
      if (this.debug) {
        // console.log(`📊 总计调用了 ${totalHandlersCalled} 个处理器`);
      }
      
      // 如果没有处理器被调用，记录警告
      if (totalHandlersCalled === 0) {
        console.warn('⚠️ 没有找到任何消息处理器！');
        this.logRegisteredHandlers();
      }
    }
  
    /**
     * 分发自定义事件（用于Vue组件监听）
     * @param {number} vehicleId - 车辆ID
     * @param {string} messageType - 消息类型
     * @param {Object} data - 消息数据
     */
    dispatchCustomEvent(vehicleId, messageType, data) {
      try {
        const eventDetail = {
          vehicleId,
          messageType,
          data: JSON.parse(JSON.stringify(data)), // 深拷贝避免引用问题
          timestamp: Date.now(),
          eventId: Math.random().toString(36).substr(2, 9)
        };
  
        // 分发多种事件确保捕获
        const events = [
          'websocket:message', // 全局消息事件
          `websocket:vehicle:${vehicleId}`, // 特定车辆事件
          `websocket:type:${messageType}`, // 特定消息类型事件
          `websocket:vehicle:${vehicleId}:type:${messageType}` // 组合事件
        ];
  
        events.forEach(eventName => {
          const event = new CustomEvent(eventName, { 
            detail: eventDetail,
            bubbles: true,
            cancelable: true
          });
          
          // 分发到window对象
          window.dispatchEvent(event);
          
          if (this.debug) {
            // console.log(`🎯 分发事件: ${eventName}`);
          }
        });
        
      } catch (error) {
        // console.error('❌ 分发自定义事件失败:', error);
      }
    }
  
    /**
     * 注册消息处理器
     * @param {Function} handler - 消息处理函数
     * @param {Object} options - 配置选项
     * @param {number} options.vehicleId - 车辆ID（可选）
     * @param {string} options.messageType - 消息类型（可选）
     * @returns {Function} 取消订阅函数
     */
    onMessage(handler, options = {}) {
      // 验证处理器是否为函数
      if (typeof handler !== 'function') {
        // console.error('❌ 注册消息处理器失败: 处理器必须是函数');
        return () => {}; // 返回空函数
      }
      
      const { vehicleId = null, messageType = null } = options;
      
      // 生成处理器键
      let key;
      if (vehicleId && messageType) {
        key = `${vehicleId}_${messageType}`;
      } else if (messageType) {
        key = messageType;
      } else if (vehicleId) {
        key = `${vehicleId}_*`;
      } else {
        key = '*'; // 全局处理器
      }
      
      // 初始化处理器集合
      if (!this.messageHandlers.has(key)) {
        this.messageHandlers.set(key, new Set());
        if (this.debug) {
          // console.log(`✅ 创建新的处理器组 [${key}]`);
        }
      }
      
      // 添加处理器
      const handlers = this.messageHandlers.get(key);
      handlers.add(handler);
      
      if (this.debug) {
        // console.log(`✅ 注册处理器 [${key}], 当前数量: ${handlers.size}`);
      }
      
      // 返回取消订阅函数
      return () => {
        this.offMessage(handler, options);
      };
    }
  
    /**
     * 取消注册消息处理器
     * @param {Function} handler - 要移除的处理器函数
     * @param {Object} options - 配置选项
     */
    offMessage(handler = null, options = {}) {
      const { vehicleId = null, messageType = null } = options;
      
      let key;
      if (vehicleId && messageType) {
        key = `${vehicleId}_${messageType}`;
      } else if (messageType) {
        key = messageType;
      } else if (vehicleId) {
        key = `${vehicleId}_*`;
      } else {
        key = '*';
      }
      
      if (this.messageHandlers.has(key)) {
        if (handler) {
          // 移除特定处理器
          this.messageHandlers.get(key).delete(handler);
          
          // 如果处理器集合为空，删除该键
          if (this.messageHandlers.get(key).size === 0) {
            this.messageHandlers.delete(key);
          }
        } else {
          // 移除该键的所有处理器
          this.messageHandlers.delete(key);
        }
      }
    }
  
    /**
     * 断开车辆连接
     * @param {number} vehicleId - 车辆ID
     */
    disconnectVehicle(vehicleId) {
      if (this.vehicleConnections.has(vehicleId)) {
        const connection = this.vehicleConnections.get(vehicleId);
        // 新增：停止心跳
        connection.isManualClose = true; // 关键：阻断重连逻辑
        connection.stopHeartbeat();
        connection.disconnect();
        this.vehicleConnections.delete(vehicleId);
        
        
        // 清理车辆数据
        this.vehicleData.delete(vehicleId);
        
        console.log(`🔌 车辆 ${vehicleId} 已断开连接`);
      }
    }
  
    /**
     * 获取车辆状态
     * @param {number} vehicleId - 车辆ID
     * @returns {Object} 连接状态信息
     */
    getVehicleStatus(vehicleId) {
      if (this.vehicleConnections.has(vehicleId)) {
        const connection = this.vehicleConnections.get(vehicleId);
        return {
          vehicleId,
          isConnected: connection.isConnected,
          state: connection.state,
          url: connection.url,
          reconnectAttempts: connection.reconnectAttempts,
          // 新增：心跳状态
          heartbeat: {
            isActive: connection.heartbeatIntervalId !== null,
            lastPing: connection.lastPingTime,
            lastPong: connection.lastPongTime,
            timeoutCount: connection.heartbeatTimeoutCount
          }
        };
      }
      
      return {
        vehicleId,
        isConnected: false,
        state: 'CLOSED',
        url: `${this.baseUrl}${vehicleId}`,
        reconnectAttempts: 0,
        // 新增：默认心跳状态
        heartbeat: {
          isActive: false,
          lastPing: 0,
          lastPong: 0,
          timeoutCount: 0
        }
      };
    }
  
    /**
     * 检查车辆是否已连接
     * @param {number} vehicleId - 车辆ID
     * @returns {boolean} 连接状态
     */
    isVehicleConnected(vehicleId) {
      return this.vehicleConnections.has(vehicleId) && 
             this.vehicleConnections.get(vehicleId).isConnected;
    }
  
    /**
     * 获取车辆数据
     * @param {number} vehicleId - 车辆ID
     * @param {string} messageType - 消息类型（可选）
     * @returns {Object|null} 车辆数据
     */
    getVehicleData(vehicleId, messageType = null) {
      if (!this.vehicleData.has(vehicleId)) {
        return null;
      }
      
      const vehicleData = this.vehicleData.get(vehicleId);
      
      if (messageType) {
        return vehicleData.get(messageType) || null;
      }
      
      // 返回该车辆的所有数据
      const result = {};
      vehicleData.forEach((value, key) => {
        result[key] = value;
      });
      return result;
    }
  
    /**
     * 设置基础URL
     * @param {string} url - 基础WebSocket URL
     */
    setBaseUrl(url) {
      this.baseUrl = url.replace(/\/$/, '');
      // console.log(`🔧 设置基础URL: ${this.baseUrl}`);
    }
  
    // 新增：配置心跳参数
    /**
     * 配置心跳参数
     * @param {Object} config - 心跳配置
     * @param {number} config.interval - 心跳间隔
     * @param {number} config.timeout - 超时时间
     * @param {Object} config.message - 心跳消息
     */
    setHeartbeatConfig(config) {
      this.heartbeatConfig = {
        ...this.heartbeatConfig,
        ...config
      };
      
      // 更新所有已连接车辆的心跳配置
      this.vehicleConnections.forEach(connection => {
        connection.updateHeartbeatConfig(this.heartbeatConfig);
      });
      
      console.log(`🔧 更新心跳配置:`, this.heartbeatConfig);
    }
  
    /**
     * 启用/禁用调试模式
     * @param {boolean} enabled - 是否启用调试
     */
    setDebug(enabled) {
      this.debug = enabled;
      // console.log(`🔧 调试模式: ${enabled ? '开启' : '关闭'}`);
    }
  
    /**
     * 记录已注册的处理器（用于调试）
     */
    logRegisteredHandlers() {
      // console.group('📋 已注册的处理器列表');
      this.messageHandlers.forEach(() => {
        // handlers, key
        // console.log(`Key: ${key}, 处理器数量: ${handlers.size}`);
      });
      console.groupEnd();
    }
  
    /**
     * 清理所有资源
     */
    disconnectAll() {
      // console.log('🧹 清理所有WebSocket连接...');
      
      // 断开所有车辆连接
      this.vehicleConnections.forEach((connection) => {
        // vehicleId
        // 新增：停止心跳
        connection.stopHeartbeat();
        connection.disconnect();
      });
      
      // 清空所有存储
      this.vehicleConnections.clear();
      this.messageHandlers.clear();
      this.vehicleData.clear();
      
      console.log('✅ 所有资源已清理');
    }
  }
  
  /**
   * 单个车辆的 WebSocket 连接类
   */
  class VehicleWebSocketConnection {
    constructor(vehicleId, url, reconnectConfig, heartbeatConfig) {
      this.vehicleId = vehicleId;
      this.url = url;
      this.socket = null;
      this.reconnectAttempts = 0;
      this.maxReconnectAttempts = reconnectConfig.maxAttempts;
      this.reconnectInterval = reconnectConfig.interval;
      this.isManualClose = false;
      this.messageHandlers = new Set();
      this.state = 'CLOSED';
      this.isConnected = false;
  
      // 新增：心跳相关配置和状态
      this.heartbeatConfig = heartbeatConfig;
      this.heartbeatIntervalId = null;
      this.heartbeatTimeoutId = null;
      this.lastPingTime = 0;
      this.lastPongTime = 0;
      this.heartbeatTimeoutCount = 0;
      this.debug = true; // 继承主类的调试模式
    }
  
    // 新增：更新心跳配置
    /**
     * 更新心跳配置
     * @param {Object} config - 新的心跳配置
     */
    updateHeartbeatConfig(config) {
      this.heartbeatConfig = {
        ...this.heartbeatConfig,
        ...config
      };
      
      // 如果心跳正在运行，重启以应用新配置
      if (this.heartbeatIntervalId) {
        this.stopHeartbeat();
        this.startHeartbeat();
      }
    }
  
    // 新增：启动心跳机制
    /**
     * 启动心跳机制
     */
    startHeartbeat() {
      // 先停止现有的心跳
      this.stopHeartbeat();
      
      if (!this.isConnected) {
        console.warn(`⚠️ 车辆 ${this.vehicleId} 未连接，无法启动心跳`);
        return;
      }
      
      // 设置心跳定时器
      this.heartbeatIntervalId = setInterval(() => {
        this.sendHeartbeat();
      }, this.heartbeatConfig.interval);
      
      console.log(`❤️ 车辆 ${this.vehicleId} 心跳机制已启动 (间隔: ${this.heartbeatConfig.interval}ms)`);
    }
  
    // 新增：停止心跳机制
    /**
     * 停止心跳机制
     */
    stopHeartbeat() {
      if (this.heartbeatIntervalId) {
        clearInterval(this.heartbeatIntervalId);
        this.heartbeatIntervalId = null;
      }
      
      if (this.heartbeatTimeoutId) {
        clearTimeout(this.heartbeatTimeoutId);
        this.heartbeatTimeoutId = null;
      }
      
      this.lastPingTime = 0;
      this.lastPongTime = 0;
      
      if (this.state !== 'CLOSED') {
        console.log(`💔 车辆 ${this.vehicleId} 心跳机制已停止`);
      }
    }
  
    // 新增：发送心跳消息
    /**
     * 发送心跳消息
     */
    sendHeartbeat() {
      if (!this.isConnected || !this.socket) {
        console.warn(`⚠️ 车辆 ${this.vehicleId} 连接已关闭，跳过心跳发送`);
        this.stopHeartbeat();
        return;
      }
      
      try {
        // 构建心跳消息
        const heartbeatMessage = {
          ...this.heartbeatConfig.message,
          timestamp: Date.now(),
          vehicleId: this.vehicleId
        };
        
        // 发送心跳
        this.socket.send(JSON.stringify(heartbeatMessage));
        this.lastPingTime = Date.now();
        
        // 设置心跳超时检测
        this.heartbeatTimeoutId = setTimeout(() => {
          this.handleHeartbeatTimeout();
        }, this.heartbeatConfig.timeout);
        
        if (this.debug) {
          console.log(`❤️ 发送心跳到车辆 ${this.vehicleId} - ${new Date().toLocaleTimeString()}`);
        }
        
      } catch (error) {
        console.error(`❌ 发送心跳失败 (车辆 ${this.vehicleId}):`, error);
        this.heartbeatTimeoutCount++;
        
        // 心跳发送失败超过3次，触发重连
        if (this.heartbeatTimeoutCount >= 3) {
          this.handleHeartbeatTimeout();
        }
      }
    }
  
    // 新增：处理心跳响应
    /**
     * 处理心跳响应
     * @param {Object} data - 心跳响应数据
     */
    handleHeartbeatResponse() {
        // data
      if (this.heartbeatTimeoutId) {
        clearTimeout(this.heartbeatTimeoutId);
        this.heartbeatTimeoutId = null;
      }
      
      this.lastPongTime = Date.now();
      this.heartbeatTimeoutCount = 0;
      
      if (this.debug) {
        const latency = this.lastPongTime - this.lastPingTime;
        console.log(`💚 收到车辆 ${this.vehicleId} 心跳响应 - 延迟: ${latency}ms`);
      }
    }
  
    // 新增：处理心跳超时
    /**
     * 处理心跳超时
     */
    handleHeartbeatTimeout() {
      this.heartbeatTimeoutCount++;
      console.warn(`⚠️ 车辆 ${this.vehicleId} 心跳超时 (${this.heartbeatTimeoutCount}/3)`);
      
      // 重置心跳超时ID
      this.heartbeatTimeoutId = null;
      
      // 超过3次超时，断开并重连
      if (this.heartbeatTimeoutCount >= 3) {
        console.error(`🔴 车辆 ${this.vehicleId} 心跳超时次数过多，触发重连`);
        
        // 停止当前心跳
        this.stopHeartbeat();
        
        // 断开连接并触发重连
        if (!this.isManualClose) {
          this.socket.close(4001, 'Heartbeat timeout');
          this.handleClose({ code: 4001, reason: 'Heartbeat timeout' });
        }
      }
    }
  
    /**
     * 发送模拟消息（用于测试）
     * @param {number} vehicleId - 车辆ID
     * @param {string} messageType - 消息类型
     * @param {Object} data - 消息数据
     */
    // sendMockMessage(vehicleId, messageType, data) {
    //   if (!this.messageHandlers.has(vehicleId)) return
      
    //   const handlers = this.messageHandlers.get(vehicleId)
    //   if (handlers) {
    //     handlers.forEach(handler => {
    //       handler({
    //         websocketType: messageType,
    //         ...data,
    //         timestamp: Date.now()
    //       }, vehicleId)
    //     })
    //   }
    // }
    
    /**
     * 连接到 WebSocket
     * @returns {Promise} 连接Promise
     */
    connect() {
      return new Promise((resolve, reject) => {
        // 清理现有连接
        if (this.socket) {
          this.disconnect();
        }
  
        this.isManualClose = false;
        this.state = 'CONNECTING';
  
        try {
          // console.log(`🔌 创建WebSocket连接: ${this.url}`);
          this.socket = new WebSocket(this.url);
  
          // 连接成功回调
          this.socket.onopen = () => {
            this.state = 'OPEN';
            this.isConnected = true;
            this.reconnectAttempts = 0;
            console.log(`✅ WebSocket连接成功: ${this.url}`);
            resolve(this);
          };
  
          // 消息接收回调
          this.socket.onmessage = (event) => {
            this.handleMessage(event);
          };
  
          // 连接关闭回调
          this.socket.onclose = (event) => {
            this.state = 'CLOSED';
            this.isConnected = false;
            // 新增：停止心跳
            this.stopHeartbeat();
            console.log(`🔌 WebSocket连接关闭:`, event.code, event.reason);
            this.handleClose(event);
          };
  
          // 错误处理回调
          this.socket.onerror = (error) => {
            console.error(`❌ WebSocket连接错误:`, error);
            reject(error);
          };
  
        } catch (error) {
          console.error(`❌ 创建WebSocket连接异常:`, error);
          reject(error);
        }
      });
    }
  
    /**
     * 处理接收到的消息
     * @param {MessageEvent} event - 消息事件
     */
    handleMessage(event) {
      try {
        const data = JSON.parse(event.data);
        
        // 调用所有注册的消息处理器
        this.messageHandlers.forEach(handler => {
          try {
            handler(data);
          } catch (error) {
            console.error(`❌ 消息处理器错误:`, error);
          }
        });
      } catch (error) {
        console.error(`❌ 消息解析错误:`, error);
      }
    }
  
    /**
     * 处理连接关闭
     * @param {CloseEvent} event - 关闭事件
     */
    handleClose() {
        // event
      // 如果不是手动关闭，尝试重连
      if (!this.isManualClose && this.reconnectAttempts < this.maxReconnectAttempts) {
        this.reconnectAttempts++;
        console.log(`🔄 尝试重新连接... (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
        
        setTimeout(() => {
          this.connect().then(() => {
            // 新增：重连成功后重启心跳
            this.startHeartbeat();
          }).catch(error => {
            console.error(`❌ 重连失败:`, error);
          });
        }, this.reconnectInterval);
      }
    }
  
    /**
     * 发送消息（修改：支持心跳消息发送）
     * @param {Object} data - 要发送的数据
     */
    send(data) {
      if (!this.isConnected || !this.socket) {
        console.warn('⚠️ WebSocket未连接，无法发送消息');
        return;
      }
      
      try {
        // 只接收模式下，仅允许发送心跳消息
        if (data.websocketType === 'HEARTBEAT') {
          this.socket.send(JSON.stringify(data));
        } else {
          console.warn('⚠️ 只接收模式，仅支持发送心跳消息');
        }
      } catch (error) {
        console.error('❌ 发送消息失败:', error);
      }
    }
  
    /**
     * 注册消息处理器
     * @param {Function} handler - 消息处理函数
     * @returns {Function} 取消订阅函数
     */
    onMessage(handler) {
      this.messageHandlers.add(handler);
      return () => this.messageHandlers.delete(handler);
    }
  
    /**
     * 断开连接
     */
    disconnect() {
      this.isManualClose = true;
      // 新增：停止心跳
      this.stopHeartbeat();
      
      if (this.socket) {
        this.socket.close();
        this.socket = null;
      }
      
      this.messageHandlers.clear();
      this.state = 'CLOSED';
      this.isConnected = false;
      this.reconnectAttempts = 0;
      this.heartbeatTimeoutCount = 0;
    }
  
  
  
  
  
  
  
  
  /**
   * 2. 异步断开车辆连接（等待close完成）
   * @param {number} vehicleId - 车辆ID
   * @returns {Promise}
   */
  async disconnectVehicleWithWait(vehicleId) {
    return new Promise((resolve) => {
      if (!this.vehicleConnections.has(vehicleId)) {
        resolve();
        return;
      }
  
      const connection = this.vehicleConnections.get(vehicleId);
      // 标记手动断开，阻断重连
      connection.isManualClose = true;
      // 停止心跳
      connection.stopHeartbeat();
      
      // 监听close事件，确保断开完成
      const onClose = () => {
        this.vehicleConnections.delete(vehicleId);
        this.vehicleData.delete(vehicleId);
        resolve();
      };
  
      if (connection.socket) {
        connection.socket.addEventListener('close', onClose, { once: true });
      } else {
        onClose(); // 无socket直接resolve
      }
      
      // 主动关闭连接
      connection.disconnect();
    });
  }
  
  /**
   * 3. 彻底清理所有资源（页面销毁时调用）
   */
    cleanupAllResources() {
      // 1. 遍历所有连接，标记手动断开 + 停止心跳
      this.vehicleConnections.forEach((connection) => {
        connection.isManualClose = true;
        connection.stopHeartbeat();
        connection.disconnect();
      });
      
      // 2. 清空所有存储
      this.vehicleConnections.clear();
      this.messageHandlers.clear();
      this.vehicleData.clear();
      
      // 3. 重置重连配置
      this.reconnectConfig.currentAttempts = 0;
      
      console.log('✅ WebSocket管理器资源已彻底清理');
    }
  }
  
  // 创建单例实例
  export const receiveOnlyWebSocketManager = new ReceiveOnlyWebSocketManager();
  export default receiveOnlyWebSocketManager;