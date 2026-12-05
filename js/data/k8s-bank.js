/* ==========================================================================
   Kubernetes Knowledge & Real-World Troubleshooting Question Bank
   26 Production-Grade Cards: Definitions, Architecture, Networking, Storage & Runbooks
   ========================================================================== */

(function (global) {
  'use strict';

  const LWD = (global.LWD = global.LWD || {});

  LWD.K8S_CATEGORIES = [
    { id: 'all', label: '全部分類' },
    { id: 'troubleshooting', label: '故障排查實戰' },
    { id: 'core', label: '核心架構與定義' },
    { id: 'networking', label: '網路與流量' },
    { id: 'storage_rbac', label: '儲存與安全 RBAC' }
  ];

  LWD.K8S_BANK = [
    // ==================== 故障排查實戰 (Troubleshooting) ====================
    {
      id: 'k8s_ts_crashloop',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: 'Pod 出現 CrashLoopBackOff',
      question: '線上一個 Pod 反覆重啟並顯示 CrashLoopBackOff，在確認事件後，哪一個指令最能直接看到「上一次崩潰容器」的錯誤日誌？',
      options: [
        'kubectl logs <pod> -n <ns> --previous',
        'kubectl get events --all-namespaces',
        'kubectl top pod <pod> -n <ns>',
        'kubectl exec -it <pod> -- dmesg'
      ],
      answerIndex: 0,
      definition: 'CrashLoopBackOff 代表容器啟動後不久便異常退出，kubelet 依指數退避（10s、20s、40s... 上限 5m）反覆嘗試重啟。它本身是「狀態結果」，不是根因。',
      steps: [
        '查看 Pod 詳細狀態與上次退出碼（Exit Code）及 Reason（如 OOMKilled / Error）：kubectl describe pod <pod> -n <ns>',
        '讀取上一次崩潰容器的完整日誌（關鍵）：kubectl logs <pod> -n <ns> --previous（多容器加 -c <container>）',
        '根據 Exit Code 定位方向：Exit 137 多為 OOMKilled；Exit 1/2 多為程式例外、環境變數缺失或設定檔掛載錯誤；Exit 126/127 為指令權限或找不到執行檔。',
        '檢查 Liveness Probe 是否超時過短或健康檢查路徑錯誤，導致應用還沒啟動完就被 kubelet 殺掉（可改加 Startup Probe）。',
        '若容器秒退無法 exec，可用 kubectl debug 附加臨時容器，或覆蓋 command 為 sleep 3600 進入除錯。'
      ],
      commands: [
        'kubectl describe pod <pod> -n <ns>',
        'kubectl logs <pod> -n <ns> --previous -c <container>',
        'kubectl get pod <pod> -n <ns> -o jsonpath="{.status.containerStatuses[*].lastState}"'
      ]
    },
    {
      id: 'k8s_ts_oomkilled',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: 'Pod 遭遇 OOMKilled（Exit Code 137）',
      question: '查看 Pod Last State 顯示 Reason: OOMKilled、Exit Code: 137，這代表發生了什麼事？',
      options: [
        '容器記憶體使用量超過 cgroup 上限（limits.memory）或節點記憶體耗盡，被 Linux Kernel OOM Killer 強制發送 SIGKILL 終止',
        '容器 CPU 使用率達到 limits.cpu 遭到 Kernel 強制殺死',
        'Readiness Probe 連續失敗 3 次導致容器退出',
        '鏡像層解壓縮時節點磁碟空間不足'
      ],
      answerIndex: 0,
      definition: 'Exit Code 137 = 128 + 9（SIGKILL）。K8s 中 CPU 超過 limit 只會被限流（Throttling），但記憶體超過 limits.memory 就會立即觸發 OOMKilled。',
      steps: [
        '確認是容器自身超限還是節點記憶體不足：kubectl describe pod <pod> 與 kubectl describe node <node> 檢查 MemoryPressure。',
        '觀察平時與峰值記憶體用量：kubectl top pod <pod> -n <ns> --containers（或查看 Prometheus/Grafana container_memory_working_set_bytes）。',
        '確認語言執行環境是否感知容器限制：例如 JVM 設定 -XX:MaxRAMPercentage=75.0、Node.js 設定 --max-old-space-size，避免誤讀宿主機總記憶體。',
        '檢查應用程式是否有 Memory Leak（抓取 Heap Dump / pprof 分析）或大批次資料未分頁載入。',
        '依實際 working set 峰值合理上調 limits.memory（並讓 requests 接近實際水位，降低被節點驅逐風險）。'
      ],
      commands: [
        'kubectl describe pod <pod> -n <ns> | grep -A 8 "Last State"',
        'kubectl top pod -n <ns> --containers --sort-by=memory',
        'kubectl get events -n <ns> --field-selector reason=OOMKilling'
      ]
    },
    {
      id: 'k8s_ts_pending',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: 'Pod 長時間卡在 Pending 狀態',
      question: '新部署的 Pod 一直維持 Pending 狀態且 NODE 欄位為 <none>，最有效率的第一步排查指令是什麼？',
      options: [
        'kubectl describe pod <pod> -n <ns>，重點查看底部的 Events（FailedScheduling 原因）',
        'kubectl logs <pod> -n <ns> 查看應用程式錯誤',
        'kubectl exec -it <pod> -- sh 進入容器排查',
        '重啟 kube-proxy DaemonSet'
      ],
      answerIndex: 0,
      definition: 'Pending 代表 Pod 已被 API Server 接收，但 kube-scheduler 尚未找到合適的節點調度，或正在等待前置資源（例如 PVC 綁定）。此時容器尚未建立，kubectl logs 不會有輸出。',
      steps: [
        '執行 kubectl describe pod <pod> -n <ns>，檢視 Events 中的 FailedScheduling 明確訊息（例如 0/5 nodes are available: 3 Insufficient cpu, 2 node(s) had untolerated taint）。',
        '若為資源不足（Insufficient cpu/memory）：用 kubectl describe node 檢查各節點 Allocated resources，評估降低 requests、擴容節點或清理閒置 Pod。',
        '若為排程限制：比對 Pod 的 nodeSelector / affinity / topologySpreadConstraints / tolerations 與節點實際 Labels / Taints。',
        '若訊息提到 unbound immediate PersistentVolumeClaims：轉查 kubectl get pvc 與 kubectl describe pvc。',
        '若 Events 完全空白：檢查 kube-scheduler 本身是否正常運作（kubectl get pods -n kube-system）。'
      ],
      commands: [
        'kubectl describe pod <pod> -n <ns>',
        'kubectl get nodes --show-labels',
        'kubectl describe nodes | grep -A 6 "Allocated resources"'
      ]
    },
    {
      id: 'k8s_ts_imagepull',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: 'Pod 出現 ImagePullBackOff / ErrImagePull',
      question: '使用私有 Container Registry（如 ECR/GCR/Harbor）時出現 ImagePullBackOff，以下哪一項最常被遺漏或設錯？',
      options: [
        '未在該 Namespace 建立 docker-registry 型別的 Secret 並掛載於 Pod/ServiceAccount 的 imagePullSecrets（或鏡像名稱/Tag 拼錯）',
        '未設定 Service 的 targetPort',
        '未開啟 Pod 的 privileged 安全權限',
        '未在 Deployment 設定 strategy.type=Recreate'
      ],
      answerIndex: 0,
      definition: 'ErrImagePull 是拉取鏡像失敗的當下錯誤，ImagePullBackOff 則是 kubelet 多次拉取失敗後的退避狀態。',
      steps: [
        '執行 kubectl describe pod <pod> -n <ns>，從 Failed 事件確認精準原因：manifest unknown（Tag 不存在）、unauthorized（認證失敗）或 timeout（網路/防火牆）。',
        '核對鏡像完整路徑與 Tag（避免誤用不存在的 latest 或私倉 URL 拼寫錯誤）。',
        '確認 imagePullSecrets 是否存在於「同一個 Namespace」且內容有效（kubectl get secret <name> -n <ns>）。',
        '若為連線逾時或 TLS 錯誤：檢查節點是否能連到 Registry、公司 Proxy 設定、自簽憑證或 Docker Hub Rate Limit。',
        '在目標節點用 crictl pull <image> 直接驗證 containerd 拉取行為。'
      ],
      commands: [
        'kubectl describe pod <pod> -n <ns> | grep -A 10 Events',
        'kubectl get secret -n <ns>',
        'kubectl create secret docker-registry regcred --docker-server=<url> --docker-username=<user> --docker-password=<pass> -n <ns>'
      ]
    },
    {
      id: 'k8s_ts_service_unreachable',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: 'Service 無法連線到後端 Pod',
      question: '應用程式 Pod 顯示 Running，但透過 Service ClusterIP 呼叫卻連線失敗或無回應，首要確認哪一項資源是否有後端 IP？',
      options: [
        'kubectl get endpoints / endpointslice <svc> -n <ns>，確認後端 Pod IP 是否已註冊',
        'kubectl get configmap -n <ns>',
        'kubectl get pv 檢查儲存卷狀態',
        'kubectl rollout history deployment/<name>'
      ],
      answerIndex: 0,
      definition: 'Service 透過 Label Selector 篩選「狀態為 Ready 的 Pod」來自動維護 Endpoints / EndpointSlice。若 Endpoints 為空，流量必然失敗。',
      steps: [
        '檢查 Endpoints / EndpointSlice：kubectl get endpoints <svc> -n <ns>（或 get endpointslice）。',
        '若 Endpoints 為空：1) 比對 Service selector 與 Pod labels 是否完全一致；2) 檢查 Pod 是否 READY（例如 0/1 代表 Readiness Probe 失敗，K8s 會自動將它摘除出 Endpoints）。',
        '若 Endpoints 有 IP 仍不通：核對 Service 的 port 與 targetPort 是否匹配容器實際監聽的 port（以及容器是否只綁定了 127.0.0.1 而非 0.0.0.0）。',
        '用臨時測試 Pod 直接 curl Pod IP 與 Service IP，隔離「容器本身」與「Service/kube-proxy」問題。',
        '最後檢查該 Namespace 是否有 NetworkPolicy 阻擋 Ingress/Egress 流量。'
      ],
      commands: [
        'kubectl get svc,endpoints,pod -n <ns> --show-labels',
        'kubectl describe svc <svc> -n <ns>',
        'kubectl run netshoot --rm -it --image=nicolaka/netshoot -- curl -v http://<svc>.<ns>.svc.cluster.local:<port>'
      ]
    },
    {
      id: 'k8s_ts_terminating',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: 'Pod 或 Namespace 卡在 Terminating 刪不掉',
      question: '執行 kubectl delete pod 後，該 Pod 長時間停在 Terminating 狀態，以下哪一個最常見於導致資源無法完成刪除？',
      options: [
        '物件 metadata.finalizers 殘留未清空、容器忽略 SIGTERM 且寬限期很長，或所在 Node 失聯（NotReady）',
        'Pod 的 replicas 數量大於 1',
        'Service 尚未先被刪除',
        'ConfigMap 仍被其他 Pod 引用'
      ],
      answerIndex: 0,
      definition: 'K8s 刪除資源時會先寫入 deletionTimestamp，必須等所有 Finalizers 被對應控制器移除，且所在節點 kubelet 回報容器已停止，物件才會真正從 etcd 移除。',
      steps: [
        '先檢查所在 Node 是否處於 NotReady（節點失聯時 kubelet 無法回報容器停止）：kubectl get pod <pod> -o wide 與 kubectl get nodes。',
        '檢查 Pod 是否含有殘留 Finalizers：kubectl get pod <pod> -n <ns> -o jsonpath="{.metadata.finalizers}"。',
        '檢視 describe pod Events，確認是否卡在卸載 Volume（FailedUnmount）或 preStop Hook 卡死。',
        '確認無資料損壞風險且確實需要強制清除時，才使用 --grace-period=0 --force（注意：StatefulSet Pod 強制刪除可能造成腦裂，務必先確認舊節點已斷電或隔離！）。',
        '若是 Finalizer 控制器已不存在導致卡死，可用 kubectl patch 移除 finalizers。'
      ],
      commands: [
        'kubectl get pod <pod> -n <ns> -o jsonpath="{.metadata.finalizers}"',
        'kubectl describe pod <pod> -n <ns>',
        'kubectl patch pod <pod> -n <ns> -p \'{"metadata":{"finalizers":null}}\' --type=merge'
      ]
    },
    {
      id: 'k8s_ts_node_notready',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: 'Worker Node 狀態變成 NotReady',
      question: '監控告警某台 Worker Node 變成 NotReady，查看 kubectl describe node 後，若要進一步看節點上最關鍵的系統日誌，應登入節點檢查什麼？',
      options: [
        '檢查 kubelet 與 containerd 服務狀態及日誌（systemctl status kubelet / journalctl -u kubelet）與磁碟/記憶體空間',
        '只需重啟該節點上的業務 Pod',
        '修改 etcd 的快照頻率',
        '刪除並重建 Ingress 物件'
      ],
      answerIndex: 0,
      definition: 'Node NotReady 表示 Control Plane 超過寬限時間（預設 node-monitor-grace-period=40s）未收到該節點 kubelet 心跳，或 kubelet 回報容器執行環境/網路外掛異常。',
      steps: [
        '執行 kubectl describe node <node>，檢查 Conditions（Ready、MemoryPressure、DiskPressure、PIDPressure、NetworkUnavailable）的 Reason 與 Message。',
        '確認是否為節點資源耗盡：登入節點跑 df -h（磁碟滿會觸發 DiskPressure）、free -m、top 與 dmesg -T。',
        '檢查 kubelet 與容器執行環境狀態：systemctl status kubelet containerd，並用 journalctl -u kubelet -n 100 --no-pager 查錯誤（如憑證過期、CNI 初始化失敗、無法連 API Server）。',
        '檢查該節點上的 CNI DaemonSet（如 Calico/Cilium/Flannel）與 kube-proxy Pod 是否健康。',
        '若需維護該節點，先執行 kubectl cordon <node> 阻止新排程，再視情況 kubectl drain <node> --ignore-daemonsets --delete-emptydir-data。'
      ],
      commands: [
        'kubectl describe node <node>',
        'journalctl -u kubelet -n 100 --no-pager',
        'kubectl cordon <node> && kubectl drain <node> --ignore-daemonsets --delete-emptydir-data'
      ]
    },
    {
      id: 'k8s_ts_pvc_pending',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: 'PVC 卡在 Pending 無法綁定 PV',
      question: '某 PVC 建立後一直維持 Pending，且 StorageClass 的 volumeBindingMode 設為 WaitForFirstConsumer，以下哪個說法正確？',
      options: [
        '這是正常延遲綁定機制：必須等實際掛載該 PVC 的 Pod 被排程器選中目標節點後，才會建立並綁定 PV（確保與節點同一可用區 AZ）',
        '代表叢集內的 StorageClass 設定損毀，必須立即改回 Immediate',
        '代表 PV 已經被其他 Namespace 搶走',
        '代表該 PVC 的容量超過 100Gi 限制'
      ],
      answerIndex: 0,
      definition: 'PVC Pending 可能是正常的 WaitForFirstConsumer 延遲綁定，也可能是 Provisioner 異常、AccessMode 不匹配、容量不足或雲端配額上限。',
      steps: [
        '先看 PVC 事件：kubectl describe pvc <pvc> -n <ns>，確認是等待第一個消費者（WaitForFirstConsumer）還是 ProvisioningFailed 錯誤。',
        '檢查指定 StorageClass 是否存在（kubectl get sc）以及預設 StorageClass 是否正確標記。',
        '若為動態佈建（CSI）失敗：查看對應 CSI Controller Pod 日誌（如 ebs-csi-controller / nfs-provisioner）。',
        '若為靜態 PV：核對 PV 與 PVC 的 storageClassName、accessModes（如 RWO vs RWX）及容量（PV 需大於等於 PVC）。',
        '檢查雲端帳號磁碟配額（Quota）或 IAM 權限是否不足。'
      ],
      commands: [
        'kubectl describe pvc <pvc> -n <ns>',
        'kubectl get pv,pvc,sc -A',
        'kubectl logs -n kube-system -l app=ebs-csi-controller -c csi-provisioner --tail=50'
      ]
    },
    {
      id: 'k8s_ts_ingress_502_504',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: 'Ingress 回傳 502 Bad Gateway / 504 Timeout',
      question: '透過 Nginx Ingress 存取服務時頻繁出現 502 Bad Gateway，以下哪一組排查順序最合理？',
      options: [
        '查 Ingress Controller 日誌與設定 → 核對 Service Endpoints 與 Port → 驗證後端 Pod 健康度與 Keep-Alive/連線逾時設定',
        '直接刪除整個 Namespace 重新部署',
        '把 Service 類型從 ClusterIP 改成 LoadBalancer 即可解決 502',
        '調大 CoreDNS 的副本數'
      ],
      answerIndex: 0,
      definition: '502 代表 Ingress（反向代理）連不到後端或後端提前斷開（upstream prematurely closed connection）；504 代表後端處理時間超過 proxy-read-timeout。',
      steps: [
        '查看 Ingress Controller Pod 日誌（如 ingress-nginx-controller），精準區分是 connection refused、no live upstreams 還是 upstream timed out。',
        '執行 kubectl describe ingress <name> -n <ns>，確認 Host、Path、Backend Service Name 與 Port 全部正確。',
        '確認該 Service 的 Endpoints 非空且後端 Pod 均為 Running/Ready。',
        '針對 502：檢查後端程式 Keep-Alive timeout 是否短於 Ingress，或 Pod 滾動更新時未做優雅下線（建議加上 preStop sleep 5）。',
        '針對 504：檢查後端慢查詢／效能瓶頸，必要時調整 proxy-read-timeout / proxy-send-timeout annotation。'
      ],
      commands: [
        'kubectl describe ingress <ing> -n <ns>',
        'kubectl logs -n ingress-nginx -l app.kubernetes.io/component=controller --tail=100',
        'kubectl get endpoints <svc> -n <ns>'
      ]
    },
    {
      id: 'k8s_ts_dns',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: 'Pod 內 DNS 解析失敗或極慢',
      question: 'Pod 內呼叫其他 Service 域名失敗，若要排查叢集內 DNS 問題，應先檢查哪個元件與容器內的哪個設定檔？',
      options: [
        '檢查 kube-system 中的 CoreDNS Pod/Service/Logs，以及問題 Pod 內的 /etc/resolv.conf',
        '檢查 kube-scheduler 的啟動參數與 /etc/hosts',
        '檢查 etcd 磁碟 IOPS 與 /etc/fstab',
        '檢查 Ingress 的 TLS Secret'
      ],
      answerIndex: 0,
      definition: 'K8s 預設由 CoreDNS 提供叢集內部服務發現與外部域名轉發，kubelet 會將 kube-dns Service IP 寫入每個 Pod 的 /etc/resolv.conf。',
      steps: [
        '檢查 CoreDNS Pod 是否健康以及日誌有無錯誤：kubectl get pods,svc -n kube-system -l k8s-app=kube-dns。',
        '在測試 Pod 內檢視 cat /etc/resolv.conf（確認 nameserver 指向 kube-dns ClusterIP，留意 ndots:5 設定）。',
        '分別測試內部與外部域名解析：nslookup kubernetes.default.svc.cluster.local 與 nslookup google.com，區分是內部解析還是上游轉發（forward）問題。',
        '檢查是否有 NetworkPolicy 阻擋了該 Pod 往 kube-system UDP/TCP 53 Port 的 Egress 流量。',
        '若解析「變慢」而非全掛：檢查是否因 ndots:5 導致外部域名每次多查 4 次 search domain，或節點 conntrack 表滿。'
      ],
      commands: [
        'kubectl get pods,svc,ep -n kube-system -l k8s-app=kube-dns',
        'kubectl logs -n kube-system -l k8s-app=kube-dns --tail=80',
        'kubectl run dnsutils --rm -it --image=registry.k8s.io/e2e-test-images/jessie-dnsutils:1.3 -- nslookup kubernetes.default'
      ]
    },

    // ==================== 核心架構與定義 (Core & Definitions) ====================
    {
      id: 'k8s_core_components',
      category: 'core',
      difficulty: '基礎',
      title: 'Control Plane 與 Worker Node 核心元件職責',
      question: '在 Kubernetes 架構中，唯一直接讀寫 etcd 的元件是哪一個？',
      options: [
        'kube-apiserver',
        'kube-scheduler',
        'kubelet',
        'kube-controller-manager'
      ],
      answerIndex: 0,
      definition: 'Control Plane 包含 kube-apiserver（唯一入口與狀態匯流排）、etcd（分散式 KV 資料庫）、kube-scheduler（排程決策）與 kube-controller-manager（維持期望狀態）；Worker Node 包含 kubelet（節點代理管理 Pod 生命週期）、kube-proxy（維護 Service 網路規則）與 Container Runtime（containerd）。',
      steps: [
        '所有元件與 kubectl 都透過 kube-apiserver 溝通（經過 AuthN、AuthZ、Admission Control 後才寫入 etcd）。',
        '建立 Deployment 時：Controller Manager 建立 ReplicaSet 與 Pod 物件 → Scheduler 監聽到未排程 Pod 並綁定 Node → 目標節點 kubelet 拉起容器。',
        '故障排查口訣：物件建不出來查 apiserver/RBAC/Webhook；排程不動查 scheduler；容器起不來查目標節點 kubelet/runtime。'
      ],
      commands: [
        'kubectl get pods -n kube-system',
        'kubectl get --raw="/readyz?verbose"'
      ]
    },
    {
      id: 'k8s_core_workloads',
      category: 'core',
      difficulty: '基礎',
      title: 'Deployment vs StatefulSet vs DaemonSet',
      question: '部署需要「穩定唯一網路名稱（如 db-0, db-1）、有序啟停與各自獨立持久化儲存」的資料庫叢集，最適合哪種 Workload？',
      options: [
        'StatefulSet',
        'Deployment',
        'DaemonSet',
        'Job'
      ],
      answerIndex: 0,
      definition: 'Deployment 適合無狀態（Stateless）服務，Pod 名稱隨機且可互換；StatefulSet 適合有狀態（Stateful）服務（搭配 Headless Service 提供固定 DNS 與獨立 volumeClaimTemplates）；DaemonSet 確保每個（或指定）節點各跑一個 Pod（適合日誌收集 FluentBit、監控 Node Exporter、CNI）。',
      steps: [
        '無狀態 API／Web 前端 → Deployment（支援快速水平擴縮、RollingUpdate 與一鍵 Rollback）。',
        '資料庫、Kafka、ZooKeeper、Redis Cluster → StatefulSet（固定編號 0, 1, 2 與各自 PVC）。',
        '節點級代理程式（監控、日誌、安全掃描）→ DaemonSet。',
        '一次性任務 / 排程批次 → Job / CronJob。'
      ],
      commands: [
        'kubectl get deploy,sts,ds -n <ns>',
        'kubectl rollout status deployment/<name> -n <ns>'
      ]
    },
    {
      id: 'k8s_core_probes',
      category: 'core',
      difficulty: '基礎',
      title: 'Liveness / Readiness / Startup Probe 核心差異',
      question: '當 Pod 的 Readiness Probe 檢查失敗，但 Liveness Probe 仍然正常時，Kubernetes 會採取什麼動作？',
      options: [
        '將該 Pod 從對應 Service 的 Endpoints 摘除（不再導入新流量），但不會重啟容器',
        '立即殺死並重啟該容器',
        '將該 Pod 驅逐並重新排程到其他節點',
        '自動擴容一個新的 Pod 副本'
      ],
      answerIndex: 0,
      definition: 'Readiness Probe 決定「能不能接流量」；Liveness Probe 決定「要不要重啟容器」；Startup Probe 專為慢啟動應用設計，成功前會暫停 Liveness 與 Readiness 檢查，避免啟動一半被誤殺。',
      steps: [
        '切忌把外部資料庫連線檢查放進 Liveness Probe！否則 DB 抖動時所有應用 Pod 會集體被重啟造成雪崩（外部依賴檢查應視情境審慎放 Readiness 或做降級）。',
        'Java/大型服務啟動慢（超過 30 秒）時，務必配置 Startup Probe（如 failureThreshold: 30, periodSeconds: 5），取代拉長 Liveness initialDelaySeconds。',
        '透過 kubectl describe pod 可查看 Unhealthy 事件與 Probe 具體失敗 HTTP 狀態碼或逾時原因。'
      ],
      commands: [
        'kubectl describe pod <pod> -n <ns> | grep -E "Liveness|Readiness|Startup|Unhealthy"'
      ]
    },
    {
      id: 'k8s_core_qos',
      category: 'core',
      difficulty: '進階',
      title: 'Requests / Limits 與三種 QoS Class 驅逐順序',
      question: '當節點記憶體吃緊觸發 kubelet 驅逐（Eviction）時，三種 QoS Class 的優先被驅逐順序（從最先被踢到最後保留）為何？',
      options: [
        'BestEffort → Burstable → Guaranteed',
        'Guaranteed → Burstable → BestEffort',
        'Burstable → BestEffort → Guaranteed',
        '依 Pod 建立時間由舊到新隨機驅逐'
      ],
      answerIndex: 0,
      definition: 'Requests 供排程器保留資源用；Limits 是容器執行的硬上限。QoS 由兩者決定：Guaranteed（所有容器 CPU 與 Memory 皆設 requests == limits）、Burstable（至少一個容器有設 request 或 limit 但非全相等）、BestEffort（皆未設定）。',
      steps: [
        '核心生產服務建議設為 Guaranteed（至少記憶體 requests == limits），避免節點壓力時被優先驅逐。',
        'CPU requests 決定排程與 cgroup CPU shares 權重；CPU limits 設得過低容易造成嚴重的 CPU Throttling（延遲毛刺），部分高吞吐團隊會謹慎設定 CPU limits。',
        '用 kubectl get pod <pod> -o jsonpath="{.status.qosClass}" 可立即檢視 Pod 的 QoS 等級。'
      ],
      commands: [
        'kubectl get pod <pod> -n <ns> -o jsonpath="{.status.qosClass}"',
        'kubectl get pods -n <ns> -o custom-columns=NAME:.metadata.name,QOS:.status.qosClass,STATUS:.status.phase'
      ]
    },
    {
      id: 'k8s_core_config_secret',
      category: 'core',
      difficulty: '進階',
      title: 'ConfigMap / Secret 更新行為與 subPath 陷阱',
      question: '更新一個已掛載到 Pod 內的 ConfigMap 後，以下哪種掛載方式「不會」自動同步最新內容到容器內？',
      options: [
        '以環境變數（env / envFrom）注入，或使用 volumeMounts.subPath 掛載單一檔案',
        '將整個 ConfigMap 以一般 Volume 掛載到資料夾（不使用 subPath）',
        '以上兩者都會即時熱更新',
        '以上兩者都無法熱更新'
      ],
      answerIndex: 0,
      definition: 'ConfigMap 存放一般設定，Secret 存放憑證金鑰（注意：預設僅 Base64 編碼並非加密，生產環境須啟用 etcd Encryption at Rest 或整合 External Secrets / Vault）。',
      steps: [
        '一般目錄掛載（無 subPath）：kubelet 會定期透過 symlink 原子切換自動同步更新（約數十秒，應用仍需支援 reload）。',
        '使用 env/envFrom 或 volumeMounts.subPath 掛載：更新 ConfigMap/Secret 後容器內不會變動，必須觸發 Pod 滾動重啟（例如 kubectl rollout restart 或在 Pod annotation 寫入設定檔 hash）。',
        '排查設定沒生效時，先進容器 env 或 cat <mountPath> 確認實際值，再查 Deployment 是否用了 subPath。'
      ],
      commands: [
        'kubectl get secret <name> -n <ns> -o jsonpath="{.data.<key>}" | base64 -d',
        'kubectl rollout restart deployment/<name> -n <ns>'
      ]
    },
    {
      id: 'k8s_core_taint_affinity',
      category: 'core',
      difficulty: '進階',
      title: 'Taint / Toleration vs NodeAffinity',
      question: '希望「只有 GPU 訓練工作負載才能跑在 GPU 節點，且一般業務 Pod 絕不被排到 GPU 節點上」，最標準的做法是什麼？',
      options: [
        '在 GPU 節點加上 Taint（NoSchedule），並在 GPU Pod 同時加上對應 Toleration（允許進入）與 NodeAffinity（吸引過去）',
        '只在 GPU Pod 加上 Toleration 即可保證它一定會被排到 GPU 節點',
        '只在 GPU Pod 加上 NodeSelector，不需 Taint 即可防止其他業務 Pod 排進 GPU 節點',
        '把 GPU 節點設為 cordon'
      ],
      answerIndex: 0,
      definition: 'Taint 是節點的「排斥機制」，Toleration 只是讓 Pod「容忍排斥（允許進入）」但不保證一定去該節點；NodeAffinity / NodeSelector 則是「吸引機制」。兩者配合才能達成專屬節點隔離。',
      steps: [
        'Taint 三種 Effect：NoSchedule（新 Pod 不排入，舊的保留）、PreferNoSchedule（盡量不排入）、NoExecute（新不排入，且無對應 Toleration 的既有 Pod 也會被驅逐）。',
        '排查 Pod 沒去專屬節點：同時確認節點 Taint、Pod Toleration 與 NodeAffinity/NodeSelector 三者一致。'
      ],
      commands: [
        'kubectl taint nodes <node> gpu=true:NoSchedule',
        'kubectl describe node <node> | grep -A 3 Taints'
      ]
    },
    {
      id: 'k8s_core_hpa',
      category: 'core',
      difficulty: '基礎',
      title: 'HPA（HorizontalPodAutoscaler）運作與必要條件',
      question: '建立基於 CPU 使用率（如 70%）的 HPA 後，kubectl get hpa 的 TARGETS 欄位顯示 <unknown>/70%，最常見的兩個原因是什麼？',
      options: [
        '叢集未安裝／異常的 Metrics Server，或目標 Pod 的容器未設定 resources.requests.cpu',
        '目標 Deployment 未建立 Ingress',
        '目標 Pod 未設定 limits.memory',
        'Service 沒有設為 LoadBalancer'
      ],
      answerIndex: 0,
      definition: 'HPA 預設每 15 秒從 Metrics Server 取得指標，以「目前用量 / Pod requests」計算百分比並依公式調整 Deployment/StatefulSet 的 replicas。',
      steps: [
        '先跑 kubectl top pods -n <ns> 驗證 Metrics Server 是否正常工作。',
        '檢查目標 Deployment 內「每一個容器」（包含 Sidecar）是否皆已設定對應的 resources.requests（缺少任一容器都會導致計算出 <unknown>）。',
        '用 kubectl describe hpa <name> -n <ns> 查看 Conditions 與擴縮容事件紀錄。'
      ],
      commands: [
        'kubectl get hpa -n <ns>',
        'kubectl describe hpa <name> -n <ns>',
        'kubectl top pods -n <ns>'
      ]
    },
    {
      id: 'k8s_core_graceful_pdb',
      category: 'core',
      difficulty: '進階',
      title: '零中斷更新：Graceful Shutdown 與 PDB',
      question: '滾動更新或節點維護時偶發少量 502，主因是 Pod 收到 SIGTERM 立刻關閉監聽，但 kube-proxy/Ingress 摘除 Endpoints 是非同步的。標準緩解做法為何？',
      options: [
        '配置 lifecycle.preStop（如 sleep 5~10 秒）讓流量先完成摘除，搭配適當 terminationGracePeriodSeconds 與 PodDisruptionBudget（PDB）',
        '將 terminationGracePeriodSeconds 設為 0 讓舊 Pod 秒關',
        '把 RollingUpdate maxUnavailable 設為 100%',
        '移除所有 Readiness Probe'
      ],
      answerIndex: 0,
      definition: 'Pod 終止時，K8s 會「並行」從 Endpoints 摘除該 Pod 並發送 SIGTERM。加上 preStop sleep 可確保各節點 kube-proxy 與負載平衡器都更新規則後，應用才停止接受新連線並排空進行中請求；PDB 則限制自願性中斷（如 drain）同時下線的 Pod 數。',
      steps: [
        '在容器加上 lifecycle.preStop.exec.command: ["/bin/sh", "-c", "sleep 5"]。',
        '應用程式監聽 SIGTERM，停止接收新請求並等待既有請求處理完畢（確保 terminationGracePeriodSeconds 大於 preStop + 排空時間）。',
        '對核心多副本服務建立 PodDisruptionBudget（如 minAvailable: 1 或 maxUnavailable: 1），防止節點升級時全數同時下線。'
      ],
      commands: [
        'kubectl get pdb -n <ns>',
        'kubectl describe pdb <name> -n <ns>'
      ]
    },
    {
      id: 'k8s_core_labels_ns',
      category: 'core',
      difficulty: '基礎',
      title: 'Namespace、Label 與 Annotation 的定位差異',
      question: '以下關於 Label 與 Annotation 的敘述，哪一項最準確？',
      options: [
        'Label 用於識別與 Selector 篩選分組（例如 Service/Deployment 綁定 Pod）；Annotation 用於存放非篩選用的附加元資料（如 Ingress 規則、Prometheus 抓取設定、建置版本）',
        'Annotation 可以直接作為 Service 的 Selector 來路由流量',
        'Label 支援存放長篇 JSON 設定檔且無字元長度限制',
        'Namespace 可以取代 NetworkPolicy 自動做到跨 Namespace 網路完全隔離'
      ],
      answerIndex: 0,
      definition: 'Namespace 提供資源命名隔離、RBAC 權限邊界與 ResourceQuota 額度控管（預設不隔離網路）；Label 給機器篩選匹配（限制 63 字元）；Annotation 給工具與人員記錄豐富中繼資訊。',
      steps: [
        '查詢跨 Namespace 資源時加 -A（--all-namespaces）；注意 Node、PV、ClusterRole、StorageClass 屬於 Cluster-scoped（不屬於任何 Namespace）。',
        '常用 Label 篩選排查：kubectl get pods -l app=web,env=prod -n <ns>。'
      ],
      commands: [
        'kubectl api-resources --namespaced=false',
        'kubectl get pods -n <ns> -l app=<name> --show-labels'
      ]
    },

    // ==================== 網路與流量 (Networking) ====================
    {
      id: 'k8s_net_services',
      category: 'networking',
      difficulty: '基礎',
      title: 'Service 類型與 Headless Service',
      question: '將 Service 的 spec.clusterIP 設為 "None"（Headless Service）時，對該 Service 域名進行 DNS 查詢會回傳什麼？',
      options: [
        '直接回傳所有 Ready 後端 Pod 的真實 IP 列表（A/AAAA 紀錄），不經過單一虛擬 ClusterIP 負載平衡',
        '回傳每個 Worker Node 的實體 IP',
        'DNS 解析會直接報錯 NXDOMAIN',
        '自動在雲端建立一台公網 LoadBalancer'
      ],
      answerIndex: 0,
      definition: 'ClusterIP（叢集內部虛擬 IP，預設）、NodePort（在每個節點開啟 30000-32767 埠口）、LoadBalancer（串接雲端 LB）、ExternalName（CNAME 轉向外部域名）、Headless Service（clusterIP: None，常用於 StatefulSet 讓客戶端直連特定副本）。',
      steps: [
        '確認 Service 暴露層級：內部微服務互叫用 ClusterIP；HTTP/HTTPS 對外多域名路由用 Ingress（後接 ClusterIP）。',
        '排查 StatefulSet 固定節點直連時，DNS 格式為 <pod-name>.<headless-svc>.<ns>.svc.cluster.local。'
      ],
      commands: [
        'kubectl get svc -n <ns>',
        'kubectl describe svc <svc> -n <ns>'
      ]
    },
    {
      id: 'k8s_net_ingress',
      category: 'networking',
      difficulty: '基礎',
      title: 'Ingress / Gateway API 運作原理',
      question: '只建立了一個 Ingress YAML 物件，但叢集內沒有安裝任何 Ingress Controller（如 ingress-nginx / Traefik / AWS ALB Controller），會發生什麼事？',
      options: [
        'Ingress 規則完全不會生效（沒有任何元件去監聽它並轉成實際代理設定）',
        'kube-proxy 會自動接手處理 HTTP Path 路由與 TLS 終止',
        'CoreDNS 會自動將外部流量轉導至對應 Pod',
        'API Server 會拒絕建立該 Ingress 物件'
      ],
      answerIndex: 0,
      definition: 'Ingress 是 L7（HTTP/HTTPS）路由規則宣告（支援 Host/Path 分流與 TLS 憑證終止），必須由 Ingress Controller 監聽並落地為 Nginx/Envoy/雲端 ALB 設定。新一代標準為 Gateway API（更清晰拆分基礎設施與應用路由權責）。',
      steps: [
        '確認 Ingress 是否有指定正確的 ingressClassName，以及 ADDRESS 欄位是否已分配到 IP/Domain。',
        '若 TLS 憑證錯誤：檢查 spec.tls[].secretName 是否存在於同 Namespace 且包含有效的 tls.crt 與 tls.key。'
      ],
      commands: [
        'kubectl get ingress,ingressclass -A',
        'kubectl describe ingress <name> -n <ns>'
      ]
    },
    {
      id: 'k8s_net_coredns_ndots',
      category: 'networking',
      difficulty: '進階',
      title: 'CoreDNS 完整域名與 ndots:5 效能陷阱',
      question: 'Pod 內預設 /etc/resolv.conf 含有 options ndots:5，當程式呼叫外部域名 "api.stripe.com"（只有 2 個點）時，會造成什麼現象？',
      options: [
        '會先依序拼接叢集 search domain（如 .svc.cluster.local 等）做多次無效查詢失敗後，最後才查詢真實的 api.stripe.com，增加延遲與 CoreDNS 負載',
        '會直接拒絕解析任何外部域名',
        '會把所有外部請求快取 5 天',
        '只會查詢一次即立即返回結果'
      ],
      answerIndex: 0,
      definition: 'ndots:5 代表域名內「點（.）的數量少於 5」時，系統會先視為相對名稱並依 search 列表逐一嘗試，造成大量額外 DNS 查詢。',
      steps: [
        '確認叢集內跨 Namespace 呼叫標準格式：<svc>.<namespace>.svc.cluster.local。',
        '若對外 API 呼叫量大且受 DNS 延遲影響：可在域名結尾加一個點成為 FQDN（如 api.stripe.com.），或在 Pod dnsConfig 調整 ndots（如設為 2），並考慮啟用 NodeLocal DNSCache。'
      ],
      commands: [
        'kubectl exec <pod> -n <ns> -- cat /etc/resolv.conf',
        'kubectl get cm coredns -n kube-system -o yaml'
      ]
    },
    {
      id: 'k8s_net_networkpolicy',
      category: 'networking',
      difficulty: '進階',
      title: 'NetworkPolicy 隔離邏輯與生效前提',
      question: '在一個原本無任何 NetworkPolicy 的 Namespace 裡，針對 label app=db 的 Pod 套用了一條只允許 app=api 連入的 Ingress NetworkPolicy，結果會如何？',
      options: [
        'app=db 立刻進入白名單隔離模式（只放行 app=api，其餘所有來源的連入流量皆被拒絕），但其他沒被選中的 Pod 不受影響',
        '整個 Namespace 內所有 Pod 都會無法互相連線',
        'app=db 的對外 Egress 流量也會同時全部被封鎖',
        '即使叢集使用不支援 NetworkPolicy 的簡易 CNI 也一定會生效'
      ],
      answerIndex: 0,
      definition: 'K8s 預設所有 Pod 皆互通（Default Allow）。一旦某 Pod 被任一 NetworkPolicy 的 podSelector 選中，該對應方向（Ingress 或 Egress）即轉為白名單（Default Deny + 顯式放行）；且必須仰賴支援 NetworkPolicy 的 CNI（如 Calico、Cilium）才會真正執行。',
      steps: [
        '確認 CNI 是否支援 NetworkPolicy（例如純 Flannel 不支援，需搭配 Calico 或改用 Cilium）。',
        '設定 Egress 白名單時，千萬別忘記放行往 kube-system UDP/TCP 53 的 DNS 流量，否則 Pod 會完全無法解析域名！',
        '多條 NetworkPolicy 疊加屬於聯集（Additive / OR），無法寫「明確拒絕（Deny）」規則（需由 CNI 進階 CRD 支援）。'
      ],
      commands: [
        'kubectl get networkpolicy -n <ns>',
        'kubectl describe networkpolicy <name> -n <ns>'
      ]
    },

    // ==================== 儲存與安全 RBAC (Storage & RBAC) ====================
    {
      id: 'k8s_sec_pv_pvc',
      category: 'storage_rbac',
      difficulty: '基礎',
      title: 'PV / PVC / StorageClass 與 Reclaim Policy',
      question: '刪除一個 PVC 後，若希望底層雲端磁碟（PV）內的真實資料「不要被自動刪除」以便人工保留或救援，StorageClass 的 reclaimPolicy 應設為何值？',
      options: [
        'Retain',
        'Delete',
        'Recycle',
        'ReadWriteMany'
      ],
      answerIndex: 0,
      definition: 'PV（PersistentVolume）代表實際儲存資源，PVC（PersistentVolumeClaim）是使用者對容量與存取模式的申請，StorageClass 則透過 CSI Provisioner 實現按需動態建立 PV。',
      steps: [
        '生產資料庫的 StorageClass 強烈建議設 reclaimPolicy: Retain，防止誤刪 PVC 連帶清空雲端磁碟！',
        '常見 AccessModes：ReadWriteOnce（RWO，單節點讀寫，塊儲存如 EBS/PD）、ReadOnlyMany（ROX）、ReadWriteMany（RWX，多節點同時讀寫，如 EFS/NFS）。',
        'Retain 模式的 PV 在 PVC 刪除後狀態會變 Released，若要重新綁定需人工確認資料並清除 PV 的 claimRef。'
      ],
      commands: [
        'kubectl get sc,pv,pvc -A',
        'kubectl describe sc <storageclass>'
      ]
    },
    {
      id: 'k8s_sec_rbac',
      category: 'storage_rbac',
      difficulty: '基礎',
      title: 'RBAC 權限模型與即時驗證指令',
      question: '在排查某個 ServiceAccount（如 ci-deployer）是否具備在 prod Namespace 刪除 Pod 的權限時，哪個指令能直接驗證而不必真的執行刪除？',
      options: [
        'kubectl auth can-i delete pods -n prod --as=system:serviceaccount:<ns>:ci-deployer',
        'kubectl describe pod --as=ci-deployer',
        'kubectl get secrets -n prod',
        'kubectl top node --as=ci-deployer'
      ],
      answerIndex: 0,
      definition: 'RBAC 由「權限集合（Role 單一 Namespace / ClusterRole 全叢集）」與「綁定關係（RoleBinding 生效於單一 Namespace / ClusterRoleBinding 生效於全叢集）」組成，用於授權給 User、Group 或 Pod 使用的 ServiceAccount。',
      steps: [
        '記住經典組合：ClusterRole + RoleBinding 可重複定義一份通用權限（如 edit/view），並僅限縮授權在某一個特定 Namespace 內！',
        '當 Pod 報 403 Forbidden（cannot list/get resource ... in API group）時：先用 kubectl get pod -o jsonpath="{.spec.serviceAccountName}" 查實際使用的 SA。',
        '再用 kubectl auth can-i <verb> <resource> -n <ns> --as=system:serviceaccount:<sa-ns>:<sa-name> 秒速驗證權限是否正確生效。'
      ],
      commands: [
        'kubectl auth can-i delete pods -n <ns> --as=system:serviceaccount:<sa-ns>:<sa-name>',
        'kubectl get role,rolebinding,clusterrolebinding -A | grep <sa-name>'
      ]
    },
    {
      id: 'k8s_sec_securitycontext',
      category: 'storage_rbac',
      difficulty: '進階',
      title: 'Pod 安全基線：SecurityContext 與最小權限',
      question: '容器在啟用 readOnlyRootFilesystem: true 與 runAsNonRoot: true 後啟動失敗並報 Permission denied，最合理的修復方向是？',
      options: [
        '將需要寫入暫存檔或快取的路徑（如 /tmp、/var/cache/nginx）掛載 emptyDir Volume，並調整檔案權限或 fsGroup',
        '直接開啟 privileged: true 與 runAsUser: 0 以 root 執行',
        '關閉所有容器的 Liveness Probe',
        '把該 Pod 放進 kube-system Namespace'
      ],
      answerIndex: 0,
      definition: 'SecurityContext 用於落實容器最小權限原則（非 root 執行、唯讀根檔案系統、drop ALL Linux Capabilities、禁止提權 allowPrivilegeEscalation: false），是生產環境安全強化核心。',
      steps: [
        '檢查容器 logs 找出試圖寫入哪個路徑（常見為 /tmp、/var/run、/var/cache）。',
        '在 Pod spec 掛載輕量的 emptyDir（可設 sizeLimit）到該暫存路徑，無需放棄 readOnlyRootFilesystem。',
        '若掛載的 PV 目錄非 root 無法寫入，在 Pod 層級 securityContext 設定 fsGroup 讓 kubelet 自動調整掛載目錄群組權限。'
      ],
      commands: [
        'kubectl get pod <pod> -n <ns> -o jsonpath="{.spec.securityContext}"',
        'kubectl logs <pod> -n <ns> --previous'
      ]
    },
    {
      id: 'k8s_ts_evicted',
      category: 'troubleshooting',
      difficulty: '實戰',
      title: '大量 Pod 狀態顯示 Evicted（遭到驅逐）',
      question: 'Namespace 中出現許多狀態為 Evicted 的 Pod，最常見的觸發根因是哪一項？',
      options: [
        '所在節點觸發了 DiskPressure（根磁碟／ephemeral-storage 快滿）或 MemoryPressure，kubelet 主動驅逐 Pod 以保護節點',
        'Deployment 執行了 kubectl scale --replicas=0',
        '鏡像倉庫憑證過期',
        'Ingress TLS 憑證過期'
      ],
      answerIndex: 0,
      definition: 'Evicted 代表節點資源（常見為磁碟空間、ephemeral-storage 或記憶體）越過 kubelet eviction threshold，kubelet 強制驅逐 Pod（且 Evicted Pod 紀錄會殘留在列表直到被清理）。',
      steps: [
        '查看被驅逐的精確原因：kubectl describe pod <evicted-pod> -n <ns>（常見訊息：The node was low on resource: ephemeral-storage / memory）。',
        '檢查是單一 Pod 寫爆容器日誌／emptyDir（超過 ephemeral-storage limit），還是節點本身磁碟堆滿舊鏡像與日誌（df -h）。',
        '為應用設定標準輸出日誌輪轉（避免在容器內無限寫本地 log 檔），並設定 ephemeral-storage requests/limits。',
        '排查修復後，可批次清理殘留的 Evicted Pod 紀錄保持檢視整潔。'
      ],
      commands: [
        'kubectl get pods -n <ns> --field-selector=status.phase=Failed',
        'kubectl describe pod <evicted-pod> -n <ns> | grep -E "Status|Reason|Message"',
        'kubectl delete pods -n <ns> --field-selector=status.phase=Failed'
      ]
    }
  ];
})(window);
