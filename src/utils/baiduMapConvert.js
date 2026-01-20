/**
 * 百度地图坐标转换工具类（WGS84 → GCJ02 → BD09）
 * 适配Vue2，修复参数精度偏差，兼容官方API+手动转换双模式
 */
class BaiduMapConvert {
    constructor() {
      this.ak = '2xn0lRsm9D9UUl6AzO6l7xoszeLdvql1'; // 替换为实际AK
      this.apiLoaded = false;
      this.loadingPromise = null;
      this.convertor = null;
  
      // WGS84精确椭球参数（解决偏差核心）
      this.WGS84_PARAMS = {
        a: 6378137.0,        // 长半轴
        f: 298.257223563,    // 扁率倒数
        ee: 0.00669437999013 // 第一偏心率平方（精确值）
      };
    }
  
    /**
     * 初始化百度地图API（备用方案：官方API转换）
     */
    initApi() {
      if (this.apiLoaded) return Promise.resolve();
      if (this.loadingPromise) return this.loadingPromise;
  
      this.loadingPromise = new Promise((resolve, reject) => {
        // 仅在未加载时清理重复脚本
        if (!this.apiLoaded) {
          const existingScript = document.querySelector('script[src*="api.map.baidu.com"]');
          if (existingScript) document.body.removeChild(existingScript);
        }
  
        const script = document.createElement('script');
        script.type = 'text/javascript';
        script.src = `https://api.map.baidu.com/api?v=3.0&ak=${this.ak}&callback=baiduMapApiLoaded`;
        script.async = true;
  
        // 全局回调
        window.baiduMapApiLoaded = () => {
          if (window.BMapGL) {
            this.apiLoaded = true;
            this.convertor = new window.BMapGL.Convertor();
            this.loadingPromise = null;
            resolve();
          } else {
            reject(new Error('BMapGL初始化失败'));
          }
        };
  
        script.onerror = () => {
          this.loadingPromise = null;
          reject(new Error('百度API加载失败，将使用手动转换兜底'));
        };
  
        document.body.appendChild(script);
      });
      return this.loadingPromise;
    }
  
    /**
     * 验证坐标是否在国内（避免海外坐标转换异常）
     * @param {number} lng 经度
     * @param {number} lat 纬度
     */
    isChinaCoord(lng, lat) {
      return lng > 73.66 && lng < 135.05 && lat > 3.86 && lat < 53.55;
    }
  
    /**
     * 核心：WGS84转GCJ02（火星坐标）- 精确参数版
     * @param {number} wgsLng WGS84经度
     * @param {number} wgsLat WGS84纬度
     */
    wgs84ToGcj02(wgsLng, wgsLat) {
      const { a, ee } = this.WGS84_PARAMS;
      wgsLng = Number(wgsLng);
      wgsLat = Number(wgsLat);
  
      // 非国内坐标不偏移
      if (!this.isChinaCoord(wgsLng, wgsLat)) {
        return { lng: wgsLng, lat: wgsLat };
      }
  
      let dLat = this._transformLat(wgsLng - 105.0, wgsLat - 35.0);
      let dLng = this._transformLng(wgsLng - 105.0, wgsLat - 35.0);
      const radLat = wgsLat / 180.0 * Math.PI;
      let magic = Math.sin(radLat);
      magic = 1 - ee * magic * magic;
      const sqrtMagic = Math.sqrt(magic);
      dLat = (dLat * 180.0) / ((a * (1 - ee)) / (magic * sqrtMagic) * Math.PI);
      dLng = (dLng * 180.0) / (a / sqrtMagic * Math.cos(radLat) * Math.PI);
  
      return {
        lng: wgsLng + dLng,
        lat: wgsLat + dLat
      };
    }
  
    /**
     * GCJ02转BD09（百度坐标）- 补偿偏移
     * @param {number} gcjLng GCJ02经度
     * @param {number} gcjLat GCJ02纬度
     */
    gcj02ToBd09(gcjLng, gcjLat) {
      gcjLng = Number(gcjLng);
      gcjLat = Number(gcjLat);
  
      const z = Math.sqrt(gcjLng * gcjLng + gcjLat * gcjLat) + 0.00002 * Math.sin(gcjLat * Math.PI);
      const theta = Math.atan2(gcjLat, gcjLng) + 0.000003 * Math.cos(gcjLng * Math.PI);
      return {
        lng: z * Math.cos(theta) + 0.0065,
        lat: z * Math.sin(theta) + 0.006
      };
    }
  
