/* ==========================================================================
   Kubernetes High-Frequency Comparison Cheat Sheets (6 Core Tables)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  LWD.K8S_CHEATSHEETS = [
    {
      id: 'cs_workloads',
      title: '1. Workload 類型對照（Deployment / StatefulSet / DaemonSet / Job）',
      tag: '核心架構',
      columns: ['類型', 'Pod 命名與網路', '儲存特性', '典型使用場景'],
      rows: [
        ['Deployment', '隨機後綴、Pod 完全可互換', '通常無狀態或共享 RWX 儲存', 'Web 前端、REST/gRPC API、微服務'],
        ['StatefulSet', '固定有序編號（app-0, app-1）＋ 搭配 Headless Service 固定 DNS', '每個副本各自獨立 PVC（volumeClaimTemplates）', 'MySQL/PostgreSQL、Kafka、Redis Cluster、ZooKeeper'],
        ['DaemonSet', '每個符合條件的 Node 跑一個 Pod', '常掛載節點 hostPath 日誌或監控目錄', 'FluentBit 日誌收集、Node Exporter、CNI（Calico/Cilium）'],
        ['Job / CronJob', '執行完成即終止（Completed）', '任務結束釋放資源，可設 ttlSecondsAfterFinished', 'DB Migration、資料匯入、定時備份與報表批次']
      ]
    },
    {
      id: 'cs_networking',
      title: '2. Service 類型與 Ingress / Gateway 對照',
      tag: '網路流量',
      columns: ['類型', '運作層級', '核心特性', '適用情境'],
      rows: [
        ['ClusterIP（預設）', 'L4', '僅叢集內部虛擬 VIP 可連，自動對 Ready Endpoints 負載平衡', '內部微服務互叫（最常用）'],
        ['NodePort', 'L4', '在每個 Node 開啟 30000–32767 埠轉發至 ClusterIP', '開發測試、無雲端 LB 的自建機房'],
        ['LoadBalancer', 'L4', '自動佈建雲端廠商 LB（AWS NLB/GCP LB）對外提供固定入口', '需要公網 TCP/UDP 入口或接給 Ingress Controller'],
        ['Headless（clusterIP: None）', 'DNS', '不分配 VIP，DNS 直接回傳所有 Ready Pod 真實 IP 列表', 'StatefulSet 節點點對點直連與叢集發現'],
        ['Ingress / Gateway API', 'L7（HTTP/S）', '依 Host / Path 路由與 TLS 終止，需安裝 Controller 才生效', '多網域 Web/API 統一對外入口（節省雲端 LB 費用）']
      ]
    },
    {
      id: 'cs_probes',
      title: '3. 三大健康檢查 Probe 核心差異與地雷',
      tag: '穩定性',
      columns: ['Probe 類型', '檢查失敗後動作', '主要用途', '實戰避坑重點'],
      rows: [
        ['Startup Probe', '超時重啟容器；通過前暫停 Liveness 與 Readiness', '保護慢啟動應用（如 Java / 大型模型載入）', '慢啟動服務請用 Startup Probe，勿硬拉長 Liveness 延遲'],
        ['Readiness Probe', '從 Service Endpoints 摘除（不接新流量），不重啟容器', '判斷容器是否已準備好承接請求或暫時過載', '未通過前不會有流量進入，是滾動更新零中斷關鍵'],
        ['Liveness Probe', '直接殺死並重啟容器（會計入 Restart 次數）', '偵測進程死鎖（Deadlock）或假死狀態', '切勿把外部 DB 檢查放進 Liveness，否則 DB 抖動會觸發全體雪崩重啟']
      ]
    },
    {
      id: 'cs_qos',
      title: '4. 資源 Requests / Limits 與 QoS 驅逐順序',
      tag: '資源管理',
      columns: ['QoS Class', '成立條件', '節點記憶體吃緊時命運', '建議配置'],
      rows: [
        ['BestEffort', '所有容器皆未設定任何 requests 與 limits', '最先被驅逐（第 1 順位）', '僅限不重要的開發測試或臨時除錯 Pod'],
        ['Burstable', '至少一個容器有設 request 或 limit，但不符合 Guaranteed', '第 2 順位被驅逐（優先踢超用 requests 最多的）', '一般業務服務（設合理 requests 並留 burst 彈性）'],
        ['Guaranteed', 'Pod 內所有容器的 CPU 與 Memory 皆設 requests == limits', '最後被驅逐（最高保護等級）', '核心資料庫、高優先級金流／關鍵服務']
      ]
    },
    {
      id: 'cs_scheduling',
      title: '5. 排程控制比較（NodeSelector / Affinity / Taint）',
      tag: '排程策略',
      columns: ['機制', '設定在誰身上', '方向（吸引 vs 排斥）', '實戰用法'],
      rows: [
        ['nodeSelector', 'Pod', '硬性吸引（最簡單）', '快速指定 disktype=ssd 等單純標籤匹配'],
        ['NodeAffinity', 'Pod', '吸引（支援硬性 required / 軟性 preferred 與 In/NotIn/Gt）', '跨 AZ 偏好或複雜條件篩選節點'],
        ['Taint & Toleration', 'Taint 在 Node；Toleration 在 Pod', '排斥（Toleration 僅代表「允許進入」，不保證一定過去）', '保護 GPU / 系統節點不被一般 Pod 佔用（需搭配 Affinity 才專屬）'],
        ['PodAntiAffinity / TopologySpread', 'Pod', '分散 Pod', '確保同服務多副本打散在不同節點與不同可用區（AZ）高可用']
      ]
    },
    {
      id: 'cs_incidents',
      title: '6. 線上 8 大常見故障狀態速查 SOP 總表',
      tag: 'On-call 速查',
      columns: ['故障現象', '最常見根因', '第一步必下指令', '關鍵檢查點'],
      rows: [
        ['CrashLoopBackOff', '程式啟動報錯、設定檔/權限錯、Liveness 過嚴', 'kubectl logs <pod> --previous', '對照 describe pod 的 Exit Code 與上次崩潰日誌'],
        ['OOMKilled（Exit 137）', '超過 limits.memory 或節點記憶體耗盡', 'kubectl top pod --containers', '檢查 JVM/Node 記憶體參數與是否 Memory Leak'],
        ['Pending', '資源不足、Taint/Affinity 不合、PVC 未綁定', 'kubectl describe pod <pod>', '看底部 Events 的 FailedScheduling 具體節點淘汰原因'],
        ['ImagePullBackOff', 'Tag 拼錯、私有倉缺 imagePullSecrets、網路逾時', 'kubectl describe pod <pod>', '確認 Secret 在同 Namespace 且無拼字或憑證過期'],
        ['Service 連不到 Pod', 'Endpoints 為空、Selector/Port 錯、Readiness 失敗', 'kubectl get endpoints <svc>', '確認 Pod READY (1/1)、targetPort 與 NetworkPolicy'],
        ['卡在 Terminating', 'Finalizer 未清除、所在 Node NotReady、卸載失敗', 'kubectl get pod <pod> -o jsonpath="{.metadata.finalizers}"', '先確認 Node 健康；StatefulSet 切忌盲目 --force'],
        ['Node NotReady', 'kubelet/containerd 掛掉、磁碟滿 DiskPressure、CNI 錯', 'kubectl describe node <node>', '登入節點跑 df -h 與 journalctl -u kubelet -n 100'],
        ['Ingress 502 / 504', '後端提前斷開（缺 preStop）、後端慢查詢超時', 'kubectl logs -n ingress-nginx -l app.kubernetes.io/component=controller', '區分 no live upstreams / connection refused / timed out']
      ]
    }
  ];
})(window);
