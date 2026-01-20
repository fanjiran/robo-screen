import * as THREE from 'three';

export const MapParser = {
  /**
   * 读取并解析文件，仅提取所有point点位
   * @param {string} filePath - 文件路径
   * @returns {Promise<THREE.Vector3[]>} 所有point的Three.js坐标数组
   */
  async parseAllPoints(filePath) {
    try {
      const response = await fetch(filePath);
      if (!response.ok) throw new Error(`文件加载失败：${response.status}`);
      const rawText = await response.text();
      
      // 提取所有point的x/y值
      const pointMatches = rawText.match(/point\s*\{\s*x:\s*([-+]?\d+\.?\d*)\s*y:\s*([-+]?\d+\.?\d*)\s*\}/g) || [];
      const points = pointMatches.map(match => {
        const x = parseFloat(match.match(/x:\s*([-+]?\d+\.?\d*)/)[1]);
        const y = parseFloat(match.match(/y:\s*([-+]?\d+\.?\d*)/)[1]);
        return { x, y };
      });

      // 转换为Three.js坐标（适配Vue项目的0.1缩放+X/-Z映射）
      return this.convertToThreePoints(points);

    } catch (error) {
      console.error('解析point失败：', error);
      // 兜底模拟点位
      return this.getMockPoints();
    }
  },

  /**
   * 转换原始x/y为Three.js坐标
   * @param {Array<{x:number, y:number}>} rawPoints - 原始point数组
   * @param {number} scale - 缩放比例（适配Vue的0.1）
   * @returns {THREE.Vector3[]} Three.js坐标数组
   */
  convertToThreePoints(rawPoints, scale = 0.1) {
    return rawPoints.map(p => new THREE.Vector3(
      p.x * scale,     // X轴：原始x * 缩放
      0,            // Y轴：固定高度（略高于地面）
      -p.y * scale     // Z轴：原始y取反 * 缩放（适配Vue的-Z映射）
    ));
  },

  /**
   * 兜底模拟point数据
   * @returns {THREE.Vector3[]} 模拟点位
   */
  getMockPoints() {
    const mockRaw = [
      { x: 10, y: 20 }, { x: 11, y: 20.5 }, { x: 12, y: 21 },
      { x: 13, y: 21.5 }, { x: 14, y: 22 }
    ];
    return this.convertToThreePoints(mockRaw);
  }
};