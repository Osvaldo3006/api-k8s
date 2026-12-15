# Tooling

Development runs in WSL 2 (Ubuntu 24.04, kernel 6.18, BTF available) with Docker Engine. CLI tools are installed in `~/.local/bin` from their official releases. Each download was checked against the SHA-256 checksum the project publishes. Trivy was also checked against its keyless Sigstore signature.

| Tool | Version | Source |
| --- | --- | --- |
| Node.js | 24.24.0 | nvm 0.42.0 |
| kubectl | 1.37.0 | Kubernetes release |
| Terraform | 1.17.2 | HashiCorp apt repository |
| Helm | 4.3.3 | get.helm.sh |
| kind | 0.33.0 | GitHub release |
| Argo CD CLI | 3.6.7 | GitHub release |
| istioctl | 1.32.1 | GitHub release |
| kubeconform | 0.8.0 | GitHub release |
| cosign | 3.1.6 | GitHub release |
| Trivy | 0.77.0 | GitHub release, signature verified |
| Kyverno CLI | 1.20.0 | GitHub release |
| hadolint | 2.16.1 | GitHub release |
| Vault | 2.2.2 | releases.hashicorp.com |
| TFLint | 0.66.0 | GitHub release |
| Checkov | 3.4.15 | pipx |
| GitHub CLI | 2.107.0 | GitHub's apt repository |

## WSL resources

The full stack needs about 10 to 12 GB of memory. WSL is limited in `%UserProfile%\.wslconfig` on Windows:

```ini
[wsl2]
memory=16GB
processors=8
```

Run `wsl --shutdown` after changing it.
