# REST API on Kubernetes with Helm, Argo CD, Istio and Vault

The REST API from [api-serverless](https://github.com/Osvaldo3006/api-serverless) (users, products and product images, on MySQL and S3-compatible storage), moved from AWS Lambda to Kubernetes.

> **Status: work in progress.** Only the repository skeleton exists so far.

## Goals

- **Delivery:** Helm charts, deployed with GitOps by Argo CD, with canary releases through Argo Rollouts, Istio and Prometheus analysis.
- **Scaling and resilience:** metrics-server, HPA and KEDA; PodDisruptionBudgets, probes, topology spread constraints, ResourceQuotas and LimitRanges.
- **Secrets:** HashiCorp Vault and External Secrets Operator, with least-privilege access per ServiceAccount.
- **Security in the cluster:** Kubernetes and Argo CD RBAC, Pod Security Admission, Kyverno policies, NetworkPolicies, image signature verification, and runtime and vulnerability scanning.
- **Service mesh:** Istio with strict mTLS, authorization policies and the Gateway API, with TLS certificates from cert-manager.
- **Observability:** Prometheus, Grafana, Loki, Tempo and OpenTelemetry, with node-level DaemonSets for metrics and logs.
- **DevSecOps pipelines:** secret scanning, SAST, dependency, image and IaC scanning, SBOMs, and signed images.
- **Infrastructure as code:** a local kind cluster, plus an EKS cluster written in Terraform. The EKS code is validated but never applied, for cost reasons.
- **Backup and recovery:** Velero backups to S3-compatible storage, restored into a fresh kind cluster.

## Tooling

Pinned CLI versions are listed in [docs/tooling.md](docs/tooling.md).
