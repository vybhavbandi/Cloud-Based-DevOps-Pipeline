# Cloud-Based DevOps Pipeline 🚀

A complete production-style DevOps project designed for beginners to understand the end-to-end lifecycle of a web application.

## 🏗 Architecture
1. **Frontend**: React (Vite) - Modern UI with Tailwind CSS.
2. **Backend**: Node.js + Express - API services & Prometheus metrics provider.
3. **Containerization**: Docker & Docker Compose - Orchestrating app + monitoring services.
4. **Infrastructure**: Terraform - Provisioning AWS EC2 and Security Groups.
5. **CI/CD**: GitHub Actions - Automated testing, building, and deployment.
6. **Monitoring**: Prometheus (Scraping) & Grafana (Visualization).

---

## 🛠 Tech Stack
- **Languages**: TypeScript, JavaScript, SQL-ish (Terraform HCL).
- **Framworks**: React 19, Express 4.
- **Tools**: Docker, Terraform, Prometheus, Grafana, GitHub Actions.
- **Cloud**: AWS (EC2, VPC, Security Groups).

---

## 🚀 Getting Started (Local)

1. **Clone the repo**
2. **Install dependencies**
   ```bash
   npm install
   ```
3. **Run in dev mode**
   ```bash
   npm run dev
   ```
4. **Build for production**
   ```bash
   npm run build
   ```

---

## ☁️ Deployment Steps (AWS EC2)

### 1. Provision Infrastructure
Navigate to `/terraform` and run:
```bash
terraform init
terraform plan
terraform apply
```

### 2. Manual Setup (First Time)
SSH into your Ubuntu server:
```bash
ssh -i key.pem ubuntu@your-ec2-ip
```
Install Docker/Compose:
```bash
sudo apt update && sudo apt install docker.io docker-compose -y
```

### 3. CI/CD Configuration
Add these **Secrets** to your GitHub repository:
- `EC2_HOST`: Your instance IP.
- `SSH_PRIVATE_KEY`: Your `.pem` file content.

---

## 📊 Monitoring
- **App Metrics**: `http://your-ip/metrics`
- **Prometheus**: `http://your-ip:9090`
- **Grafana**: `http://your-ip:3001` (Login: `admin/admin`)

---

## 🏗 Architecture (Deep Dive)
- **Zero-Trust Networking**: All services communicate over a private Docker bridge network. Only port 80 (App) and 3001 (Grafana) are exposed to the internet via the Security Group.
- **Stateless Application**: The Node.js backend is designed to be stateless, allowing for horizontal scaling behind an AWS Application Load Balancer (ALB).
- **Persistent Monitoring**: Prometheus stores its data in a Docker volume, ensuring that metrics persist even if the container is restarted.

---

## 💡 Interview Preparation
### Technical Questions
1. **Docker vs VM**: Docker shares the host OS kernel, making it lightweight and fast to start. VMs include a full guest OS, providing stronger isolation but higher resource overhead.
2. **Infrastructure as Code (IaC)**: Using Terraform ensures environment consistency, reduces manual errors, and allows infrastructure to be version-controlled like application code.
3. **Observability Pillars**: This project implements **Metrics** (Prometheus) and **Dashboards** (Grafana). Logs and Tracing are the next steps for a complete observability stack.

### Scenario-Based Questions
- **"The site is slow. What do you check first?"**: I would check the Grafana latency dashboard to see if it's a backend bottleneck, then use `docker stats` to check for resource exhaustion on the server.
- **"A deployment failed in GitHub Actions. Now what?"**: I'd inspect the workflow logs. If it failed at the 'Check Config' step, it's a syntax error in prometheus.yml. If it failed at 'SSH and Deploy', it might be a network issue or an expired SSH key.

---

## 🔔 Alerting
Grafana is pre-configured with the following alert rules:
1. **High HTTP Latency**: Triggers if the average response time exceeds 500ms.
2. **High Error Rate**: Triggers if any 5xx errors are detected.
3. **Application Unreachable**: Triggers if the backend service stops responding to Prometheus.

View configured alerts in the Grafana UI under **Alerting > Alert rules**.

---

## 🔧 Troubleshooting & Resolution
- **Port Conflict**: Ensure port 80 is not occupied by Apache/Nginx on the host. Check with `sudo lsof -i :80`.
- **Permission Denied**: Run `sudo chmod 600 key.pem` for SSH keys.
- **Docker Build Fails**: Check logs with `docker logs <container_id>`.
- **Terraform Error**: "Region not found" - verify your `aws_region` in `variables.tf`.
- **GitHub Actions Fail**: Ensure `secrets.EC2_HOST` and `secrets.SSH_PRIVATE_KEY` are correctly set in the repository settings.
- **Monitoring Offline**: Check if `prometheus` container is running with `docker ps`. Verify target IP in `prometheus.yml`.
