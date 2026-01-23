import request from '@/utils/request'// 根据车辆信息获取当前车辆的任务信息 
export function vehiclePosInfo(id) {
  return request({
    url: '/system/vehicle/monitor/vehicle/pose/info?vehicleId='+id,
    method: 'get',
    query: 'id'
  })
}
// 查询车辆列表/device/list  
export function deviceInfoList(data) {
    return request({
      url: '/system/info/list',
      method: 'post',
      data: data
    })
  }


  //  todo 设备数量统计接口
  export function deviceStatistics() {
    return request({
      url: '/statistics/api/v1/device/statistics',
      method: 'GET'
    })
  }
  // todo 全国车辆分布图接口
export function vehicleDistribution() {
  return request({
    url: '/statistics/api/v1/vehicle/distribution',
    method: 'GET'
  })
}

  // todo 作业任务汇总接口
  export function missionSummary() {
    return request({
      url: '/statistics/api/v1/mission/summary',
      method: 'GET'
    })
  }

//todo 作业里程排行榜接口 
export function mileageRanking() {
  return request({
    url: '/statistics/api/v1/mission/mileage/ranking',
    method: 'GET'
  })
}

//todo 服务客户汇总信息接口 
export function serviceSummary() {
  return request({
    url: '/statistics/api/v1/service/summary',
    method: 'GET'
  })
}
// 设备统计数据展示接口
export function deviceData() {
  return request({
    url: '/statistics/api/v1/device/data',
    method: 'GET'
  })
}

//项目
export function projectList() {
  return request({
    url: '/statistics/api/v1/project/list',
    method: 'GET'
  })
}
// 选择项目下对应的线路信息
export function lineInfoList(id) {
  return request({
    url: '/statistics/api/v1/lineInfo/list?projectId='+id,
    method: 'GET'
  })
}
// 根据线路选择线路下的车辆/api/v1/working/vehicle/list
export function vehicleList(lineId) {
  return request({
    url: '/statistics/api/v1/working/vehicle/list?lineId='+lineId,
    method: 'GET'
  })
}
// 线路详情
export function lineInfoDetail(lineId) {
  return request({
    url: '/statistics/api/v1/lineInfo/detail?id='+lineId,
    method: 'GET'
  })
}
// 获取任务完成度
export function taskPercentage(vehicleId,lineId,jsWorkInstructionsId) {
  return request({
    url: '/statistics/api/v1/working/vehicle/task/percentage?vehicleId='+vehicleId+'&lineId='+lineId+'&jsWorkInstructionsId='+jsWorkInstructionsId,
    method: 'GET'
  })
}
// 通过线路id 获取当前在这个线路上跑的车辆信息/api/v1/vehicle/list/by/project
export function projectVehicleList(id) {
  return request({
    url: '/statistics/api/v1/vehicle/list/by/project?projectId='+id,
    method: 'GET'
  })
}
// /api/v1/vehicle/distribution
export function distribution() {
  return request({
    url: '/statistics/api/v1/vehicle/distribution?level=1',
    method: 'GET'
  })
}
// 
export function projectDevices(query) {
  return request({
    url: '/system/camera/project/devices',
    method: 'GET',
    params: query
  })
}
// 根据车辆id获取摄像头/camera/vehicle/devices
export function vehicleDevices(query) {
  return request({
    url: '/system/camera/vehicle/devices',
    method: 'GET',
    params: query
  })
}
// 告警信息
export function alarmDetailList(data) {
  return request({
    url: '/alarm/alarmDetail/list',
    method: 'GET',
    params: data
  })
}
// 根据车辆id获取线路id/api/v1/vehicle/working/info
export function workingInfo(data) {
  return request({
    url: '/statistics/api/v1/vehicle/working/info',
    method: 'GET',
    params: data
  })
}
// 根据车辆获取车辆状态等信息
export function vehicleInfoByid(data) {
  return request({
    url: '/statistics/api/v1/vehicle/working/info/by/id',
    method: 'GET',
    params: data
  })
}