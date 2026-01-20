/**
 * 补零工具函数：确保数字为指定位数（默认2位）
 * @param {number} num - 需格式化的数字
 * @param {number} length - 目标位数，默认2
 * @returns {string} 补零后的字符串
 */
const formatNum = (num, length = 2) => {
  if (typeof num !== 'number') return '';
  return num.toString().padStart(length, '0');
};

/**
 * 获取当前时间并格式化
 * @param {string} format - 格式模板，支持占位符：YYYY(年)、MM(月)、DD(日)、HH(时)、mm(分)、ss(秒)、ms(毫秒)、d(星期)
 * @returns {string} 格式化后的时间字符串
 */
export const getCurrentDateTime = (format = 'YYYY-MM-DD HH:mm:ss') => {
  const now = new Date();
  
  // 时间维度映射表
  const timeMap = {
    YYYY: now.getFullYear(),
    MM: formatNum(now.getMonth() + 1), // 月份0-11，+1修正
    DD: formatNum(now.getDate()),
    HH: formatNum(now.getHours()),
    mm: formatNum(now.getMinutes()),
    ss: formatNum(now.getSeconds()),
    ms: formatNum(now.getMilliseconds(), 3), // 毫秒（3位）
    d: now.getDay() // 星期（0=周日，1=周一...6=周六）
  };

  // 替换格式模板中的占位符
  return format.replace(/YYYY|MM|DD|HH|mm|ss|ms|d/g, (match) => timeMap[match] || match);
};

/**
 * 扩展：格式化指定时间（非当前时间）
 * @param {Date|string|number} date - 需格式化的时间（Date对象/时间字符串/时间戳）
 * @param {string} format - 格式模板，同getCurrentDateTime
 * @returns {string} 格式化后的时间字符串
 */
export const formatDateTime = (date, format = 'YYYY-MM-DD HH:mm:ss') => {
  // 处理入参，转换为Date对象
  const targetDate = new Date(date);
  if (isNaN(targetDate.getTime())) {
    console.error('无效的时间格式：', date);
    return '';
  }

  const timeMap = {
    YYYY: targetDate.getFullYear(),
    MM: formatNum(targetDate.getMonth() + 1),
    DD: formatNum(targetDate.getDate()),
    HH: formatNum(targetDate.getHours()),
    mm: formatNum(targetDate.getMinutes()),
    ss: formatNum(targetDate.getSeconds()),
    ms: formatNum(targetDate.getMilliseconds(), 3),
    d: targetDate.getDay()
  };

  return format.replace(/YYYY|MM|DD|HH|mm|ss|ms|d/g, (match) => timeMap[match] || match);
};

// 导出默认（按需选择）
export default {
  getCurrentDateTime,
  formatDateTime,
  formatNum
};