    /**
     * 完整流程：WGS84转BD09（手动计算，无API依赖）
     * @param {number} wgsLng WGS84经度
     * @param {number} wgsLat WGS84纬度
     */
    wgs84ToBd09Manual(wgsLng, wgsLat) {
      // 第一步：WGS84→GCJ02
      const gcj = this.wgs84ToGcj02(wgsLng, wgsLat);
      // 第二步：GCJ02→BD09
      const bd = this.gcj02ToBd09(gcj.lng, gcj.lat);
      return bd;
    }
  
    /**
     * 推荐：优先用官方API，失败则用手动转换
     * @param {number} wgsLng WGS84经度
     * @param {number} wgsLat WGS84纬度
     * @param {string} customAk 自定义AK
     */
    async wgs84ToBd09(wgsLng, wgsLat) {
      // 1. 基础验证
      wgsLng = Number(wgsLng);
      wgsLat = Number(wgsLat);
      if (isNaN(wgsLng) || isNaN(wgsLat)) {
        throw new Error('经纬度必须为数字');
      }
      if (wgsLng < -180 || wgsLng > 180 || wgsLat < -90 || wgsLat > 90) {
        throw new Error('经纬度超出合法范围');
      }
  
      // 2. 优先使用百度官方API（精度更高）
    //   const ak = customAk || this.ak;
      try {
        await this.initApi();
        return new Promise((resolve) => {
          const points = [new window.BMapGL.Point(wgsLng, wgsLat)];
          this.convertor.translate(points, 1, 5, (data) => {
            // API成功则用API结果，失败则用手动转换
            if (data.status === 0) {
              resolve({
                lng: data.points[0].lng,
                lat: data.points[0].lat,
                source: 'api' // 标记来源：api/manual
              });
            } else {
              resolve({
                ...this.wgs84ToBd09Manual(wgsLng, wgsLat),
                source: 'manual'
              });
            }
          });
        });
      } catch (error) {
        // API加载失败，兜底用手动转换
        console.warn('官方API转换失败，使用手动转换：', error.message);
        return {
          ...this.wgs84ToBd09Manual(wgsLng, wgsLat),
          source: 'manual'
        };
      }
    }
  
    /**
     * 批量转换
     * @param {Array<{lng: number, lat: number}>} coordList
     */
    async batchConvert(coordList) {
      if (!Array.isArray(coordList) || coordList.length === 0) {
        throw new Error('坐标列表不能为空');
      }
      return Promise.all(
        coordList.map(item => this.wgs84ToBd09(item.lng, item.lat))
      );
    }
  
    // 私有方法：纬度偏移计算
    _transformLat(lng, lat) {
      let ret = -100.0 + 2.0 * lng + 3.0 * lat + 0.2 * lat * lat + 0.1 * lng * lat + 0.2 * Math.sqrt(Math.abs(lng));
      ret += (20.0 * Math.sin(6.0 * lng * Math.PI) + 20.0 * Math.sin(2.0 * lng * Math.PI)) * 2.0 / 3.0;
      ret += (20.0 * Math.sin(lat * Math.PI) + 40.0 * Math.sin(lat / 3.0 * Math.PI)) * 2.0 / 3.0;
      ret += (160.0 * Math.sin(lat / 12.0 * Math.PI) + 320 * Math.sin(lat * Math.PI / 30.0)) * 2.0 / 3.0;
      return ret;
    }
  
    // 私有方法：经度偏移计算
    _transformLng(lng, lat) {
      let ret = 300.0 + lng + 2.0 * lat + 0.1 * lng * lng + 0.1 * lng * lat + 0.1 * Math.sqrt(Math.abs(lng));
      ret += (20.0 * Math.sin(6.0 * lng * Math.PI) + 20.0 * Math.sin(2.0 * lng * Math.PI)) * 2.0 / 3.0;
      ret += (20.0 * Math.sin(lng * Math.PI) + 40.0 * Math.sin(lng / 3.0 * Math.PI)) * 2.0 / 3.0;
      ret += (150.0 * Math.sin(lng / 12.0 * Math.PI) + 300.0 * Math.sin(lng / 30.0 * Math.PI)) * 2.0 / 3.0;
      return ret;
    }
  }
  
  // 导出单例
  export default new BaiduMapConvert();