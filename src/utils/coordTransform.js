/**
 * 坐标转换工具类
 * 实现WGS-84（GPS坐标）到百度坐标系（BD-09）的转换
 */

// 圆周率常量
const PI = 3.14159265358979323846
const X_PI = PI * 3000.0 / 180.0

/**
 * 坐标转换类
 */
class CoordTransform {
  /**
   * 判断是否在国内，不在国内则不做偏移
   * @param {number} lng 经度
   * @param {number} lat 纬度
   * @returns {boolean}
   */
  static isOutOfChina(lng, lat) {
    if ((lng < 72.004 || lng > 137.8347) || (lat < 0.8293 || lat > 55.8271)) {
      return true
    }
    return false
  }

  /**
   * 对lng, lat进行基础转换
   * @param {number} lng
   * @param {number} lat
   * @returns {number[]}
   */
static transform(lng, lat) {
  let dLat = CoordTransform.transformLat(lng - 105.0, lat - 35.0)
  let dLng = CoordTransform.transformLng(lng - 105.0, lat - 35.0)
  const radLat = lat / 180.0 * PI
  let magic = Math.sin(radLat)
  magic = 1 - 0.00669342162296594323 * magic * magic
  const sqrtMagic = Math.sqrt(magic)
  
  // 修正后的计算公式（按照图片中的公式）
  dLat = (dLat * 180.0) / ((6378245.0 * (1 - 0.00669342162296594323)) / (magic * sqrtMagic * Math.cos(radLat) * PI))
  dLng = (dLng * 180.0) / (6378245.0 / sqrtMagic * Math.cos(radLat) * PI)
  
  // 计算转换后的坐标
  const latTrans = lat + dLat
  const lngTrans = lng + dLng
  
  return [lngTrans, latTrans]
}

  /**
   * 转换纬度
   * @param {number} lng
   * @param {number} lat
   * @returns {number}
   */
  static transformLat(lng, lat) {
    let ret = -100.0 + 2.0 * lng + 3.0 * lat + 0.2 * lat * lat + 0.1 * lng * lat + 0.2 * Math.sqrt(Math.abs(lng))
    ret += (20.0 * Math.sin(6.0 * lng * PI) + 20.0 * Math.sin(2.0 * lng * PI)) * 2.0 / 3.0
    ret += (20.0 * Math.sin(lat * PI) + 40.0 * Math.sin(lat / 3.0 * PI)) * 2.0 / 3.0
    ret += (160.0 * Math.sin(lat / 12.0 * PI) + 320 * Math.sin(lat * PI / 30.0)) * 2.0 / 3.0
    return ret
  }

  /**
   * 转换经度
   * @param {number} lng
   * @param {number} lat
   * @returns {number}
   */
  static transformLng(lng, lat) {
    let ret = 300.0 + lng + 2.0 * lat + 0.1 * lng * lng + 0.1 * lng * lat + 0.1 * Math.sqrt(Math.abs(lng))
    ret += (20.0 * Math.sin(6.0 * lng * PI) + 20.0 * Math.sin(2.0 * lng * PI)) * 2.0 / 3.0
    ret += (20.0 * Math.sin(lng * PI) + 40.0 * Math.sin(lng / 3.0 * PI)) * 2.0 / 3.0
    ret += (150.0 * Math.sin(lng / 12.0 * PI) + 300.0 * Math.sin(lng / 30.0 * PI)) * 2.0 / 3.0
    return ret
  }

  /**
   * WGS-84 转 GCJ-02（火星坐标系）
   * @param {number} lng 经度
   * @param {number} lat 纬度
   * @returns {number[]} [lng, lat]
   */
  static wgs84ToGcj02(lng, lat) {
    if (CoordTransform.isOutOfChina(lng, lat)) {
      return [lng, lat]
    }
    return CoordTransform.transform(lng, lat)
  }

  /**
   * GCJ-02 转 BD-09（百度坐标系）
   * @param {number} lng 经度
   * @param {number} lat 纬度
   * @returns {number[]} [lng, lat]
   */
  static gcj02ToBd09(lng, lat) {
    const z = Math.sqrt(lng * lng + lat * lat) + 0.00002 * Math.sin(lat * X_PI)
    const theta = Math.atan2(lat, lng) + 0.000003 * Math.cos(lng * X_PI)
    const bdLng = z * Math.cos(theta) + 0.0065
    const bdLat = z * Math.sin(theta) + 0.006
    return [bdLng, bdLat]
  }

  /**
   * 直接转换：WGS-84 转 BD-09
   * @param {number} lng 经度
   * @param {number} lat 纬度
   * @returns {number[]} [lng, lat]
   */
  static wgs84ToBd09(lng, lat) {
    // 先转到GCJ-02
    const gcj02 = CoordTransform.wgs84ToGcj02(lng, lat)
    // 再转到BD-09
    return CoordTransform.gcj02ToBd09(gcj02[0], gcj02[1])
  }

  /**
   * 转换单个坐标点
   * @param {Object} point 坐标点对象
   * @param {number} point.lng 经度
   * @param {number} point.lat 纬度
   * @returns {Object} 转换后的坐标点
   */
  static transformPoint(point) {
    if (!point || typeof point.lng !== 'number' || typeof point.lat !== 'number') {
      throw new Error('坐标点格式错误，需要包含lng和lat属性')
    }
    
    const [bdLng, bdLat] = CoordTransform.wgs84ToBd09(point.lng, point.lat)
    
    return {
      lng: bdLng,
      lat: bdLat,
      longitude: bdLng,  // 别名
      latitude: bdLat    // 别名
    }
  }

  /**
   * 批量转换坐标数组
   * @param {Array} points 坐标点数组
   * @returns {Array} 转换后的坐标数组
   */
  static transformPoints(points) {
    if (!Array.isArray(points)) {
      throw new Error('参数必须是数组')
    }
    
    return points.map(point => {
      if (Array.isArray(point) && point.length >= 2) {
        // 格式为 [lng, lat]
        const [lng, lat] = point
        const [bdLng, bdLat] = CoordTransform.wgs84ToBd09(lng, lat)
        return [bdLng, bdLat]
      } else if (point && typeof point === 'object') {
        // 格式为 {lng, lat} 或 {longitude, latitude}
        const lng = point.lng || point.longitude
        const lat = point.lat || point.latitude
        
        if (typeof lng !== 'number' || typeof lat !== 'number') {
          throw new Error('坐标点格式错误')
        }
        
        const [bdLng, bdLat] = CoordTransform.wgs84ToBd09(lng, lat)
        return {
          lng: bdLng,
          lat: bdLat,
          longitude: bdLng,
          latitude: bdLat
        }
      } else {
        throw new Error('坐标点格式错误')
      }
    })
  }
}

export default CoordTransform