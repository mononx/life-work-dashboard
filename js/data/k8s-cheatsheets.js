/* ==========================================================================
   Kubernetes Reference Data:
   - Core Features (核心功能)
   - Architecture Components (Control Plane / Worker Node / Add-ons)
   - Common kubectl Commands Guide (常用指令說明，附分類與一鍵複製)
   - 6 High-Frequency Comparison Cheat Sheets (高頻對照總表)
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  LWD.K8S_FEATURES = [
    {
      title: '自我修復（Self-Healing）',
      badge: '高可用',
      desc: '容器崩潰自動重啟、節點故障自動於健康節點重建 Pod、未通過 Readiness Probe 自動停止導入流量。',
      objects: 'ReplicaSet / kubelet / Probes'
    },
    {
      title: '服務發現與負載平衡',
      badge: '網路',
      desc: '透過 Service 提供穩定虛擬 IP 與內部 DNS 名稱，自動將流量分攤至多個 Ready Pod，不需硬編碼 Pod IP。',
      objects: 'Service / CoreDNS / Ingress'
    },
    {
      title: '自動化發布與秒級回滾',
      badge: '交付',
      desc: '支援滾動更新（RollingUpdate）逐步替換舊版本達成零中斷上線，異常時可一鍵回滾至任意歷史版本。',
      objects: 'Deployment / ReplicaSet'
    },
    {
      title: '自動水平／垂直擴縮容',
      badge: '彈性',
      desc: '依 CPU、記憶體或自訂指標自動增減 Pod 副本數（HPA），搭配節點自動擴容（Cluster Autoscaler）因應流量尖峰。',
      objects: 'HPA / Metrics Server'
    },
    {
      title: '儲存編排（Storage Orchestration）',
      badge: '儲存',
      desc: '透過 CSI 標準統一掛載本機磁碟、雲端塊儲存（EBS/PD）或網路檔案系統（NFS/EFS），支援動態佈建與持久化。',
      objects: 'PV / PVC / StorageClass'
    },
    {
      title: '設定與密鑰解耦管理',
      badge: '設定安全',
      desc: '將設定檔與敏感憑證抽離容器鏡像，可依環境（Dev/Prod）動態注入並配合 RBAC 與 NetworkPolicy 實施權限與網路隔離。',
      objects: 'ConfigMap / Secret / RBAC'
    }
  ];

  LWD.K8S_COMPONENTS = {
    flow: [
      '1. kubectl apply 送出 YAML',
      '2. kube-apiserver 驗證授權並寫入 etcd',
      '3. Controller Manager 建立 ReplicaSet 與 Pod',
      '4. kube-scheduler 篩選打分並綁定目標 Node',
      '5. 節點 kubelet 呼叫 containerd 啟動容器，CNI 配發 IP，kube-proxy 更新 Service 規則'
    ],
    groups: [
      {
        id: 'control-plane',
        title: 'Control Plane（控制平面 — 叢集大腦）',
        badge: 'Master / 管理層',
        items: [
          {
            name: 'kube-apiserver',
            role: '唯一入口與狀態匯流排',
            desc: '對外提供 RESTful API（kubectl 與所有內部元件都只跟它溝通），負責認證（AuthN）、授權（AuthZ / RBAC）與准入控制（Admission Webhook），是唯一直接讀寫 etcd 的元件。'
          },
          {
            name: 'etcd',
            role: '分散式鍵值資料庫',
            desc: '基於 Raft 演算法的高可用 KV 儲存，保存叢集內所有物件定義與期望狀態。生產環境必須定期做 Snapshot 備份並開啟 Encryption at Rest。'
          },
          {
            name: 'kube-scheduler',
            role: 'Pod 排程決策引擎',
            desc: '監聽尚未分配節點的 Pending Pod，依資源 requests、Taint/Toleration、NodeAffinity、PodAntiAffinity 進行「過濾（Filter）」與「評分（Score）」，挑出最佳節點。'
          },
          {
            name: 'kube-controller-manager',
            role: '期望狀態調諧迴圈',
            desc: '內含 Node、Deployment、ReplicaSet、Endpoints、Job、ServiceAccount 等多個控制器，不斷比對「實際狀態」與「期望狀態」，有落差就自動修復。'
          },
          {
            name: 'cloud-controller-manager',
            role: '雲端廠商整合層',
            desc: '將叢集與 AWS / GCP / Azure 等底層雲端 API 解耦，負責建立 LoadBalancer、同步雲端節點狀態與路由表（自建機房可省略）。'
          }
        ]
      },
      {
        id: 'worker-node',
        title: 'Worker Node（工作節點 — 實際運行容器）',
        badge: 'Node / 執行層',
        items: [
          {
            name: 'kubelet',
            role: '節點核心代理程式',
            desc: '跑在每台節點的系統服務（systemd），負責註冊節點與心跳回報、監聽指派給本機的 PodSpec、呼叫 Container Runtime 啟停容器、執行 Probes 健康檢查與掛載 Volume。'
          },
          {
            name: 'kube-proxy',
            role: 'Service 網路轉發代理',
            desc: '在每個節點維護 iptables 或 IPVS 規則（或由 Cilium eBPF 取代），將打向 Service ClusterIP / NodePort 的流量負載平衡轉發至後端 Ready Pod。'
          },
          {
            name: 'Container Runtime',
            role: '容器執行環境（containerd / CRI-O）',
            desc: '遵循 CRI（Container Runtime Interface）標準，負責從 Registry 拉取容器鏡像、建立 Linux Namespace / cgroups 隔離並實際啟動容器進程。'
          }
        ]
      },
      {
        id: 'addons',
        title: '核心附加組件（Cluster Add-ons — 生產必備）',
        badge: '擴充生態',
        items: [
          {
            name: 'CoreDNS',
            role: '叢集內部 DNS 伺服器',
            desc: '負責把 Service 與 Headless Pod 名稱解析成 IP（格式：<svc>.<ns>.svc.cluster.local），並將外部域名轉發至上游 DNS。'
          },
          {
            name: 'CNI 網路外掛（Calico / Cilium / Flannel）',
            role: 'Pod 跨節點連通與網路隔離',
            desc: '負責為每個 Pod 分配獨立 IP、建立跨節點 Overlay/BGP 路由，以及實際落地執行 NetworkPolicy 防火牆規則。'
          },
          {
            name: 'Metrics Server',
            role: '即時資源指標收集器',
            desc: '從各節點 kubelet 彙整 CPU 與 Memory 用量，是執行 kubectl top 與 HPA 自動水平擴縮容的必要前提。'
          },
          {
            name: 'Ingress Controller（NGINX / Traefik / ALB）',
            role: 'L7 HTTP/HTTPS 入口控制器',
            desc: '監聽 Ingress / Gateway 規則並即時轉為反向代理設定，處理網域分流、Path 路由與 TLS 憑證終止。'
          }
        ]
      }
    ]
  };

  LWD.K8S_COMMAND_GROUPS = [
    { id: 'all', label: '全部指令' },
    { id: 'inspect', label: '查詢與檢視' },
    { id: 'debug', label: '日誌與除錯' },
    { id: 'deploy', label: '部署與回滾' },
    { id: 'node', label: '節點與維運' },
    { id: 'config', label: '設定・權限・Context' }
  ];

  LWD.K8S_COMMANDS = [
    // 查詢與檢視 (inspect)
    { group: 'inspect', cmd: 'kubectl get pods -n <ns> -o wide', desc: '列出指定 Namespace 的 Pod，並顯示所在 Node、Pod IP 與重啟次數。' },
    { group: 'inspect', cmd: 'kubectl get all -A', desc: '一次檢視全叢集（所有 Namespace）的 Pod、Service、Deployment、ReplicaSet 等資源。' },
    { group: 'inspect', cmd: 'kubectl describe pod <pod> -n <ns>', desc: '檢視 Pod 完整規格、掛載、Probe、上次退出碼及底部 Events（排查 Pending / Crash 第一步）。' },
    { group: 'inspect', cmd: 'kubectl get events -n <ns> --sort-by=".lastTimestamp"', desc: '依最新時間排序查看叢集事件流，快速定位排程失敗、拉圖失敗、OOM 或驅逐紀錄。' },
    { group: 'inspect', cmd: 'kubectl get svc,endpoints,ingress -n <ns>', desc: '一次核對 Service、實際後端 Endpoints IP 與 Ingress 路由是否串接正常。' },
    { group: 'inspect', cmd: 'kubectl get pod <pod> -n <ns> -o yaml', desc: '匯出資源完整即時 YAML（可確認預設注入的欄位、Finalizers、環境變數與實際狀態）。' },
    { group: 'inspect', cmd: 'kubectl get pods -n <ns> -l app=<name> --show-labels', desc: '依 Label Selector 篩選特定應用 Pod 並顯示全部標籤，排查 Service Selector 對應必用。' },
    { group: 'inspect', cmd: 'kubectl api-resources', desc: '查詢叢集支援的所有資源簡寫（如 po / svc / ing / deploy / sts / cm / sc）與是否屬 Namespaced。' },

    // 日誌與除錯 (debug)
    { group: 'debug', cmd: 'kubectl logs -f --tail=100 <pod> -n <ns>', desc: '即時串流追蹤 Pod 最近 100 行日誌（多容器 Pod 需加上 -c <container>）。' },
    { group: 'debug', cmd: 'kubectl logs <pod> -n <ns> --previous', desc: '查看「上一次已崩潰容器」的標準輸出日誌，排查 CrashLoopBackOff 最關鍵指令！' },
    { group: 'debug', cmd: 'kubectl logs -l app=<name> -n <ns> --tail=50 --prefix', desc: '一次聚合查看同一個 Label 下所有副本 Pod 的日誌，並標註來源 Pod 名稱。' },
    { group: 'debug', cmd: 'kubectl exec -it <pod> -n <ns> -- /bin/sh', desc: '進入運行中的容器互動式 Shell（若無 bash 改用 sh）檢查設定檔、環境變數或本地埠。' },
    { group: 'debug', cmd: 'kubectl debug -it <pod> -n <ns> --image=nicolaka/netshoot --target=<container>', desc: '針對無 Shell 的 Distroless/極簡鏡像附加臨時除錯容器，共享網路與進程空間做 curl/tcpdump。' },
    { group: 'debug', cmd: 'kubectl run tmp-net --rm -it --image=nicolaka/netshoot -n <ns> -- bash', desc: '啟動一次性網路除錯 Pod（退出自動刪除），用來測 CoreDNS、curl Service IP 與連通性。' },
    { group: 'debug', cmd: 'kubectl port-forward svc/<svc> 8080:80 -n <ns>', desc: '將叢集內 Service（或 Pod）埠口安全轉發到本機 localhost:8080，免開公網即可本地測試。' },
    { group: 'debug', cmd: 'kubectl cp <ns>/<pod>:/path/in/pod ./local-file', desc: '從容器內複製檔案（如 Heap Dump、日誌）回本機分析，反向亦可上傳檔案。' },

    // 部署與回滾 (deploy)
    { group: 'deploy', cmd: 'kubectl apply -f <file_or_dir.yaml>', desc: '以宣告式套用 YAML 建立或更新資源（比 create 更適合日常 GitOps / CI 部署）。' },
    { group: 'deploy', cmd: 'kubectl diff -f <file.yaml>', desc: '正式套用前預覽本地 YAML 與叢集線上實際狀態的差異（Dry-run 比對防誤改）。' },
    { group: 'deploy', cmd: 'kubectl rollout status deployment/<name> -n <ns>', desc: '即時監看 Deployment 滾動更新進度直到完成或逾時失敗。' },
    { group: 'deploy', cmd: 'kubectl rollout history deployment/<name> -n <ns>', desc: '查詢 Deployment 歷史發布版本（Revision）清單。' },
    { group: 'deploy', cmd: 'kubectl rollout undo deployment/<name> -n <ns>', desc: '新版本上線異常時，一鍵秒速回滾至上一個穩定版本（可加 --to-revision=N 指定版號）。' },
    { group: 'deploy', cmd: 'kubectl rollout restart deployment/<name> -n <ns>', desc: '觸發無中斷滾動重啟所有 Pod（更新 ConfigMap/Secret 後強制重新載入常用）。' },
    { group: 'deploy', cmd: 'kubectl scale deployment/<name> --replicas=3 -n <ns>', desc: '手動快速調整 Deployment / StatefulSet 的 Pod 副本數量。' },
    { group: 'deploy', cmd: 'kubectl apply -f <file.yaml> --dry-run=client -o yaml', desc: '純本機語法檢查與輸出預覽，不實際修改線上叢集。' },

    // 節點與維運 (node)
    { group: 'node', cmd: 'kubectl top nodes && kubectl top pods -n <ns> --containers', desc: '查看各節點與容器的即時 CPU／Memory 用量（需叢集安裝 Metrics Server）。' },
    { group: 'node', cmd: 'kubectl describe node <node>', desc: '檢查節點 Conditions（DiskPressure / MemoryPressure / Ready）、Taints 與已分配資源比例。' },
    { group: 'node', cmd: 'kubectl cordon <node>', desc: '將節點標記為 SchedulingDisabled，阻止新 Pod 排入（既有 Pod 不受影響），維護前第一步。' },
    { group: 'node', cmd: 'kubectl drain <node> --ignore-daemonsets --delete-emptydir-data', desc: '安全驅逐節點上所有工作負載 Pod（遵循 PDB）以進行節點升級或重開機。' },
    { group: 'node', cmd: 'kubectl uncordon <node>', desc: '節點維護完成後恢復可排程狀態，重新允許新 Pod 調度進來。' },
    { group: 'node', cmd: 'kubectl taint nodes <node> key=value:NoSchedule', desc: '為節點加上污點（結尾加 - 號如 key=value:NoSchedule- 即可移除污點）。' },
    { group: 'node', cmd: 'kubectl delete pods -n <ns> --field-selector=status.phase=Failed', desc: '批次清理殘留的 Evicted / Failed 失敗狀態 Pod 紀錄，保持列表整潔。' },

    // 設定・權限・Context (config)
    { group: 'config', cmd: 'kubectl config get-contexts', desc: '列出 ~/.kube/config 內所有叢集 Context，確認目前星號 (*) 指向的環境（防止誤操作 Prod！）。' },
    { group: 'config', cmd: 'kubectl config use-context <context-name>', desc: '切換目前操作的目標 Kubernetes 叢集（例如 dev / staging / prod）。' },
    { group: 'config', cmd: 'kubectl config set-context --current --namespace=<ns>', desc: '設定目前 Context 的預設 Namespace，之後操作不必每次都打 -n <ns>。' },
    { group: 'config', cmd: 'kubectl auth can-i delete pods -n <ns> --as=system:serviceaccount:<sa-ns>:<sa>', desc: '不實際執行動作，直接模擬驗證某 ServiceAccount 或使用者是否擁有特定 RBAC 權限。' },
    { group: 'config', cmd: 'kubectl create secret generic <name> --from-literal=KEY=VALUE -n <ns>', desc: '快速建立一般 Secret 物件（或改用 --from-file= 匯入憑證檔）。' },
    { group: 'config', cmd: 'kubectl get secret <name> -n <ns> -o jsonpath="{.data.<key>}" | base64 -d', desc: '快速取出並 Base64 解碼 Secret 內的指定欄位值進行核對。' }
  ];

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
