/* ============================================================
   工业互联网重点设备巡检智能视频管理平台 — 前端演示逻辑
   纯原生 JS，无外部依赖，所有数据为模拟数据
   ============================================================ */
(function () {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  const pad = n => String(n).padStart(2, '0');
  const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
  const fmt = (n, d = 1) => Number(n).toFixed(d);

  const C = { cyan:'#22d3ee', blue:'#4f8cff', green:'#2dd4a7', amber:'#f5a524', red:'#ff5d73',
    purple:'#a78bfa', text:'#e7f1ff', text2:'#9db2cf', text3:'#7088a8', line:'rgba(125,163,214,.15)' };

  /* ---------- Toast ---------- */
  let toastTimer;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ============================================================
     数据模型
     ============================================================ */

  // 视频通道
  const cameras = [
    { id:'CH-001', name:'1号高炉炉顶', zone:'炼铁区', proto:'GB/T 28181', type:'可见光', res:'4MP', fps:25, status:'online', ai:'正常', scene:0, bitrate:4096 },
    { id:'CH-002', name:'焦化皮带廊', zone:'焦化区', proto:'RTSP', type:'可见光', res:'2MP', fps:25, status:'online', ai:'正常', scene:1, bitrate:2048 },
    { id:'CH-003', name:'220kV变电站', zone:'动力区', proto:'ONVIF', type:'热成像', res:'4MP', fps:30, status:'online', ai:'注意', scene:2, bitrate:3072 },
    { id:'CH-004', name:'危化品罐区', zone:'储罐区', proto:'GB/T 28181', type:'红外热成像', res:'4MP', fps:25, status:'warn', ai:'温度异常', scene:3, bitrate:4096 },
    { id:'CH-005', name:'循环水泵房', zone:'公辅区', proto:'RTSP', type:'可见光', res:'2MP', fps:20, status:'online', ai:'正常', scene:4, bitrate:1536 },
    { id:'CH-006', name:'煤气柜区域', zone:'燃气区', proto:'RTMP', type:'全景球机', res:'4MP', fps:25, status:'online', ai:'正常', scene:5, bitrate:3584 },
    { id:'CH-007', name:'轧钢生产线', zone:'轧钢区', proto:'ONVIF', type:'可见光', res:'4MP', fps:30, status:'online', ai:'正常', scene:1, bitrate:4096 },
    { id:'CH-008', name:'锅炉房 DCS', zone:'动力区', proto:'国标级联', type:'热成像', res:'2MP', fps:25, status:'online', ai:'正常', scene:0, bitrate:2048 },
    { id:'CH-009', name:'压缩机厂房', zone:'公辅区', proto:'RTSP', type:'可见光', res:'2MP', fps:25, status:'offline', ai:'—', scene:4, bitrate:0 },
    { id:'CH-010', name:'装卸站台', zone:'物流区', proto:'ONVIF', type:'全景球机', res:'4MP', fps:25, status:'online', ai:'人员入侵', scene:5, bitrate:3072 },
    { id:'CH-011', name:'配电室 2F', zone:'动力区', proto:'GB/T 28181', type:'可见光', res:'2MP', fps:20, status:'online', ai:'正常', scene:2, bitrate:1536 },
    { id:'CH-012', name:'污水处理站', zone:'环保区', proto:'RTSP', type:'可见光', res:'2MP', fps:20, status:'online', ai:'正常', scene:3, bitrate:1536 }
  ];

  const protocols = [
    { name:'RTSP', sub:'实时流协议', n:38, color:C.blue, ico:'RT' },
    { name:'GB/T 28181', sub:'国标视频联网', n:26, color:C.cyan, ico:'GB' },
    { name:'ONVIF', sub:'网络视频接口', n:19, color:C.green, ico:'ON' },
    { name:'RTMP', sub:'实时消息传输', n:7,  color:C.purple, ico:'RM' },
    { name:'国标级联', sub:'平台互联', n:5,  color:C.amber, ico:'CAS' },
    { name:'插件热加载', sub:'协议扩展', n:3,  color:C.text2, ico:'+' }
  ];

  const preprocessSteps = [
    { ico:'▦', name:'视频抽帧', desc:'按帧率/事件抽取' },
    { ico:'⇄', name:'智能转码', desc:'H.264/H.265 自适应' },
    { ico:'◌', name:'图像去噪', desc:'降噪增强' },
    { ico:'▤', name:'画面拼接', desc:'多视角融合' },
    { ico:'⬆', name:'按需上传', desc:'边缘优先上传' }
  ];

  const scadaLinks = [
    { ico:'T', name:'DCS 集散控制系统', sub:'温度 / 压力 / 流量', val:'已联动' },
    { ico:'S', name:'SCADA 监控', sub:'设备运行状态', val:'已联动' },
    { ico:'E', name:'设备台账系统', sub:'资产编号 / 检修记录', val:'已同步' },
    { ico:'W', name:'巡检工单系统', sub:'工单生成 / 闭环', val:'已对接' }
  ];

  // 巡检任务
  const patrolTasks = [
    { id:'P-2301', name:'高危设备例行巡检', mode:'定时', route:'路线 A · 炼铁区', points:12, progress:78, status:'执行中', time:'08:00' },
    { id:'P-2302', name:'储罐区温度专项巡检', mode:'触发', route:'路线 B · 储罐区', points:8, progress:100, status:'已完成', time:'10:30' },
    { id:'P-2303', name:'变电站夜间巡航', mode:'定时', route:'路线 C · 动力区', points:10, progress:0, status:'待执行', time:'22:00' },
    { id:'P-2304', name:'煤气泄漏应急巡检', mode:'触发', route:'路线 D · 燃气区', points:6, progress:45, status:'执行中', time:'11:12' },
    { id:'P-2305', name:'轧线人工复核巡检', mode:'手动', route:'路线 E · 轧钢区', points:9, progress:100, status:'已完成', time:'09:20' },
    { id:'P-2306', name:'全厂点位覆盖巡检', mode:'定时', route:'全线 · 综合', points:24, progress:12, status:'执行中', time:'13:00' }
  ];

  const patrolPoints = [
    { x:0.16, y:0.28, n:'01', name:'高炉炉顶', st:'ok' },
    { x:0.34, y:0.20, n:'02', name:'焦化皮带', st:'ok' },
    { x:0.52, y:0.30, n:'03', name:'变电站', st:'warn' },
    { x:0.72, y:0.22, n:'04', name:'危化罐区', st:'err' },
    { x:0.84, y:0.42, n:'05', name:'煤气柜', st:'ok' },
    { x:0.66, y:0.55, n:'06', name:'轧钢线', st:'ok' },
    { x:0.44, y:0.62, n:'07', name:'循环水泵', st:'ok' },
    { x:0.24, y:0.70, n:'08', name:'污水处理', st:'ok' }
  ];

  const patrolRecords = [
    { time:'14:28', title:'变电站 3 号柜', desc:'红外测温 68.4℃，较基线 +6.2℃', level:'注意' },
    { time:'14:21', title:'危化罐区 T-04', desc:'检测到疑似泄漏点，已联动抓拍', level:'异常' },
    { time:'14:15', title:'1号高炉炉顶', desc:'仪表读数正常，画面清晰', level:'正常' },
    { time:'14:03', title:'煤气柜区域', desc:'未发现人员入侵，运行状态正常', level:'正常' },
    { time:'13:52', title:'轧钢生产线', desc:'设备运行状态识别完成', level:'正常' }
  ];

  const mobileFeatures = [
    { ico:'▣', name:'远程视频查看', desc:'移动端实时预览与回放' },
    { ico:'✓', name:'巡检任务执行', desc:'扫码打卡 / 点位确认' },
    { ico:'⚠', name:'异常上报', desc:'一键上报与图片上传' },
    { ico:'⇅', name:'协同处置', desc:'工单流转与消息推送' }
  ];

  // AI 识别类别
  const recogClasses = [
    { name:'跑冒滴漏', sub:'液体/气体泄漏检测', conf:96.4, color:C.blue, ico:'滴' },
    { name:'异常温度', sub:'热成像温差识别', conf:93.8, color:C.red, ico:'温' },
    { name:'烟雾明火', sub:'火情早期预警', conf:98.1, color:C.amber, ico:'火' },
    { name:'人员入侵', sub:'禁区越界检测', conf:91.5, color:C.purple, ico:'人' },
    { name:'未戴安全帽', sub:'PPE 合规检测', conf:95.2, color:C.cyan, ico:'帽' },
    { name:'仪表读数', sub:'指针/数字识别', conf:89.7, color:C.green, ico:'表' },
    { name:'设备状态', sub:'运行/停机判别', conf:94.6, color:C.green, ico:'机' }
  ];

  const aiModels = [
    { name:'跑冒滴漏检测模型', desc:'YOLOv8 · 液体泄漏', ver:'v2.3', acc:96.4, color:C.blue, kind:'DL' },
    { name:'热成像异常温度模型', desc:'CNN 分类 · 温差分析', ver:'v1.8', acc:93.8, color:C.red, kind:'DL' },
    { name:'烟雾明火识别模型', desc:'YOLOv8 · 火情检测', ver:'v3.1', acc:98.1, color:C.amber, kind:'DL' },
    { name:'人员行为分析模型', desc:'行为识别 · 越界/PPE', ver:'v2.0', acc:92.6, color:C.purple, kind:'DL' },
    { name:'仪表读数 OCR 模型', desc:'目标检测 + OCR', ver:'v1.5', acc:89.7, color:C.cyan, kind:'OCR' },
    { name:'设备状态分类模型', desc:'EfficientNet · 分类', ver:'v2.2', acc:94.6, color:C.green, kind:'DL' },
    { name:'边缘轻量检测模型', desc:'剪枝量化 · 移动端', ver:'v1.2', acc:88.3, color:C.text2, kind:'EDGE' }
  ];

  const reviewSamples = [
    { name:'疑似泄漏 · CH-004', meta:'14:28:11 · 危化罐区', conf:62, scene:3 },
    { name:'未戴安全帽 · CH-010', meta:'14:19:43 · 装卸站台', conf:71, scene:5 },
    { name:'仪表模糊 · CH-003', meta:'14:07:22 · 变电站', conf:58, scene:2 },
    { name:'人员疑似越界 · CH-006', meta:'13:56:08 · 煤气柜', conf:68, scene:5 }
  ];

  const aiSearchData = [
    { title:'安全帽合规检测', meta:'CH-010 · 14:19 · 装卸站台', scene:5 },
    { title:'跑冒滴漏事件', meta:'CH-004 · 14:28 · 危化罐区', scene:3 },
    { title:'高温异常告警', meta:'CH-003 · 13:52 · 变电站', scene:2 },
    { title:'仪表读数记录', meta:'CH-001 · 13:40 · 高炉炉顶', scene:0 },
    { title:'皮带异物检测', meta:'CH-002 · 13:22 · 焦化皮带', scene:1 },
    { title:'人员入侵抓拍', meta:'CH-006 · 12:58 · 煤气柜', scene:5 }
  ];

  // 资源池
  const resources = [
    { name:'GPU 算力', used:72, total:'8 × A10', color:C.blue },
    { name:'NPU 算力', used:58, total:'12 × 昇腾', color:C.purple },
    { name:'内存', used:64, total:'512 GB', color:C.cyan },
    { name:'存储', used:81, total:'480 TB', color:C.green },
    { name:'网络带宽', used:46, total:'40 Gbps', color:C.amber },
    { name:'视频通道', used:68, total:'128 路', color:C.text2 }
  ];

  // 卸载任务
  const offloadTasks = [
    { id:'U-2101', name:'视频抽帧预处理', type:'轻量', place:'local', latency:8, reason:'就近执行' },
    { id:'U-2102', name:'简单目标检测', type:'轻量', place:'edge', latency:22, reason:'边缘实时' },
    { id:'U-2103', name:'仪表读数识别', type:'中型', place:'edge', latency:48, reason:'边缘执行' },
    { id:'U-2104', name:'人员行为识别', type:'中型', place:'edge', latency:56, reason:'时延优先' },
    { id:'U-2105', name:'高精度泄漏复核', type:'重型', place:'cloud', latency:132, reason:'云端高精度' },
    { id:'U-2106', name:'多路融合分析', type:'重型', place:'cloud', latency:186, reason:'算力密集' },
    { id:'U-2107', name:'热成像温度分析', type:'中型', place:'edge', latency:41, reason:'数据本地' },
    { id:'U-2108', name:'模型训练回灌', type:'重型', place:'cloud', latency:240, reason:'离线训练' }
  ];

  const lightModels = [
    { ico:'✂', name:'模型剪枝', sub:'去除冗余连接', val:'参数 -46%' },
    { ico:'Q', name:'INT8 量化', sub:'精度损失 < 1.2%', val:'推理 ×2.8' },
    { ico:'◇', name:'知识蒸馏', sub:'大模型 → 小模型', val:'体积 -68%' },
    { ico:'⚡', name:'边缘实时识别', sub:'端侧部署 + 云复核', val:'时延 22ms' }
  ];

  // 能耗三级
  const energyNodes = [
    { label:'全厂总能耗', val:1842, unit:'kW', pct:100, color:C.blue },
    { label:'边缘分析集群', val:486, unit:'kW', pct:26, color:C.purple },
    { label:'视频接入网络', val:238, unit:'kW', pct:13, color:C.cyan },
    { label:'摄像机终端', val:196, unit:'kW', pct:11, color:C.green },
    { label:'巡检辅助设备', val:92, unit:'kW', pct:5, color:C.amber }
  ];

  const savingStrategies = [
    { ico:'◐', name:'休眠调度', desc:'空闲时段边缘节点休眠', val:'节电 18%' },
    { ico:'ϟ', name:'算力 DVFS', desc:'按负载动态调频调压', val:'节电 12%' },
    { ico:'⇣', name:'视频按需调流', desc:'按需拉流 / 降低码率', val:'带宽 -31%' },
    { ico:'⊞', name:'批处理合并', desc:'合并分析任务降低唤醒', val:'节电 9%' }
  ];

  const energySuggests = [
    { ico:'⚠', text:'<b>CH-004 危化罐区</b> 摄像机组功耗较基线突增 14%，伴随温度异常告警，建议联动现场检查供电与设备散热。' },
    { ico:'ϟ', text:'当前处于巡检低峰，建议将 <b>EDGE-07 / EDGE-08</b> 切换休眠并启用 DVFS，预计节省 32 kW。' },
    { ico:'↗', text:'基于巡检计划预测 <b>18:00–20:00</b> 为能耗峰值（约 2,180 kW），建议提前调度备用水泵错峰运行。' },
    { ico:'✓', text:'视频按需调流策略今日已节省带宽 <b>31%</b>，存储写入量下降 12%，运行正常。' }
  ];

  // 集群节点
  const edgeNodes = [
    { id:'EDGE-01', ip:'10.20.1.11', health:98, load:62, role:'主节点', status:'ok' },
    { id:'EDGE-02', ip:'10.20.1.12', health:96, load:55, role:'工作节点', status:'ok' },
    { id:'EDGE-03', ip:'10.20.1.13', health:88, load:79, role:'工作节点', status:'warn' },
    { id:'EDGE-04', ip:'10.20.1.14', health:99, load:41, role:'备节点', status:'ok' },
    { id:'EDGE-05', ip:'10.20.1.15', health:94, load:66, role:'工作节点', status:'ok' },
    { id:'EDGE-06', ip:'10.20.1.16', health:97, load:52, role:'工作节点', status:'ok' },
    { id:'EDGE-07', ip:'10.20.1.17', health:92, load:38, role:'工作节点', status:'ok' },
    { id:'EDGE-08', ip:'10.20.1.18', health:95, load:47, role:'备节点', status:'ok' }
  ];

  const failoverItems = [
    { ico:'⇄', name:'主备切换机制', sub:'EDGE-01 ⇄ EDGE-04 热备', val:'RTO 18s' },
    { ico:'✓', name:'任务自动接管', sub:'故障节点任务迁移', val:'成功率 99.6%' },
    { ico:'◷', name:'模型同步', sub:'跨节点模型版本一致', val:'延迟 < 2s' },
    { ico:'⊞', name:'健康度管理', sub:'心跳 / 负载 / 时延', val:'8/8 在线' }
  ];

  const timeSyncItems = [
    { name:'PTP 主时钟', val:'± 0.8 ms', pct:96 },
    { name:'边缘节点同步', val:'± 1.4 ms', pct:90 },
    { name:'摄像机时间对齐', val:'± 2.1 ms', pct:84 },
    { name:'告警时序一致性', val:'100%', pct:100 }
  ];

  // 告警
  const alarms = [
    { id:'ALM-2601', lv:'err', title:'危化罐区 T-04 疑似泄漏 + 温度异常', src:'CH-004', time:'14:28:11', state:'未确认', conf:94, cause:'热成像识别温差异常，可见光画面疑似液体泄漏，建议现场核查阀门密封。' },
    { id:'ALM-2600', lv:'warn', title:'装卸站台人员未戴安全帽', src:'CH-010', time:'14:19:43', state:'未确认', conf:87, cause:'PPE 合规检测触发，已联动抓拍并推送移动端复核。' },
    { id:'ALM-2599', lv:'warn', title:'变电站 3 号柜温度偏高', src:'CH-003', time:'14:07:22', state:'已确认', conf:82, cause:'红外测温 68.4℃，较基线升高 6.2℃，建议安排巡检复测。' },
    { id:'ALM-2598', lv:'info', title:'煤气柜区域人员入侵告警', src:'CH-006', time:'13:56:08', state:'已确认', conf:91, cause:'禁区越界检测触发，经复核为巡检人员，已解除。' },
    { id:'ALM-2597', lv:'warn', title:'EDGE-03 心跳延迟抖动', src:'EDGE-03', time:'13:42:15', state:'已确认', conf:96, cause:'网络短时拥塞，任务已自动迁移至 EDGE-04，业务未受影响。' },
    { id:'ALM-2596', lv:'info', title:'轧线设备状态识别完成', src:'CH-007', time:'13:30:02', state:'已确认', conf:99, cause:'定时巡检任务正常完成，未发现异常。' }
  ];

  const workOrders = [
    { id:'WO-3108', title:'危化罐区 T-04 泄漏核查与密封更换', tag:'紧急', state:'处理中', time:'14:30' },
    { id:'WO-3107', title:'装卸站台 PPE 合规整改', tag:'高', state:'待处理', time:'14:22' },
    { id:'WO-3106', title:'变电站 3 号柜红外复测', tag:'中', state:'处理中', time:'14:10' },
    { id:'WO-3105', title:'EDGE-03 网络链路排查', tag:'中', state:'已完成', time:'13:48' },
    { id:'WO-3104', title:'循环水泵房例行保养', tag:'低', state:'已完成', time:'11:20' }
  ];

  // 接口定义
  const southboundApi = [
    { m:'GB', name:'国标视频接入', path:'gb28181://device/register' },
    { m:'RT', name:'RTSP 流接入', path:'rtsp://camera/stream' },
    { m:'ON', name:'ONVIF 设备发现', path:'onvif://device/discovery' },
    { m:'+', name:'协议插件热加载', path:'plugin://protocol/hotload' }
  ];
  const northboundApi = [
    { m:'GET', name:'视频/告警数据查询', path:'GET /api/v1/alarms', type:'rest' },
    { m:'POST', name:'告警订阅推送', path:'MQTT /alarm/+/event', type:'post' },
    { m:'WS', name:'实时视频/告警推送', path:'WS /ws/realtime', type:'ws' },
    { m:'GET', name:'工单状态同步', path:'GET /api/v1/workorders', type:'rest' }
  ];
  const dataOpenApi = [
    { m:'GET', name:'识别结果 API', path:'GET /api/v1/recognition', type:'rest' },
    { m:'GET', name:'告警记录 API', path:'GET /api/v1/alarms', type:'rest' },
    { m:'GET', name:'巡检记录 API', path:'GET /api/v1/patrols', type:'rest' },
    { m:'GET', name:'能耗/调度日志 API', path:'GET /api/v1/energy', type:'rest' }
  ];
  const algoApi = [
    { m:'POST', name:'分析模型替换', path:'POST /api/v1/models/deploy', type:'post' },
    { m:'POST', name:'卸载策略更新', path:'POST /api/v1/offload/strategy', type:'post' },
    { m:'POST', name:'调度算法热更新', path:'POST /api/v1/schedule/algorithm', type:'post' },
    { m:'GET', name:'模型版本管理', path:'GET /api/v1/models', type:'rest' }
  ];

  const nfrItems = [
    { label:'实时性', color:C.blue, text:'视频接入 ≤ 1s · AI 告警 ≤ 2s · 卸载决策 ≤ 50ms' },
    { label:'可靠性', color:C.green, text:'关键服务集群化 · RTO ≤ 30s · 本地+异地双备份' },
    { label:'安全性', color:C.red, text:'三级鉴权 · TLS 加密 · 视频防篡改/脱敏 · 审计日志' },
    { label:'扩展性', color:C.purple, text:'模型/协议/摄像机热插拔 · 水平扩展至数千路' },
    { label:'易用性', color:C.cyan, text:'Web 零插件 · 中文界面 · 接入/巡检向导' },
    { label:'兼容性', color:C.amber, text:'主流视频协议 · 国产化软硬件（信创适配）' }
  ];

  // 时序数据缓冲
  const series = {
    alarmTrend: Array.from({ length:24 }, (_, i) => randInt(1, 9) + Math.round(4 * Math.sin(i / 3))),
    energy: Array.from({ length:40 }, () => rand(1650, 1980)),
    energyForecast: Array.from({ length:12 }, (_, i) => 1830 + Math.sin(i / 2) * 120 + rand(-30, 30)),
    util: Array.from({ length:40 }, () => rand(48, 82)),
    bandwidth: Array.from({ length:40 }, () => rand(38, 72))
  };

  // 状态变量
  let strategy = 'balance';
  const strategyNames = { balance:'负载均衡', latency:'最小时延', energy:'最低能耗', qos:'QoS 保障' };
  let currentView = 'overview';
  let aiPlaying = true;
  let traceIndex = 0;
  let traceTimer = null;

  /* ============================================================
     通用 Canvas 工具
     ============================================================ */
  function fitCanvas(canvas) {
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    const w = rect.width || 400, h = rect.height || 160;
    canvas.width = w * dpr; canvas.height = h * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    return { ctx, w, h };
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------- 折线 / 面积图 ---------- */
  function lineChart(canvas, data, opt = {}) {
    if (!canvas) return;
    const { ctx, w, h } = fitCanvas(canvas);
    const padL = 36, padR = 10, padT = 12, padB = 22;
    const cw = w - padL - padR, ch = h - padT - padB;
    const min = opt.min ?? Math.min(...data) * 0.8, max = opt.max ?? Math.max(...data) * 1.12;
    const color = opt.color || C.cyan;
    const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
    grad.addColorStop(0, color + '44'); grad.addColorStop(1, color + '00');

    ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.fillStyle = C.text3; ctx.font = '10px sans-serif';
    for (let i = 0; i <= 3; i++) {
      const y = padT + ch / 3 * i;
      ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(w - padR, y); ctx.stroke();
      ctx.textAlign = 'right'; ctx.fillText(fmt(max - (max - min) / 3 * i, opt.dec ?? 0), padL - 5, y + 3);
    }
    const px = i => padL + cw * i / (data.length - 1 || 1);
    const py = v => padT + ch * (1 - (v - min) / (max - min || 1));

    ctx.beginPath();
    data.forEach((v, i) => i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v)));
    ctx.lineTo(px(data.length - 1), h - padB); ctx.lineTo(px(0), h - padB); ctx.closePath();
    ctx.fillStyle = grad; ctx.fill();

    ctx.beginPath();
    data.forEach((v, i) => i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v)));
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.lineJoin = 'round'; ctx.stroke();

    if (opt.forecast) {
      const f = opt.forecast, start = data.length - 1;
      ctx.beginPath(); ctx.moveTo(px(start), py(data[start]));
      f.forEach((v, i) => ctx.lineTo(px(start + i + 1), py(v)));
      ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]); ctx.globalAlpha = .7; ctx.stroke();
      ctx.setLineDash([]); ctx.globalAlpha = 1;
    }

    const last = data[data.length - 1];
    ctx.beginPath(); ctx.arc(px(data.length - 1), py(last), 3.5, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#0a1322'; ctx.lineWidth = 2; ctx.stroke();
    if (opt.unit) {
      ctx.fillStyle = color; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(fmt(last, opt.dec ?? 0) + opt.unit, Math.min(px(data.length - 1) - 24, w - padR - 46), Math.max(py(last) - 10, 12));
    }
  }

  /* ---------- 环形图 ---------- */
  function donutChart(canvas, segs, opt = {}) {
    if (!canvas) return;
    const { ctx, w, h } = fitCanvas(canvas);
    const cx = w / 2, cy = h / 2, r = Math.min(w, h) / 2 - 12, lw = opt.lw || 20;
    const total = segs.reduce((s, x) => s + x.value, 0) || 1;
    let a0 = -Math.PI / 2;
    ctx.lineWidth = lw; ctx.lineCap = 'butt';
    segs.forEach(s => {
      const a1 = a0 + Math.PI * 2 * s.value / total;
      ctx.beginPath(); ctx.arc(cx, cy, r - lw / 2, a0, a1);
      ctx.strokeStyle = s.color; ctx.stroke();
      a0 = a1 + 0.015;
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = C.text; ctx.font = 'bold 24px sans-serif';
    ctx.fillText(opt.center ?? Math.round(segs[0].value / total * 100) + '%', cx, cy + 2);
    ctx.fillStyle = C.text3; ctx.font = '10px sans-serif';
    ctx.fillText(opt.sub ?? '', cx, cy + 18);
  }

  /* ---------- 迷你折线 ---------- */
  function sparkline(canvas, data, color) {
    if (!canvas) return;
    const { ctx, w, h } = fitCanvas(canvas);
    const min = Math.min(...data), max = Math.max(...data);
    ctx.beginPath();
    data.forEach((v, i) => {
      const x = w * i / (data.length - 1 || 1);
      const y = h - 4 - (h - 10) * (v - min) / (max - min || 1);
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    });
    ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke();
  }

  /* ---------- 模拟工业视频画面 ---------- */
  function drawVideo(canvas, cam, t) {
    if (!canvas) return;
    const { ctx, w, h } = fitCanvas(canvas);
    // 背景渐变
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#1b2a3d'); g.addColorStop(0.55, '#122033'); g.addColorStop(1, '#0b1524');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // 网格
    ctx.strokeStyle = 'rgba(120,170,220,.07)'; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 26) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // 场景
    drawScene(ctx, w, h, cam ? cam.scene : 0, t);
    // 扫描线
    const sy = (t * 0.06) % h;
    const sg = ctx.createLinearGradient(0, sy - 10, 0, sy + 10);
    sg.addColorStop(0, 'rgba(120,200,255,0)'); sg.addColorStop(.5, 'rgba(120,200,255,.09)'); sg.addColorStop(1, 'rgba(120,200,255,0)');
    ctx.fillStyle = sg; ctx.fillRect(0, sy - 10, w, 20);
    // 噪点
    ctx.fillStyle = 'rgba(255,255,255,.035)';
    for (let i = 0; i < 14; i++) ctx.fillRect(rand(0, w), rand(0, h), 1.5, 1.5);
    // 时间戳
    ctx.fillStyle = 'rgba(220,235,255,.75)'; ctx.font = '9px ui-monospace,monospace'; ctx.textAlign = 'left';
    ctx.fillText(nowTime(), 9, h - 9);
    if (cam) { ctx.textAlign = 'right'; ctx.fillText(cam.id, w - 9, h - 9); }
  }

  function drawScene(ctx, w, h, scene, t) {
    const floor = h * .78;
    ctx.save();
    // 地面
    ctx.fillStyle = 'rgba(90,120,150,.16)'; ctx.fillRect(0, floor, w, h - floor);
    ctx.strokeStyle = 'rgba(140,180,220,.18)'; ctx.beginPath(); ctx.moveTo(0, floor); ctx.lineTo(w, floor); ctx.stroke();

    const glow = (x, y, col) => {
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2);
      ctx.fillStyle = col; ctx.shadowBlur = 12; ctx.shadowColor = col; ctx.fill(); ctx.shadowBlur = 0;
    };
    const pipe = (x1, y1, x2, y2, c) => {
      ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; ctx.stroke();
    };

    if (scene === 0) { // 高炉
      ctx.fillStyle = '#33445c'; roundRect(ctx, w*.28, h*.2, w*.44, h*.58, 8); ctx.fill();
      ctx.fillStyle = '#3d5069'; ctx.fillRect(w*.24, h*.16, w*.52, h*.07);
      ctx.fillStyle = '#26374c'; ctx.fillRect(w*.31, h*.3, w*.38, h*.4);
      pipe(w*.5, h*.16, w*.5, h*.05, '#5b708c');
      glow(w*.42, h*.42, '#22c55e'); glow(w*.58, h*.42, '#22c55e');
      ctx.fillStyle = 'rgba(255,180,60,.5)'; ctx.fillRect(w*.31, h*.62, w*.38, h*.06);
    } else if (scene === 1) { // 皮带廊
      ctx.save(); ctx.translate(0, h*.1);
      ctx.fillStyle = '#2f4259'; ctx.fillRect(w*.1, h*.5, w*.8, h*.1);
      ctx.strokeStyle = '#6b829e'; ctx.lineWidth = 3;
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(w*(.16+i*.14), h*.55, 7, 0, Math.PI*2); ctx.stroke(); }
      ctx.fillStyle = '#8b9db3';
      for (let i = 0; i < 5; i++) ctx.fillRect(w*(.2+i*.14)+((t*.05)%20), h*.33, 14, 10);
      ctx.restore();
      glow(w*.5, h*.3, '#eab308');
    } else if (scene === 2) { // 变电站
      for (let i = 0; i < 3; i++) {
        const x = w*(.18+i*.25);
        ctx.fillStyle = '#32465e'; roundRect(ctx, x, h*.24, w*.18, h*.54, 4); ctx.fill();
        ctx.fillStyle = '#1f3145'; ctx.fillRect(x+4, h*.3, w*.18-8, h*.3);
        glow(x+w*.09, h*.4, i===2 ? '#ef4444' : '#22c55e');
      }
      pipe(w*.1, h*.2, w*.9, h*.2, '#59708c');
    } else if (scene === 3) { // 罐区
      for (let i = 0; i < 3; i++) {
        const x = w*(.18+i*.26), y = h*.34;
        ctx.fillStyle = '#3a4d66'; roundRect(ctx, x, y, w*.16, h*.44, 16); ctx.fill();
        ctx.fillStyle = '#4a5f7a'; ctx.beginPath(); ctx.ellipse(x+w*.08, y, w*.08, 9, 0, 0, Math.PI*2); ctx.fill();
        glow(x+w*.08, y+h*.2, i===1 ? '#f97316' : '#22c55e');
      }
      pipe(w*.1, h*.68, w*.9, h*.68, '#5b708c');
    } else if (scene === 4) { // 泵房
      pipe(w*.12, h*.4, w*.88, h*.4, '#5b708c');
      pipe(w*.5, h*.4, w*.5, h*.68, '#5b708c');
      ctx.fillStyle = '#344861'; roundRect(ctx, w*.38, h*.5, w*.24, h*.22, 8); ctx.fill();
      ctx.beginPath(); ctx.arc(w*.5, h*.6, 22, 0, Math.PI*2); ctx.fillStyle = '#425a75'; ctx.fill();
      glow(w*.5, h*.6, '#22c55e');
    } else if (scene === 5) { // 煤气柜
      ctx.beginPath(); ctx.arc(w*.5, h*.62, w*.24, Math.PI, 0); ctx.lineTo(w*.74, h*.72); ctx.lineTo(w*.26, h*.72); ctx.closePath();
      ctx.fillStyle = '#3a4d66'; ctx.fill();
      ctx.strokeStyle = 'rgba(160,190,220,.25)'; ctx.lineWidth = 1;
      for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(w*(.26+i*.12), h*.5); ctx.lineTo(w*(.26+i*.12), h*.72); ctx.stroke(); }
      glow(w*.5, h*.44, '#22c55e'); glow(w*.3, h*.68, '#eab308');
    }
    ctx.restore();
  }

  /* ============================================================
     KPI 卡片工具
     ============================================================ */
  function kpiCard(item) {
    return `<div class="kpi-card" style="--accent:${item.color || 'var(--blue)'}">
      <div class="k-label"><span class="k-ico">${item.icon}</span>${item.label}</div>
      <div class="k-val"><span>${item.value}</span>${item.unit ? `<small>${item.unit}</small>` : ''}</div>
      <div class="k-foot">${item.foot || ''}</div>
    </div>`;
  }
  function renderKpis(id, items) { const el = $('#' + id); if (el) el.innerHTML = items.map(kpiCard).join(''); }

  /* ============================================================
     视图渲染
     ============================================================ */
  const camMap = Object.fromEntries(cameras.map(c => [c.id, c]));
  let channelFilter = 'all';

  function aiClass(ai) {
    if (ai === '正常' || ai === '—') return '';
    if (ai === '温度异常' || ai === '人员入侵') return 'err';
    return 'warn';
  }
  function statusTag(st) {
    const m = { online:['st-ok','在线'], offline:['st-warn','离线'], warn:['st-err','异常'] };
    const x = m[st] || ['st-info', st];
    return `<span class="tag ${x[0]}">${x[1]}</span>`;
  }
  function alarmRowHtml(a) {
    const lv = a.lv === 'err' ? 'err' : a.lv === 'warn' ? 'warn' : 'info';
    const txt = { err:'严重', warn:'注意', info:'提示' }[lv];
    return `<div class="alarm-row ${lv}">
      <span class="a-level tag st-${lv}">${txt}</span>
      <span class="a-txt">${a.title}</span>
      <span class="a-time">${a.time}</span>
    </div>`;
  }

  /* ---------- 1. 总览驾驶舱 ---------- */
  function renderOverview() {
    const online = cameras.filter(c => c.status === 'online').length;
    renderKpis('overviewKpis', [
      { icon:'▣', label:'接入视频通道', value:cameras.length, unit:'路', color:'var(--blue)', foot:`在线 <b>${online}</b> 路` },
      { icon:'⊞', label:'在线边缘节点', value:'8', unit:'个', color:'var(--green)', foot:'健康度 <b>95.5%</b>' },
      { icon:'◈', label:'今日巡检任务', value:'24', unit:'项', color:'var(--cyan)', foot:'执行中 <b>6</b> 项' },
      { icon:'⚠', label:'今日 AI 告警', value:'18', unit:'条', color:'var(--amber)', foot:'待处理 <b>2</b> 条' },
      { icon:'◷', label:'平台可用性', value:'99.97', unit:'%', color:'var(--purple)', foot:'SLA 达标 <b>✓</b>' }
    ]);

    const picks = [cameras[0], cameras[3], cameras[2], cameras[5], cameras[9], cameras[6]];
    $('#videoWall').innerHTML = picks.map(c => `
      <div class="video-cell">
        <canvas data-video="${c.id}"></canvas>
        <span class="vc-badge live">LIVE</span>
        <span class="vc-ai ${aiClass(c.ai)}">${c.ai}</span>
        <div class="vc-name"><b>${c.name}</b><i>${c.zone} · ${c.res}</i></div>
      </div>`).join('');

    lineChart($('#chartAlarmTrend'), series.alarmTrend, { color:C.red, dec:0 });
    const done = 18, running = 4, pending = 2;
    const total = done + running + pending;
    donutChart($('#chartPatrolDonut'), [
      { value:done, color:C.green }, { value:running, color:C.blue }, { value:pending, color:C.amber }
    ], { center:Math.round(done / total * 100) + '%', sub:'完成率' });
    $('#patrolDonutLegend').innerHTML = [
      ['已完成', done, C.green], ['执行中', running, C.blue], ['待执行', pending, C.amber]
    ].map(x => `<div class="dl"><i style="background:${x[2]}"></i>${x[0]}<b>${x[1]}</b></div>`).join('');

    $('#overviewAiEvents').innerHTML = recogClasses.slice(0, 5).map(r => `
      <div class="hr-row"><span class="hr-name">${r.name}</span>
        <span class="hr-bar"><i style="width:${r.conf}%;background:${r.color}"></i></span>
        <span class="hr-val" style="color:${r.color}">${fmt(r.conf, 0)}</span></div>`).join('');

    lineChart($('#chartEnergyMini'), series.energy, { color:C.amber, unit:'kW', dec:0 });
    $('#overviewAlarms').innerHTML = alarms.slice(0, 4).map(alarmRowHtml).join('');
  }

  /* ---------- 2. 视频接入与采集 ---------- */
  function renderVideoTable() {
    const list = cameras.filter(c => channelFilter === 'all' || c.status === channelFilter);
    $('#channelCountTag').textContent = `${list.length} / ${cameras.length} 路`;
    $('#channelTable').innerHTML = `<thead><tr><th>通道</th><th>设备名称</th><th>区域</th><th>协议</th><th>类型</th><th>码率</th><th>状态</th><th>操作</th></tr></thead><tbody>` +
      list.map(c => `<tr>
        <td class="mono">${c.id}</td><td>${c.name}</td><td>${c.zone}</td><td>${c.proto}</td>
        <td>${c.type}</td><td>${c.bitrate ? c.bitrate + ' kbps' : '—'}</td><td>${statusTag(c.status)}</td>
        <td><button class="act sm" data-play="${c.id}">预览</button></td></tr>`).join('') + `</tbody>`;
  }
  function renderVideo() {
    const online = cameras.filter(c => c.status === 'online').length;
    renderKpis('videoKpis', [
      { icon:'▣', label:'接入通道总数', value:cameras.length, unit:'路', color:'var(--blue)', foot:'多源统一接入' },
      { icon:'✓', label:'在线通道', value:online, unit:'路', color:'var(--green)', foot:`离线 <b>${cameras.length - online}</b> 路` },
      { icon:'⌁', label:'适配协议类型', value:'6', unit:'类', color:'var(--purple)', foot:'插件热加载' },
      { icon:'▤', label:'边缘预处理', value:'5', unit:'级', color:'var(--cyan)', foot:'抽帧/转码/去噪' },
      { icon:'⛁', label:'今日存储增量', value:'2.4', unit:'TB', color:'var(--amber)', foot:'高压缩归档' }
    ]);
    renderVideoTable();
    $('#protocolGrid').innerHTML = protocols.map(p => `
      <div class="proto"><div class="p-ico" style="color:${p.color};background:${p.color}1a">${p.ico}</div>
        <div><div class="p-name">${p.name}</div><div class="p-sub"><i class="dot ok"></i>${p.sub} · ${p.n} 路</div></div></div>`).join('');
    $('#preprocessPipeline').innerHTML = preprocessSteps.map((s, i) =>
      (i ? '<div class="pipe-arrow">→</div>' : '') +
      `<div class="pipe-step"><div class="ps-ico">${s.ico}</div><div class="ps-name">${s.name}</div><div class="ps-desc">${s.desc}</div></div>`).join('');
    $('#bandwidthSaved').textContent = '73%';
    $('#bandwidthSavedBar').style.width = '73%';
    $('#scadaLinks').innerHTML = scadaLinks.map(l => `
      <div class="link-item"><div class="li-ico">${l.ico}</div>
        <div class="li-main"><div class="li-name">${l.name}</div><div class="li-sub">${l.sub}</div></div>
        <div class="li-val">${l.val}</div></div>`).join('');
    donutChart($('#chartStorage'), [
      { value:62, color:C.blue }, { value:24, color:C.cyan }, { value:14, color:'#2b4162' }
    ], { center:'62%', sub:'已用' });
    $('#storageLegend').innerHTML = [
      ['热存储（近7天）', '62%', C.blue], ['归档存储', '24%', C.cyan], ['空闲', '14%', '#2b4162']
    ].map(x => `<div class="dl"><i style="background:${x[2]}"></i>${x[0]}<b>${x[1]}</b></div>`).join('');
    $('#storageMeta').innerHTML = [
      ['总容量', '480 TB'], ['今日写入', '2.4 TB'], ['断点续传任务', '3 个'], ['历史快照', '12,840 张']
    ].map(x => `<div class="sm-item"><label>${x[0]}</label><b>${x[1]}</b></div>`).join('');
  }

  /* ---------- 3. 智能巡检 ---------- */
  function renderPatrol() {
    renderKpis('patrolKpis', [
      { icon:'◈', label:'今日巡检任务', value:'24', unit:'项', color:'var(--blue)', foot:'覆盖 <b>8</b> 个点位' },
      { icon:'▶', label:'执行中', value:'6', unit:'项', color:'var(--green)', foot:'自动巡航' },
      { icon:'✓', label:'已完成', value:'18', unit:'项', color:'var(--cyan)', foot:'完成率 <b>75%</b>' },
      { icon:'⚠', label:'发现异常', value:'3', unit:'处', color:'var(--amber)', foot:'已联动抓拍' },
      { icon:'◷', label:'平均巡检时长', value:'12.4', unit:'min', color:'var(--purple)', foot:'较昨日 -1.2' }
    ]);
    $('#patrolTaskTag').textContent = `${patrolTasks.length} 个任务`;
    $('#patrolTasks').innerHTML = patrolTasks.map(t => {
      const cls = t.status === '执行中' ? 'run' : t.status === '待执行' ? '' : 'warn';
      const stCls = t.status === '执行中' ? 'st-ok' : t.status === '已完成' ? 'st-info' : 'st-warn';
      return `<div class="ptask ${cls}"><div class="pt-ico">◈</div>
        <div class="pt-main"><div class="pt-name">${t.name}</div>
          <div class="pt-meta">${t.mode} · ${t.route} · <span class="tag ${stCls}">${t.status}</span></div></div>
        <div class="pt-prog"><div class="bar"><i style="width:${t.progress}%"></i></div><small>${t.progress}%</small></div></div>`;
    }).join('');
    $('#patrolProgress').innerHTML = patrolTasks.filter(t => t.status === '执行中').slice(0, 3).map(t => `
      <div class="pp-row"><div class="pp-head"><span>${t.name}</span><b>${t.progress}%</b></div>
        <div class="bar"><i style="width:${t.progress}%;background:${C.blue}"></i></div></div>`).join('');
    $('#patrolRecords').innerHTML = patrolRecords.map(r => {
      const cls = r.level === '正常' ? 'st-ok' : r.level === '注意' ? 'st-warn' : 'st-err';
      return `<div class="pr"><span class="pr-time">${r.time}</span>
        <div class="pr-body"><b>${r.title}</b><br>${r.desc}</div>
        <span class="pr-tag tag ${cls}">${r.level}</span></div>`;
    }).join('');
    $('#mobileFeatures').innerHTML = mobileFeatures.map(m => `
      <div class="mf"><div class="mf-ico">${m.ico}</div><b>${m.name}</b><small>${m.desc}</small></div>`).join('');
  }

  /* ---------- 4. AI 智能视频分析 ---------- */
  function renderAi() {
    renderKpis('aiKpis', [
      { icon:'✦', label:'AI 分析通道', value:'32', unit:'路', color:'var(--blue)', foot:'并发分析' },
      { icon:'◉', label:'今日识别事件', value:'1,284', unit:'次', color:'var(--green)', foot:'实时识别' },
      { icon:'◈', label:'平均置信度', value:'94.3', unit:'%', color:'var(--purple)', foot:'7 类模型' },
      { icon:'✓', label:'自动告警', value:'18', unit:'条', color:'var(--amber)', foot:'超阈值触发' },
      { icon:'↺', label:'低置信复核', value:'12', unit:'样本', color:'var(--cyan)', foot:'回灌训练' }
    ]);
    const rois = [
      { x:16, y:26, w:20, h:32, label:'安全帽 ✓', cls:'' },
      { x:48, y:34, w:18, h:28, label:'温度 68.4℃', cls:'warn' },
      { x:68, y:52, w:18, h:24, label:'疑似泄漏 94%', cls:'err' }
    ];
    $('#aiOverlay').innerHTML = rois.map(r =>
      `<div class="roi ${r.cls}" style="left:${r.x}%;top:${r.y}%;width:${r.w}%;height:${r.h}%"><span>${r.label}</span></div>`).join('');
    $('#aiStageFoot').innerHTML = [
      ['模型','跑冒滴漏 v2.3'], ['置信度阈值','≥ 0.75'], ['推理时延','38 ms'], ['执行位置','边缘 EDGE-02']
    ].map(x => `<span class="chip">${x[0]} · <b style="color:var(--blue)">${x[1]}</b></span>`).join('');
    $('#recogList').innerHTML = recogClasses.map(r => `
      <div class="recog-item"><div class="ri-ico" style="background:${r.color}">${r.ico}</div>
        <div class="ri-main"><div class="ri-name">${r.name}</div><div class="ri-sub">${r.sub}</div></div>
        <div class="ri-bar"><div class="bar"><i style="width:${r.conf}%;background:${r.color}"></i></div></div>
        <div class="ri-conf">${fmt(r.conf, 1)}%</div></div>`).join('');
    $('#aiModelList').innerHTML = aiModels.map(m => `
      <div class="model-row"><div class="m-ico" style="background:${m.color}">${m.kind.slice(0,2)}</div>
        <div class="m-main"><div class="m-name">${m.name} <small class="tag st-info">${m.ver}</small></div>
          <div class="m-desc">${m.desc} · ${m.kind}</div></div>
        <div class="m-acc">${m.acc}%</div><div class="m-bar"><div class="bar"><i style="width:${m.acc}%;background:${m.color}"></i></div></div></div>`).join('');
    $('#reviewQueue').innerHTML = reviewSamples.map(s => `
      <div class="review-item"><div class="rv-thumb"><canvas data-scene="${s.scene}"></canvas></div>
        <div class="rv-main"><div class="rv-name">${s.name}</div><div class="rv-meta">${s.meta}</div></div>
        <div class="rv-conf">${s.conf}%</div><button class="btn" data-review="1">复核</button></div>`).join('');
    renderAiSearch('');
  }
  function renderAiSearch(kw) {
    const list = kw ? aiSearchData.filter(x => (x.title + x.meta).includes(kw)) : aiSearchData;
    $('#aiSearchResults').innerHTML = list.length ? list.map(s => `
      <div class="sr-card"><canvas data-scene="${s.scene}"></canvas>
        <div class="sr-body"><div class="sr-title">${s.title}</div><div class="sr-meta">${s.meta}</div></div></div>`).join('')
      : '<div class="hint-box" style="grid-column:1/-1">未找到匹配的检索结果，请尝试其他关键词。</div>';
  }

  /* ---------- 5. 资源调度 ---------- */
  function applyStrategyEffect() {
    const f = { balance:[0,0,0,0,0,0], latency:[-6,+8,+3,0,+6,-2], energy:[-12,-8,-5,+4,-10,-3], qos:[+6,+5,+4,+2,+3,+5] }[strategy];
    const base = [72, 58, 64, 81, 46, 68];
    resources.forEach((r, i) => r.used = clamp(base[i] + f[i], 12, 94));
    const desc = {
      balance:'多维度均衡分配，避免单点过载。',
      latency:'优先保障时延敏感型巡检分析任务。',
      energy:'优先低能耗节点，结合 DVFS 降低功耗。',
      qos:'关键巡检与高优先级告警优先保障资源。'
    };
    $('#strategyTag').textContent = '当前策略：' + strategyNames[strategy];
    $('#elasticState').textContent = '告警高发时段 · 自动扩容 2 个分析节点';
    $('#elasticDesc').textContent = desc[strategy] + ' 空闲时段自动释放资源，均衡能效与时延。';
    renderResourcePool();
  }
  function renderResourcePool() {
    $('#resourcePool').innerHTML = resources.map(r => `
      <div class="res-item"><div class="res-head"><span>${r.name} <small style="color:var(--text-3)">${r.total}</small></span><b>${r.used}%</b></div>
        <div class="bar"><i style="width:${r.used}%;background:${r.color}"></i></div></div>`).join('');
  }
  function renderSchedule() {
    renderKpis('scheduleKpis', [
      { icon:'⤨', label:'GPU/NPU 算力', value:'8+12', unit:'卡', color:'var(--blue)', foot:'利用率 <b>68%</b>' },
      { icon:'▣', label:'在线视频通道', value:'128', unit:'路', color:'var(--cyan)', foot:'占用 <b>87</b> 路' },
      { icon:'⚡', label:'调度决策时延', value:'18', unit:'ms', color:'var(--green)', foot:'≤ 50ms 达标' },
      { icon:'✓', label:'任务成功率', value:'99.6', unit:'%', color:'var(--purple)', foot:'近 24h' },
      { icon:'↗', label:'弹性扩容次数', value:'6', unit:'次', color:'var(--amber)', foot:'今日' }
    ]);
    applyStrategyEffect();
    lineChart($('#chartUtil'), series.util, { color:C.blue, unit:'%', dec:0 });
    $('#channelOccupy').innerHTML = Array.from({ length:16 }, (_, i) => {
      const v = randInt(35, 96);
      return `<div class="co-cell"><b>${v}%</b><small>CH-${pad(i + 1)}</small>
        <div class="bar"><i style="width:${v}%;background:${v > 85 ? C.red : v > 65 ? C.amber : C.green}"></i></div></div>`;
    }).join('');
    $('#scheduleEval').innerHTML = [
      ['资源利用率', '78.4%', '较昨日 +3.2%', C.blue],
      ['任务成功率', '99.6%', 'SLA 达标', C.green],
      ['平均排队时延', '12 ms', '低于阈值', C.cyan],
      ['能耗效率', '0.82', 'PUE 优良', C.amber]
    ].map(x => `<div class="kpi-stat"><label>${x[0]}</label><b style="color:${x[3]}">${x[1]}</b><small>${x[2]}</small></div>`).join('');
  }

  /* ---------- 6. 任务卸载 ---------- */
  function renderOffload() {
    renderKpis('offloadKpis', [
      { icon:'⇄', label:'活跃卸载任务', value:'8', unit:'个', color:'var(--blue)', foot:'动态决策' },
      { icon:'▣', label:'端侧执行', value:'1', unit:'个', color:'var(--cyan)', foot:'轻量就近' },
      { icon:'⊞', label:'边缘执行', value:'4', unit:'个', color:'var(--green)', foot:'实时分析' },
      { icon:'☁', label:'云端执行', value:'3', unit:'个', color:'var(--purple)', foot:'高精度复核' },
      { icon:'⚡', label:'平均端到端时延', value:'86', unit:'ms', color:'var(--amber)', foot:'含传输' }
    ]);
    $('#decisionBoard').innerHTML = offloadTasks.map(t => {
      const placeCls = 'place-' + t.place;
      const placeTxt = { local:'端侧', edge:'边缘', cloud:'云端' }[t.place];
      return `<div class="dec-row"><span class="tag st-info">${t.id}</span>
        <span class="d-task">${t.name} <small style="color:var(--text-3)">· ${t.type} · ${t.reason}</small></span>
        <span class="d-route"><span>${t.type === '轻量' ? '端' : '边'}</span><span class="d-arrow">→</span><span>${placeTxt}</span></span>
        <span class="d-place ${placeCls}">${placeTxt}</span>
        <span style="font-size:11px;color:var(--text-3);width:52px;text-align:right">${t.latency}ms</span></div>`;
    }).join('');
    $('#partialPipeline').innerHTML = [
      { ico:'▣', name:'边侧采集', desc:'视频流接入' }, { ico:'✂', name:'边侧抽帧', desc:'关键帧提取' },
      { ico:'⬆', name:'上传云端', desc:'按需回传' }, { ico:'✦', name:'云端精析', desc:'高精度识别' },
      { ico:'↩', name:'结果回传', desc:'告警/结构化' }
    ].map((s, i) => (i ? '<div class="pipe-arrow">→</div>' : '') +
      `<div class="pipe-step"><div class="ps-ico">${s.ico}</div><div class="ps-name">${s.name}</div><div class="ps-desc">${s.desc}</div></div>`).join('');
    $('#modelLight').innerHTML = lightModels.map(m => `
      <div class="ml-item"><div class="ml-ico">${m.ico}</div>
        <div class="ml-main"><div class="ml-name">${m.name}</div><div class="ml-sub">${m.sub}</div></div>
        <div class="ml-val">${m.val}</div></div>`).join('');
    $('#offloadMonitor').innerHTML = [
      ['端到端时延', '86 ms', '↓ 12% 较昨日', C.blue, series.util],
      ['分析成功率', '99.4%', '稳定运行', C.green, series.bandwidth],
      ['迁移中断时间', '42 ms', 'RTO 达标', C.purple, series.alarmTrend]
    ].map(x => `<div class="monitor-card"><label>${x[0]}</label><b>${x[1]}</b>
      <div class="mc-foot">${x[2]}</div><canvas></canvas></div>`).join('');
    $$('#offloadMonitor canvas').forEach((cv, i) => sparkline(cv, [series.util, series.bandwidth, series.alarmTrend][i], [C.blue, C.green, C.purple][i]));
  }

  /* ---------- 7. 能耗感知 ---------- */
  function renderEnergy() {
    renderKpis('energyKpis', [
      { icon:'ϟ', label:'当前总功率', value:'1,842', unit:'kW', color:'var(--blue)', foot:'三级实时采集' },
      { icon:'◷', label:'今日累计用电', value:'32,640', unit:'kWh', color:'var(--cyan)', foot:'较昨日 -4.1%' },
      { icon:'◈', label:'单位巡检能耗', value:'2.8', unit:'kWh/次', color:'var(--green)', foot:'优化中' },
      { icon:'↗', label:'峰值预测', value:'2,180', unit:'kW', color:'var(--amber)', foot:'18:00-20:00' },
      { icon:'↓', label:'今日节能率', value:'14.6', unit:'%', color:'var(--purple)', foot:'达标' }
    ]);
    $('#energyFlow').innerHTML = energyNodes.map((n, i) => `
      <div class="ef-node"><span class="ef-label">${n.label}</span>
        <div class="ef-track"><div class="ef-fill" style="width:${n.pct}%;background:linear-gradient(90deg,${n.color}aa,${n.color})">${fmt(n.val, 0)} ${n.unit}</div></div>
        <span class="ef-val">${n.pct}%</span></div>`).join('');
    lineChart($('#chartEnergy'), series.energy, { color:C.amber, min:1500, max:2300, unit:'kW', dec:0, forecast:series.energyForecast });
    $('#savingList').innerHTML = savingStrategies.map(s => `
      <div class="saving-item"><div class="sv-ico">${s.ico}</div>
        <div class="sv-main"><div class="sv-name">${s.name}</div><div class="sv-desc">${s.desc}</div></div>
        <div class="sv-val">${s.val}</div></div>`).join('');
    $('#energySuggest').innerHTML = energySuggests.map(s => `
      <div class="suggest"><span class="s-ico">${s.ico}</span><div>${s.text}</div></div>`).join('');
  }

  /* ---------- 8. 多节点协调 ---------- */
  function renderCluster() {
    renderKpis('clusterKpis', [
      { icon:'⊞', label:'集群节点', value:'8', unit:'个', color:'var(--blue)', foot:'全部在线' },
      { icon:'✓', label:'平均健康度', value:'95.5', unit:'%', color:'var(--green)', foot:'心跳正常' },
      { icon:'⇄', label:'协同分析任务', value:'24', unit:'个', color:'var(--purple)', foot:'负载均衡' },
      { icon:'↺', label:'故障转移次数', value:'2', unit:'次', color:'var(--amber)', foot:'今日' },
      { icon:'◷', label:'主备切换 RTO', value:'18', unit:'s', color:'var(--cyan)', foot:'≤ 30s 达标' }
    ]);
    $('#nodeHealthTag').textContent = `${edgeNodes.length} 个节点`;
    $('#nodeList').innerHTML = edgeNodes.map(n => `
      <div class="nh-item"><div class="nh-ring" style="--p:${n.health};background:conic-gradient(${n.status === 'warn' ? C.amber : C.green} calc(${n.health}*1%),var(--track) 0);color:${n.status === 'warn' ? C.amber : C.green}"><span>${n.health}</span></div>
        <div class="nh-info"><b>${n.id}</b><small>${n.role} · 负载 ${n.load}%</small></div></div>`).join('');
    $('#failoverPanel').innerHTML = failoverItems.map(f => `
      <div class="fo-item"><div class="fo-ico">${f.ico}</div>
        <div class="fo-main"><div class="fo-name">${f.name}</div><div class="fo-sub">${f.sub}</div></div>
        <div class="fo-val">${f.val}</div></div>`).join('');
    $('#timeSync').innerHTML = timeSyncItems.map(t => `
      <div class="ts-item"><div class="ts-head"><b>${t.name}</b><span>${t.val}</span></div>
        <div class="ts-bar"><i style="width:${t.pct}%"></i></div></div>`).join('');
  }

  /* ---------- 9. 告警追溯与运维 ---------- */
  function renderAlarm() {
    const pending = alarms.filter(a => a.state === '未确认').length;
    renderKpis('alarmKpis', [
      { icon:'⚠', label:'待处理告警', value:pending, unit:'条', color:'var(--red)', foot:'需确认' },
      { icon:'◉', label:'今日告警总数', value:'18', unit:'条', color:'var(--amber)', foot:'多级告警' },
      { icon:'✓', label:'告警准确率', value:'96.8', unit:'%', color:'var(--green)', foot:'人工复核后' },
      { icon:'⇅', label:'生成工单', value:'12', unit:'个', color:'var(--blue)', foot:'闭环跟踪' },
      { icon:'◷', label:'平均处置时长', value:'8.6', unit:'min', color:'var(--purple)', foot:'较昨日 -2.1' }
    ]);
    $('#alarmListTag').textContent = `${alarms.length} 条告警`;
    $('#alarmList').innerHTML = alarms.map(a => `
      <div class="alarm-row ${a.lv}"><span class="a-level tag st-${a.lv}">${a.lv === 'err' ? '严重' : a.lv === 'warn' ? '注意' : '提示'}</span>
        <span class="a-txt"><b>${a.title}</b><br><small style="color:var(--text-3)">${a.src} · 置信度 ${a.conf}% · ${a.state}</small></span>
        <span class="a-time">${a.time}</span></div>`).join('');
    $('#traceTimeline').innerHTML = Array.from({ length:12 }, (_, i) =>
      `<div class="tick ${i === traceIndex ? 'active' : ''}" data-tick="${i}"></div>`).join('');
    $('#workOrders').innerHTML = workOrders.map(w => {
      const cls = w.tag === '紧急' ? 'st-err' : w.tag === '高' ? 'st-warn' : w.tag === '中' ? 'st-info' : 'st-ok';
      const stCls = w.state === '已完成' ? 'st-ok' : w.state === '处理中' ? 'st-info' : 'st-warn';
      return `<div class="wo"><div class="wo-head"><span class="wo-id">${w.id}</span>
        <span><span class="wo-tag tag ${cls}">${w.tag}</span> <span class="tag ${stCls}">${w.state}</span></span></div>
        <div class="wo-title">${w.title}</div>
        <div class="wo-foot"><span>来源：AI 巡检告警</span><span>${w.time} 创建</span></div></div>`;
    }).join('');
    $('#opKpis').innerHTML = [
      ['巡检完成率', '92.4%', '目标 ≥ 90%', C.green], ['告警准确率', '96.8%', '优秀', C.blue],
      ['设备可用率', '99.2%', '达标', C.cyan], ['工单闭环率', '88.6%', '提升中', C.amber]
    ].map(x => `<div class="kpi-stat"><label>${x[0]}</label><b style="color:${x[3]}">${x[1]}</b><small>${x[2]}</small></div>`).join('');
  }

  /* ---------- 10. 接口与集成 ---------- */
  function renderIntegration() {
    $('#integrationFlow').innerHTML = [
      ['cloud','云侧平台 / 第三方'], ['','北向 API'], ['edge','边缘协同节点'], ['','南向网关'], ['','端侧设备']
    ].map((x, i, arr) => `<span class="if-node ${x[0]}">${x[1]}</span>` +
      (i < arr.length - 1 ? '<span class="if-arr">⇄</span>' : '')).join('');
    const apiHtml = list => list.map(a => `<div class="api"><div class="api-head">
      <span class="api-method ${a.type || ''}">${a.m}</span><span class="api-name">${a.name}</span></div>
      <div class="api-path">${a.path}</div></div>`).join('');
    $('#southbound').innerHTML = apiHtml(southboundApi);
    $('#northbound').innerHTML = apiHtml(northboundApi);
    $('#dataOpen').innerHTML = apiHtml(dataOpenApi);
    $('#algoInterface').innerHTML = apiHtml(algoApi);
    $('#nfrGrid').innerHTML = nfrItems.map(n => `
      <div class="nfr"><div class="nfr-label"><i style="background:${n.color}"></i>${n.label}</div><b>${n.text}</b></div>`).join('');
  }

  /* ============================================================
     专业场景绘图：巡检地图 / 卸载架构 / 能耗热力 / 集群拓扑
     ============================================================ */
  function drawPatrolMap(canvas, t) {
    if (!canvas || !canvas.offsetParent) return;
    const { ctx, w, h } = fitCanvas(canvas);
    ctx.fillStyle = '#091320'; ctx.fillRect(0, 0, w, h);
    // 网格
    ctx.strokeStyle = 'rgba(125,163,214,.09)'; ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // 厂区建筑块
    const blocks = [[.08,.12,.22,.16],[.38,.08,.18,.14],[.62,.1,.24,.16],[.12,.44,.2,.14],[.4,.46,.2,.12],[.68,.44,.18,.14],[.2,.76,.2,.12],[.54,.76,.24,.1]];
    blocks.forEach((b, i) => {
      ctx.fillStyle = i % 3 === 0 ? 'rgba(79,140,255,.15)' : 'rgba(125,163,214,.075)';
      roundRect(ctx, b[0]*w, b[1]*h, b[2]*w, b[3]*h, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(125,163,214,.24)'; ctx.stroke();
    });
    // 道路
    ctx.strokeStyle = 'rgba(125,163,214,.22)'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(.1*w, .35*h); ctx.lineTo(.9*w, .35*h); ctx.moveTo(.32*w, .1*h); ctx.lineTo(.32*w, .9*h); ctx.stroke();
    ctx.strokeStyle = 'rgba(231,241,255,.3)'; ctx.lineWidth = 1; ctx.setLineDash([8, 8]); ctx.stroke(); ctx.setLineDash([]);
    // 巡检路线
    ctx.beginPath();
    patrolPoints.forEach((p, i) => i ? ctx.lineTo(p.x*w, p.y*h) : ctx.moveTo(p.x*w, p.y*h));
    ctx.strokeStyle = 'rgba(79,140,255,.72)'; ctx.lineWidth = 2.5; ctx.setLineDash([6, 5]); ctx.stroke(); ctx.setLineDash([]);
    // 移动巡检标记
    const seg = (t * 0.00018) % (patrolPoints.length - 1);
    const i0 = Math.floor(seg), i1 = Math.min(i0 + 1, patrolPoints.length - 1), f = seg - i0;
    const mx = lerp(patrolPoints[i0].x, patrolPoints[i1].x, f) * w;
    const my = lerp(patrolPoints[i0].y, patrolPoints[i1].y, f) * h;
    ctx.beginPath(); ctx.arc(mx, my, 12, 0, Math.PI*2); ctx.fillStyle = 'rgba(34,211,238,.2)'; ctx.fill();
    ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI*2); ctx.fillStyle = C.cyan; ctx.fill();
    ctx.strokeStyle = 'rgba(6,13,24,.9)'; ctx.lineWidth = 1.5; ctx.stroke();
    // 点位
    patrolPoints.forEach(p => {
      const col = p.st === 'err' ? C.red : p.st === 'warn' ? C.amber : C.green;
      ctx.beginPath(); ctx.arc(p.x*w, p.y*h, 11, 0, Math.PI*2); ctx.fillStyle = '#0d1a2d'; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = col; ctx.font = 'bold 9px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(p.n, p.x*w, p.y*h + .5);
      ctx.fillStyle = C.text2; ctx.font = '9px sans-serif'; ctx.fillText(p.name, p.x*w, p.y*h + 22);
    });
  }

  function drawArch(canvas, t) {
    if (!canvas || !canvas.offsetParent) return;
    const { ctx, w, h } = fitCanvas(canvas);
    // 三层标签
    const layers = [
      { y:h*.14, label:'端侧', nodes:['摄像机','热成像','传感器'], color:C.cyan, x:[.16,.33,.5] },
      { y:h*.5, label:'边缘', nodes:['EDGE-01','EDGE-02','EDGE-03'], color:C.green, x:[.22,.5,.78] },
      { y:h*.86, label:'云端', nodes:['模型训练','全局调度','长期存储'], color:C.purple, x:[.2,.5,.8] }
    ];
    // 连线
    ctx.lineWidth = 1.5;
    layers[0].x.forEach((x, i) => { ctx.beginPath(); ctx.moveTo(x*w, layers[0].y+18); ctx.lineTo(layers[1].x[i]*w, layers[1].y-18); ctx.strokeStyle = C.line; ctx.stroke(); });
    layers[1].x.forEach((x, i) => { ctx.beginPath(); ctx.moveTo(x*w, layers[1].y+18); ctx.lineTo(layers[2].x[i]*w, layers[2].y-18); ctx.strokeStyle = C.line; ctx.stroke(); });
    // 流动点
    const ph = (t * 0.0004) % 1;
    [layers[0], layers[1]].forEach((L, li) => L.x.forEach((x, i) => {
      const x1 = x*w, y1 = L.y+18, x2 = layers[li+1].x[i]*w, y2 = layers[li+1].y-18;
      const px = lerp(x1, x2, ph), py = lerp(y1, y2, ph);
      ctx.beginPath(); ctx.arc(px, py, 3, 0, Math.PI*2); ctx.fillStyle = L.color; ctx.fill();
    }));
    // 节点
    layers.forEach(L => {
      ctx.fillStyle = C.text3; ctx.font = '10px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(L.label, 10, L.y + 4);
      L.x.forEach((x, i) => {
        const nw = Math.min(96, w*.24), nh = 34, nx = x*w - nw/2, ny = L.y - nh/2;
        ctx.fillStyle = '#13243d'; roundRect(ctx, nx, ny, nw, nh, 7); ctx.fill();
        ctx.strokeStyle = L.color; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.fillStyle = L.color; ctx.beginPath(); ctx.arc(nx+11, L.y, 4, 0, Math.PI*2); ctx.fill();
        ctx.fillStyle = C.text; ctx.font = '10.5px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(L.nodes[i], nx + nw/2 + 5, L.y);
      });
    });
  }

  function drawHeatmap(canvas, t) {
    if (!canvas || !canvas.offsetParent) return;
    const { ctx, w, h } = fitCanvas(canvas);
    const cols = 10, rows = 6, pad = 22;
    const cw = (w - pad*2) / cols, ch = (h - pad*2 - 16) / rows;
    const heat = x => `rgba(${Math.round(lerp(34, 235, x))},${Math.round(lerp(100, 48, x))},${Math.round(lerp(230, 48, x))},${.34 + x*.62})`;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const wave = .5 + .5 * Math.sin(c*.7 + r*.5 + t*.0006);
      const v = clamp(.2 + wave*.55 + rand(-.08, .08), 0, 1);
      ctx.fillStyle = heat(v);
      roundRect(ctx, pad + c*cw + 2, pad + r*ch + 2, cw - 4, ch - 4, 4); ctx.fill();
      if (cw > 34 && ch > 24) {
        ctx.fillStyle = 'rgba(240,248,255,.9)'; ctx.font = '9px sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(fmt(1.2 + v*3.2, 1), pad + c*cw + cw/2, pad + r*ch + ch/2);
      }
    }
    ctx.fillStyle = C.text3; ctx.font = '9px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('低能耗', pad, h - 10);
    ctx.textAlign = 'right'; ctx.fillText('高能耗', w - pad, h - 10);
  }

  function drawTopo(canvas, t) {
    if (!canvas || !canvas.offsetParent) return;
    const { ctx, w, h } = fitCanvas(canvas);
    const cx = w/2, cy = h*.42;
    // 云节点
    ctx.beginPath(); ctx.arc(cx, cy, 30, 0, Math.PI*2);
    const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, 30);
    g.addColorStop(0, C.purple); g.addColorStop(1, '#5b21b6'); ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('云端', cx, cy);
    // 边缘节点环
    const R = Math.min(w, h)*.32, n = edgeNodes.length;
    edgeNodes.forEach((node, i) => {
      const a = Math.PI*2*i/n - Math.PI/2;
      const x = cx + Math.cos(a)*R, y = cy + Math.sin(a)*R;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y);
      ctx.strokeStyle = node.status === 'warn' ? 'rgba(245,165,36,.45)' : 'rgba(79,140,255,.3)'; ctx.lineWidth = 1.5; ctx.stroke();
      // 流动点
      const ph = (t*.0003 + i/n) % 1;
      ctx.beginPath(); ctx.arc(lerp(cx, x, ph), lerp(cy, y, ph), 2.5, 0, Math.PI*2);
      ctx.fillStyle = node.status === 'warn' ? C.amber : C.cyan; ctx.fill();
      ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI*2); ctx.fillStyle = '#0d1a2d'; ctx.fill();
      ctx.strokeStyle = node.status === 'warn' ? C.amber : C.green; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = C.text2; ctx.font = '8px sans-serif'; ctx.fillText(node.id.slice(-2), x, y);
      // 端设备
      const ex = cx + Math.cos(a)*R*1.42, ey = cy + Math.sin(a)*R*1.42;
      if (ex > 12 && ex < w-12 && ey > 12 && ey < h-12) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.strokeStyle = 'rgba(125,163,214,.28)'; ctx.lineWidth = 1; ctx.stroke();
        ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI*2); ctx.fillStyle = C.cyan; ctx.fill();
      }
    });
    ctx.fillStyle = C.text3; ctx.font = '9px sans-serif'; ctx.textAlign = 'left';
    ctx.fillText('● 云端   ● 边缘节点   ● 端设备', 12, h - 12);
  }

  /* ============================================================
     视图切换 / 交互绑定
     ============================================================ */
  const viewRenderers = {
    overview:renderOverview, video:renderVideo, patrol:renderPatrol, ai:renderAi,
    schedule:renderSchedule, offload:renderOffload, energy:renderEnergy,
    cluster:renderCluster, alarm:renderAlarm, integration:renderIntegration
  };
  function renderView(view) { if (viewRenderers[view]) viewRenderers[view](); }
  function switchView(view) {
    currentView = view;
    $$('.nav-item').forEach(b => b.classList.toggle('active', b.dataset.view === view));
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
    $('#main').scrollTop = 0;
    renderView(view);
  }
  function bindNav() {
    $$('.nav-item').forEach(btn => btn.addEventListener('click', () => switchView(btn.dataset.view)));
    $$('[data-goto]').forEach(el => el.addEventListener('click', () => switchView(el.dataset.goto)));
  }
  function bindActions() {
    $('#btnRefresh').addEventListener('click', () => {
      series.alarmTrend.shift(); series.alarmTrend.push(randInt(1, 10));
      series.energy.shift(); series.energy.push(rand(1650, 1980));
      renderView(currentView); toast('数据已刷新');
    });
    $('#btnAddChannel').addEventListener('click', () => toast('已打开设备接入向导（演示）'));
    $('#channelFilter').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#channelFilter button').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); channelFilter = b.dataset.filter; renderVideoTable();
    });
    $('#channelTable').addEventListener('click', e => {
      const b = e.target.closest('[data-play]'); if (!b) return;
      toast(`正在预览 ${camMap[b.dataset.play].name} · ${b.dataset.play}`);
    });
    $('#patrolModeSeg').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#patrolModeSeg button').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); toast('已切换至「' + b.textContent + '」模式');
    });
    $('#btnNewPatrol').addEventListener('click', () => toast('已打开巡检任务编排向导（演示）'));
    $('#btnAiSnapshot').addEventListener('click', () => toast('当前帧已抓拍并归档'));
    $('#btnAiSearch').addEventListener('click', () => renderAiSearch($('#aiSearchInput').value.trim()));
    $('#aiSearchInput').addEventListener('keydown', e => { if (e.key === 'Enter') renderAiSearch(e.target.value.trim()); });
    $('#strategySeg').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      $$('#strategySeg button').forEach(x => x.classList.remove('active'));
      b.classList.add('active'); strategy = b.dataset.strategy; applyStrategyEffect();
      toast('调度策略已切换：' + strategyNames[strategy]);
    });
    $('#btnOptimizeOffload').addEventListener('click', () => toast('已按当前负载重新优化卸载决策'));
    $('#btnEnergyReport').addEventListener('click', () => toast('能效报表已生成'));
    $('#btnDrill').addEventListener('click', () => toast('故障转移演练完成：RTO 18s，业务无中断'));
    $('#btnAckAll').addEventListener('click', () => {
      alarms.forEach(a => a.state = '已确认'); renderAlarm(); updateTop(); toast('全部告警已确认');
    });
    $('#btnExportReport').addEventListener('click', () => toast('运维 KPI 报表已导出'));
    $('#btnTracePrev').addEventListener('click', () => { traceIndex = (traceIndex + 11) % 12; renderAlarm(); });
    $('#btnTraceNext').addEventListener('click', () => { traceIndex = (traceIndex + 1) % 12; renderAlarm(); });
    $('#btnTracePlay').addEventListener('click', () => {
      if (traceTimer) {
        clearInterval(traceTimer); traceTimer = null; $('#btnTracePlay').textContent = '▶ 播放回溯';
      } else {
        $('#btnTracePlay').textContent = '⏸ 暂停';
        traceTimer = setInterval(() => {
          traceIndex = (traceIndex + 1) % 12;
          $$('#traceTimeline .tick').forEach((t, i) => t.classList.toggle('active', i === traceIndex));
        }, 700);
      }
    });
    document.addEventListener('click', e => {
      const rv = e.target.closest('[data-review]');
      if (rv) toast('复核结果将回灌模型训练');
      const tk = e.target.closest('[data-tick]');
      if (tk) { traceIndex = +tk.dataset.tick; renderAlarm(); }
    });
  }

  /* ============================================================
     实时循环
     ============================================================ */
  function updateClock() {
    $('#clockTime').textContent = nowTime();
    const d = new Date();
    $('#clockDate').textContent = `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())}`;
  }
  function updateTop() {
    const pending = alarms.filter(a => a.state === '未确认').length;
    $('#topChannels').textContent = cameras.length;
    $('#topNodes').textContent = edgeNodes.length;
    $('#topAlarms').textContent = pending;
    $('#navAlarmCount').textContent = pending;
  }
  function animationLoop() {
    const t = Date.now(), v = currentView;
    if (v === 'overview' || v === 'ai' || v === 'alarm') {
      $$(`#view-${v} canvas[data-video]`).forEach(cv => drawVideo(cv, camMap[cv.dataset.video], t));
    }
    if (v === 'ai') {
      const av = $('#aiVideo'); if (av) drawVideo(av, cameras[3], t);
      $$('#view-ai canvas[data-scene]').forEach(cv => drawVideo(cv, { id:'THUMB', scene:+cv.dataset.scene }, t));
    }
    if (v === 'alarm') { const tv = $('#traceVideo'); if (tv) drawVideo(tv, cameras[4], t); }
    if (v === 'patrol') drawPatrolMap($('#patrolMap'), t);
    if (v === 'offload') drawArch($('#offloadArch'), t);
    if (v === 'energy') drawHeatmap($('#energyHeatmap'), t);
    if (v === 'cluster') drawTopo($('#clusterTopo'), t);
  }

  /* ============================================================
     初始化
     ============================================================ */
  function init() {
    Object.keys(viewRenderers).forEach(k => viewRenderers[k]());
    bindNav();
    bindActions();
    updateClock();
    updateTop();
    setInterval(updateClock, 1000);
    setInterval(animationLoop, 180);
    setInterval(() => {
      series.alarmTrend.shift(); series.alarmTrend.push(randInt(1, 10));
      series.energy.shift(); series.energy.push(rand(1650, 1980));
      series.util.shift(); series.util.push(rand(48, 82));
      series.bandwidth.shift(); series.bandwidth.push(rand(38, 72));
      if (['overview', 'schedule', 'energy'].includes(currentView)) renderView(currentView);
      updateTop();
    }, 5000);
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => renderView(currentView), 200); });
    setTimeout(animationLoop, 60);
  }
  init();

})();
