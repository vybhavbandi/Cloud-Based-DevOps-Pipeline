/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { 
  Activity, 
  Users, 
  Terminal, 
  Server, 
  ShieldCheck, 
  Cloud, 
  Github, 
  Cpu, 
  BarChart3,
  RefreshCcw,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface User {
  id: number;
  name: string;
  role: string;
}

interface InfraState {
  inputs: {
    instance_type: string;
    region: string;
    environment: string;
  };
  outputs: {
    instance_id: string;
    public_ip: string;
    status: string;
  };
}

interface ServerStatus {
  status: string;
  timestamp: string;
}

export default function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [health, setHealth] = useState<ServerStatus | null>(null);
  const [infra, setInfra] = useState<InfraState | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "users" | "infrastructure" | "docs">("overview");
  const [apiKey, setApiKey] = useState("");
  const [envName, setEnvName] = useState("AWS-US-EAST-1");
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<{time: string, user: string, msg: string, color?: string}[]>([
    { time: "17:48:10", user: "system", msg: "Dashboard initialized." }
  ]);

  const fetchData = async (overrideKey?: string) => {
    setLoading(true);
    setError(null);
    const activeKey = overrideKey ?? apiKey;
    try {
      const [userRes, healthRes, infraRes, logsRes] = await Promise.all([
        fetch("/api/users", { headers: { "x-api-key": activeKey } }),
        fetch("/health"),
        fetch("/api/infra", { headers: { "x-api-key": activeKey } }),
        fetch("/api/logs")
      ]);
      
      const healthData = await healthRes.json();
      setHealth(healthData);

      if (userRes.ok) {
        const userData = await userRes.json();
        setUsers(userData);
      }
      
      if (infraRes.ok) {
        const infraData = await infraRes.json();
        setInfra(infraData);
      }

      if (logsRes.ok) {
        const logsData = await logsRes.json();
        setLogs(prev => {
          // Merge logic: only add if msg doesn't exist in recent history or just append
          // For the demo, we'll just set the initial logs if it's the first fetch
          return [...logsData, ...prev.filter(l => l.user === "github-actions")].slice(0, 50);
        });
      }
    } catch (error) {
      console.error("Error fetching data:", error);
      setError("Network connection failure");
    } finally {
      setLoading(false);
    }
  };

  const handleDeploy = async () => {
    if (!apiKey) {
      setError("API Key required for deployment");
      return;
    }
    
    setLoading(true);
    try {
      const res = await fetch("/api/deploy", {
        method: "POST",
        headers: { "x-api-key": apiKey }
      });
      
      if (res.ok) {
        const data = await res.json();
        const newLogs = data.logs.map((msg: string) => ({
          time: new Date().toLocaleTimeString(),
          user: "github-actions",
          msg,
          color: "text-green-400"
        }));
        setLogs(prev => [...prev, ...newLogs]);
        fetchData(); // Refresh infra state
      } else {
        setError("Deployment failed: Unauthorized");
      }
    } catch (e) {
      setError("Deployment error");
    } finally {
      setLoading(false);
    }
  };

  const updateInfra = async (newInputs: Partial<InfraState['inputs']>) => {
    try {
      const res = await fetch("/api/infra/update", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "x-api-key": apiKey 
        },
        body: JSON.stringify(newInputs)
      });
      if (res.ok) {
        fetchData();
        setLogs(prev => [...prev, {
          time: new Date().toLocaleTimeString(),
          user: "terraform",
          msg: "Applying configuration changes...",
          color: "text-yellow-400"
        }]);
      }
    } catch (e) {
      setError("Update failed");
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const res = await fetch("/api/env-config");
        if (res.ok) {
          const config = await res.json();
          const envKey = config.env === "prod" 
            ? import.meta.env.VITE_PROD_API_KEY 
            : import.meta.env.VITE_DEV_API_KEY;
          
          if (envKey) {
            setApiKey(envKey);
            fetchData(envKey);
          } else {
            fetchData();
          }

          setEnvName(`${config.env.toUpperCase()} Environment`);
          
          setLogs(prev => [...prev, { 
            time: new Date().toLocaleTimeString(), 
            user: "system", 
            msg: `Connected to ${config.env.toUpperCase()} workspace.`,
            color: "text-[#00FF9C]"
          }]);
        } else {
          fetchData();
        }
      } catch (e) {
        fetchData();
      }
    };
    init();
  }, []);

  return (
    <div className="min-h-screen bg-[#09090B] text-slate-100 font-sans selection:bg-[#00FF9C] selection:text-[#09090B]">
      {/* Sidebar / Navigation */}
      <nav className="fixed left-0 top-0 h-full w-20 border-r border-slate-800 flex flex-col items-center py-8 gap-12 bg-[#09090B] z-50">
        <div className="p-2 border-2 border-[#00FF9C] rounded-sm transform rotate-45 shadow-[0_0_15px_rgba(0,255,156,0.3)]">
          <Cloud className="w-6 h-6 transform -rotate-45 text-[#00FF9C]" />
        </div>
        <div className="flex flex-col gap-8">
          <NavIcon icon={Activity} active={activeTab === "overview"} onClick={() => setActiveTab("overview")} label="System" />
          <NavIcon icon={Users} active={activeTab === "users"} onClick={() => setActiveTab("users")} label="Identity" />
          <NavIcon icon={Server} active={activeTab === "infrastructure"} onClick={() => setActiveTab("infrastructure")} label="Resources" />
          <NavIcon icon={ShieldCheck} active={activeTab === "docs"} onClick={() => setActiveTab("docs")} label="Docs" />
        </div>
        <div className="mt-auto">
          <NavIcon icon={Github} active={false} onClick={() => window.open('https://github', '_blank')} label="Source" />
        </div>
      </nav>

      {/* Main Content */}
      <main className="pl-20">
        {/* Header */}
        <header className="border-b border-slate-800 p-8 flex justify-between items-end bg-[#09090B]/80 backdrop-blur-md sticky top-0 z-40">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.3em] text-[#00FF9C] mb-1">{envName} // MISSION_CRITICAL</p>
            <h1 className="text-6xl font-black tracking-tighter leading-none italic uppercase italic">Pipeline<span className="text-[#00FF9C]">.</span></h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 border border-slate-800 bg-[#111114] p-1 rounded-sm">
              <ShieldCheck className="w-4 h-4 ml-2 opacity-50 text-[#00FF9C]" />
              <input 
                type="password" 
                placeholder="PROVISION_SECRET" 
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="font-mono text-[10px] w-40 outline-none uppercase bg-transparent text-slate-100"
              />
              <button 
                onClick={fetchData}
                className="px-3 py-1 bg-slate-800 text-slate-100 font-mono text-[10px] uppercase hover:bg-[#00FF9C] hover:text-[#09090B] transition-all rounded-xs"
              >
                Sync
              </button>
            </div>
            <div className="px-4 py-2 border border-slate-800 flex items-center gap-3 bg-[#111114]">
              <div className={`w-2 h-2 rounded-full ${health?.status === "UP" ? "bg-[#00FF9C] shadow-[0_0_10px_#00FF9C]" : "bg-red-600 animate-pulse"}`} />
              <span className="font-mono text-xs font-bold uppercase tracking-widest text-slate-400">
                {health?.status || "OFFLINE"}
              </span>
            </div>
          </div>
        </header>

        <section className="p-8">
          <AnimatePresence mode="wait">
            {activeTab === "overview" && (
              <motion.div 
                key="overview"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="grid grid-cols-1 md:grid-cols-3 gap-8"
              >
                <StatCard 
                  title="Cluster CPU" 
                  value="42.0%" 
                  icon={Cpu} 
                  trend="+2.1%"
                  color="text-[#00FF9C]"
                />
                <StatCard 
                  title="Network Traffic" 
                  value="98.2k" 
                  icon={Users} 
                  trend="Stable"
                  color="text-blue-400"
                />
                <StatCard 
                  title="API Latency" 
                  value="12ms" 
                  icon={BarChart3} 
                  trend="-4ms"
                  color="text-yellow-400"
                />

                {/* Dashboard Terminal */}
                <div className="col-span-full border border-slate-800 bg-[#000] text-slate-300 p-6 font-mono text-xs min-h-[400px] shadow-2xl overflow-hidden flex flex-col relative">
                  <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-[#00FF9C] to-transparent opacity-30 shadow-[0_0_10px_#00FF9C]"></div>
                  <div className="flex items-center gap-2 mb-4 border-b border-slate-800 pb-2">
                    <Terminal className="w-4 h-4 text-[#00FF9C]" />
                    <span className="uppercase text-[10px] tracking-widest opacity-50">Log Stream // Live Provisioning</span>
                  </div>
                  <div className="space-y-1.5 overflow-y-auto flex-grow scrollbar-hide">
                    {logs.map((log, i) => (
                      <LogLine key={i} {...log} />
                    ))}
                    {loading && <LogLine time="..." user="system" msg="Polling backend for delta updates..." color="text-slate-500 animate-pulse" />}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "users" && (
              <motion.div 
                key="users"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="flex flex-col gap-4"
              >
                {error && (
                  <div className="bg-red-950/30 border-l-4 border-red-500 p-4 flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-red-500" />
                    <p className="font-mono text-xs text-red-200 uppercase tracking-tight">{error}</p>
                  </div>
                )}
                <div className="border border-slate-800 bg-[#111114]">
                  <div className="grid grid-cols-[80px_1fr_1fr_120px] bg-slate-800 text-slate-400 p-4 font-mono text-[10px] uppercase tracking-widest">
                    <span>ID</span>
                    <span>Identity</span>
                    <span>Role Hierarchy</span>
                    <span className="text-right">Access</span>
                  </div>
                  {users.map((user) => (
                    <div key={user.id} className="grid grid-cols-[80px_1fr_1fr_120px] p-6 border-t border-slate-800 hover:bg-slate-800/30 transition-all duration-150 cursor-crosshair group">
                      <span className="font-mono text-xs opacity-30">HEX_{user.id.toString(16).padStart(4, '0')}</span>
                      <span className="font-bold tracking-tight text-lg text-slate-200 uppercase italic">{user.name}</span>
                      <span className="font-mono text-[#00FF9C] text-[10px] uppercase tracking-widest flex items-center gap-2">
                        <div className="w-1 h-1 bg-[#00FF9C] rounded-full"></div>
                        {user.role}
                      </span>
                      <div className="text-right flex items-center justify-end gap-2">
                         <div className="w-2 h-2 bg-[#00FF9C] rounded-sm group-hover:scale-125 transition-transform" />
                         <span className="text-[10px] font-mono uppercase tracking-tighter opacity-50">Verified</span>
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {activeTab === "infrastructure" && (
              <motion.div 
                key="infra"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="grid grid-cols-1 md:grid-cols-12 gap-8"
              >
                {/* Inputs Section */}
                <div className="md:col-span-4 border border-slate-800 bg-[#111114] p-8 shadow-2xl rounded-sm">
                  <div className="flex items-center gap-3 mb-8">
                    <ShieldCheck className="w-5 h-5 text-[#00FF9C]" />
                    <h3 className="font-mono text-xs uppercase font-bold tracking-widest">Configuration Inputs</h3>
                  </div>
                  <div className="space-y-8">
                    <div>
                      <label className="block font-mono text-[9px] uppercase text-slate-500 tracking-[0.2em] mb-2">Instance_Type</label>
                      <select 
                        value={infra?.inputs.instance_type || ""} 
                        onChange={(e) => updateInfra({ instance_type: e.target.value })}
                        className="w-full bg-[#000] border border-slate-800 p-3 font-mono text-xs outline-none focus:border-[#00FF9C] text-slate-100 transition-colors"
                      >
                        <option value="t3.micro">t3.micro (Testing)</option>
                        <option value="t3.medium">t3.medium (DevOps)</option>
                        <option value="t3.large">t3.large (Production)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-mono text-[9px] uppercase text-slate-500 tracking-[0.2em] mb-2">Target_Region</label>
                      <select 
                        value={infra?.inputs.region || ""} 
                        onChange={(e) => updateInfra({ region: e.target.value })}
                        className="w-full bg-[#000] border border-slate-800 p-3 font-mono text-xs outline-none focus:border-blue-500 text-slate-100 transition-colors"
                      >
                        <option value="us-east-1">US East (N. Virginia)</option>
                        <option value="eu-west-1">EU West (Ireland)</option>
                        <option value="ap-south-1">Asia Pacific (Mumbai)</option>
                      </select>
                    </div>
                    <div className="pt-4 opacity-30 text-[9px] font-mono uppercase italic leading-relaxed">
                      Changes to inputs will trigger an automatic 'terraform plan' sequence to recalculate system outputs.
                    </div>
                  </div>
                </div>

                {/* Outputs Section */}
                <div className="md:col-span-8 flex flex-col gap-6">
                  <InfraComponent 
                    title="Terraform Provisioned State" 
                    id={infra?.outputs.instance_id || "PENDING"}
                    type={infra?.inputs.instance_type || "N/A"}
                    region={infra?.inputs.region || "N/A"}
                    status={infra?.outputs.status || "UNKNOWN"}
                    ip={infra?.outputs.public_ip || "0.0.0.0"}
                  />
                  
                  <div className="border border-slate-800 bg-slate-900/50 p-6 rounded-sm">
                    <h4 className="font-mono text-[10px] uppercase text-[#00FF9C] mb-4">Resource Security Checklist</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <CheckItem label="VPC Encryption" active />
                      <CheckItem label="IAM Restrictions" active />
                      <CheckItem label="EBS Snapshots" />
                      <CheckItem label="GuardDuty Active" active />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === "docs" && (
              <motion.div
                key="docs"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-12"
              >
                <div className="space-y-8">
                  <header>
                    <h2 className="text-3xl font-black italic uppercase text-[#00FF9C] mb-2 tracking-tighter">System Architecture</h2>
                    <p className="font-mono text-[10px] text-slate-500 uppercase tracking-widest leading-loose">
                      Multi-tier containerized deployment utilizing modern infrastructure patterns.
                    </p>
                  </header>
                  
                  <div className="space-y-6">
                    <DocSection title="01 / Infrastructure as Code">
                      Terraform is used to provision an AWS EC2 instance with a dedicated Security Group allowing HTTP (80), SSH (22), and Prometheus (9090).
                    </DocSection>
                    <DocSection title="02 / Continuous Integration">
                      GitHub Actions triggers on every push to main, running 'npm test' and 'npm build' before validating Prometheus configuration files.
                    </DocSection>
                    <DocSection title="03 / Observability">
                      Prometheus scrapes the /metrics endpoint of the Node.js backend every 15s. Grafana visualizes these metrics with pre-configured dashboards.
                    </DocSection>
                  </div>
                </div>

                <div className="bg-[#111114] border border-slate-800 p-8 rounded-sm">
                  <h3 className="font-mono text-xs font-bold uppercase text-blue-400 mb-6 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4" /> Interview Quick-Fire
                  </h3>
                  <div className="space-y-6">
                    <FAQItem 
                      q="Why use Docker Compose over raw Docker?"
                      a="Compose allows us to define and run multi-container applications (app + monitoring) as a single service, managing networking and volumes automatically."
                    />
                    <FAQItem 
                      q="How is the application secured?"
                      a="Infrastructure is guarded by AWS Security Groups. API access is protected by environment-specific Provision Secrets defined in .env."
                    />
                    <FAQItem 
                      q="What is the benefit of Prometheus metrics?"
                      a="Prometheus provides time-series data allowing us to track performance over time, set alerts, and diagnose bottlenecks before they lead to downtime."
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>

      {/* Deploy Control */}
      <div className="fixed bottom-12 right-12 z-50">
        <button 
          onClick={handleDeploy}
          disabled={loading}
          className="group bg-blue-600 text-white p-8 border-2 border-slate-800 hover:shadow-[12px_12px_0_0_#00FF9C] hover:border-[#00FF9C] transition-all flex flex-col items-center justify-center gap-2 active:translate-x-2 active:translate-y-2 active:shadow-none disabled:opacity-50 disabled:grayscale cursor-pointer overflow-hidden relative"
        >
          <div className="absolute top-0 right-0 p-1 bg-[#00FF9C] text-[#09090B] font-mono text-[7px] uppercase tracking-tighter">PROD_READY</div>
          <RefreshCcw className={`w-6 h-6 ${loading ? "animate-spin" : "group-hover:rotate-180 duration-700 transition-transform"}`} />
          <div className="flex flex-col items-center">
            <span className="font-mono text-[10px] font-black uppercase tracking-[0.3em] leading-none mb-1">Manual Release Trigger</span>
            <span className="text-3xl font-black italic tracking-tighter leading-none uppercase">Deploy V2.4.0</span>
          </div>
        </button>
      </div>

      {/* Footer Info Rail */}
      <footer className="fixed bottom-0 left-20 right-0 h-10 border-t border-slate-800 bg-[#09090B] flex items-center px-8 justify-between z-40">
        <div className="flex gap-12 font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500">
          <div className="flex gap-2">
            <span className="text-slate-700">ENVIRONMENT:</span>
            <span className="text-blue-400">AWS_PRODUCTION</span>
          </div>
          <div className="flex gap-2">
            <span className="text-slate-700">KUBE_VERSION:</span>
            <span>1.28.2-gke.115</span>
          </div>
          <div className="flex gap-2">
            <span className="text-slate-700">UPTIME:</span>
            <span>14d 02h 11m</span>
          </div>
        </div>
        <div className="flex gap-6 items-center">
           <span className="font-mono text-[9px] uppercase tracking-widest flex items-center gap-2 text-[#00FF9C]">
             <div className="w-1.5 h-1.5 bg-[#00FF9C] rounded-full animate-ping"></div>
             SCRAPING_ACTIVE
           </span>
           <span className="font-mono text-[9px] uppercase tracking-widest opacity-20 text-slate-100">DevOps Mission Control v2.4</span>
        </div>
      </footer>
    </div>
  );
}

function DocSection({ title, children }: { title: string, children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-slate-800 pl-6 space-y-2">
      <h4 className="font-mono text-[10px] uppercase font-bold text-slate-300 tracking-[0.2em]">{title}</h4>
      <p className="text-xs text-slate-500 leading-relaxed">{children}</p>
    </div>
  );
}

function FAQItem({ q, a }: { q: string, a: string }) {
  return (
    <div className="space-y-2">
      <p className="font-bold text-sm text-slate-200">? {q}</p>
      <p className="font-mono text-[10px] text-slate-500 leading-relaxed bg-[#000] p-3 border border-slate-800 italic">{a}</p>
    </div>
  );
}

function CheckItem({ label, active }: { label: string, active?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className={`w-3 h-3 rounded-xs border border-slate-700 flex items-center justify-center ${active ? "bg-[#00FF9C] border-[#00FF9C]" : ""}`}>
        {active && <CheckCircle2 className="w-2 h-2 text-[#09090B]" />}
      </div>
      <span className={`font-mono text-[10px] uppercase ${active ? "text-slate-200" : "text-slate-600"}`}>{label}</span>
    </div>
  );
}

function NavIcon({ icon: Icon, active, onClick, label }: { icon: any, active: boolean, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`relative group p-4 transition-all duration-300 rounded-sm ${active ? "bg-slate-800 text-[#00FF9C] shadow-[0_0_15px_rgba(0,255,156,0.1)]" : "text-slate-500 hover:text-slate-300 hover:bg-slate-900"}`}
    >
      <Icon className="w-6 h-6" />
      <span className="absolute left-full ml-4 px-3 py-1 bg-[#00FF9C] text-[#09090B] text-[10px] font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all scale-95 group-hover:scale-100 whitespace-nowrap pointer-events-none z-50">
        {label}
      </span>
      {active && <motion.div layoutId="active" className="absolute left-0 top-0 bottom-0 w-1 bg-[#00FF9C]" />}
    </button>
  );
}

function StatCard({ title, value, icon: Icon, trend, color }: any) {
  return (
    <div className="border border-slate-800 p-8 bg-[#111114] hover:border-[#00FF9C] transition-all duration-500 group cursor-default relative overflow-hidden">
      <div className="absolute top-0 right-0 p-2 opacity-5">
        <Icon className="w-24 h-24" />
      </div>
      <div className="flex justify-between items-start mb-10 relative z-10">
        <div className="p-3 border border-slate-700 bg-slate-800 text-slate-300 group-hover:bg-[#00FF9C] group-hover:text-[#09090B] transition-all duration-500">
          <Icon className="w-5 h-5" />
        </div>
        <span className={`font-mono text-[10px] font-bold uppercase tracking-widest ${color}`}>{trend}</span>
      </div>
      <p className="font-mono text-[9px] uppercase tracking-[0.2em] text-slate-500 mb-2 relative z-10">{title}</p>
      <p className="text-5xl font-black tracking-tighter text-slate-100 italic relative z-10 uppercase">{value}</p>
    </div>
  );
}

function LogLine({ time, user, msg, color }: any) {
  return (
    <div className="flex gap-6 group hover:bg-slate-900 transition-colors py-0.5 px-2 -mx-2">
      <span className="text-slate-600 flex-shrink-0 font-mono text-[10px] w-16">[{time}]</span>
      <span className="text-blue-500 font-mono text-[10px] flex-shrink-0 w-24">@{user} :</span>
      <span className={`${color || "text-slate-400"} tracking-tight font-mono text-[10px] leading-relaxed`}>{msg}</span>
    </div>
  );
}

function InfraComponent({ title, id, type, region, status, ip }: any) {
  return (
    <div className="border border-slate-800 overflow-hidden group rounded-sm bg-[#111114] shadow-2xl">
      <div className="bg-slate-800 p-4 flex justify-between items-center border-b border-slate-700">
        <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] font-bold text-slate-400">{title}</h3>
        <span className="text-[9px] font-mono bg-[#00FF9C]/20 text-[#00FF9C] px-3 py-1 rounded-full uppercase font-black tracking-tighter border border-[#00FF9C]/30">{status}</span>
      </div>
      <div className="p-8 space-y-4 font-mono text-xs">
        <div className="flex justify-between border-b border-slate-800 pb-2">
          <span className="text-slate-500 text-[10px] uppercase">Resource_ID</span>
          <span className="font-bold text-slate-200">{id}</span>
        </div>
        <div className="flex justify-between border-b border-slate-800 pb-2">
          <span className="text-slate-500 text-[10px] uppercase">AWS_Instance_Type</span>
          <span className="text-[#00FF9C]">{type}</span>
        </div>
        <div className="flex justify-between border-b border-slate-800 pb-2">
          <span className="text-slate-500 text-[10px] uppercase">Availability_Zone</span>
          <span className="text-blue-400">{region}a</span>
        </div>
        <div className="flex justify-between border-b border-slate-800 pb-2">
          <span className="text-slate-500 text-[10px] uppercase">Global_IP_Endpoint</span>
          <span className="text-slate-100 font-black italic bg-slate-800 px-2 group-hover:bg-[#00FF9C] group-hover:text-[#09090B] transition-all cursor-pointer">{ip}</span>
        </div>
      </div>
    </div>
  );
}


