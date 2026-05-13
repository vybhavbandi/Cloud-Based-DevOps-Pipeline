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

interface ServerStatus {
  status: string;
  timestamp: string;
}

export default function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [health, setHealth] = useState<ServerStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "users" | "infrastructure">("overview");

  const fetchData = async () => {
    setLoading(true);
    try {
      const [userRes, healthRes] = await Promise.all([
        fetch("/api/users"),
        fetch("/health")
      ]);
      const userData = await userRes.json();
      const healthData = await healthRes.json();
      setUsers(userData);
      setHealth(healthData);
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Sidebar / Navigation */}
      <nav className="fixed left-0 top-0 h-full w-20 border-r border-[#141414] flex flex-col items-center py-8 gap-12 bg-[#E4E3E0] z-50">
        <div className="p-2 border-2 border-[#141414] rounded-sm transform rotate-45">
          <Cloud className="w-6 h-6 transform -rotate-45" />
        </div>
        <div className="flex flex-col gap-8">
          <NavIcon icon={Activity} active={activeTab === "overview"} onClick={() => setActiveTab("overview")} label="Overview" />
          <NavIcon icon={Users} active={activeTab === "users"} onClick={() => setActiveTab("users")} label="Team" />
          <NavIcon icon={Server} active={activeTab === "infrastructure"} onClick={() => setActiveTab("infrastructure")} label="Infra" />
        </div>
        <div className="mt-auto">
          <NavIcon icon={Github} active={false} onClick={() => window.open('https://github', '_blank')} label="Docs" />
        </div>
      </nav>

      {/* Main Content */}
      <main className="pl-20">
        {/* Header */}
        <header className="border-b border-[#141414] p-8 flex justify-between items-end">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest opacity-50 mb-1">Project: Cloud-Based DevOps Pipeline</p>
            <h1 className="text-4xl font-mono font-bold tracking-tighter uppercase italic">Mission Control v1.0.4</h1>
          </div>
          <div className="flex items-center gap-4">
            <button 
              onClick={fetchData}
              className="group p-2 border border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors duration-200"
            >
              <RefreshCcw className={`w-5 h-5 ${loading ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}`} />
            </button>
            <div className="px-4 py-2 border border-[#141414] flex items-center gap-2">
              <div className={`w-2 h-2 rounded-full ${health?.status === "UP" ? "bg-green-600 shadow-[0_0_8px_rgba(22,163,74,0.5)]" : "bg-red-600 animate-pulse"}`} />
              <span className="font-mono text-xs font-bold uppercase tracking-widest">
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
                {/* Stats Cards */}
                <StatCard 
                  title="CPU Utilization" 
                  value="42%" 
                  icon={Cpu} 
                  trend="+2.1%"
                  color="text-blue-600"
                />
                <StatCard 
                  title="Active Users" 
                  value={users.length.toString()} 
                  icon={Users} 
                  trend="Stable"
                  color="text-purple-600"
                />
                <StatCard 
                  title="System Latency" 
                  value="12ms" 
                  icon={BarChart3} 
                  trend="-4ms"
                  color="text-green-600"
                />

                {/* Dashboard Terminal */}
                <div className="col-span-full border border-[#141414] bg-[#141414] text-[#E4E3E0] p-6 font-mono text-sm min-h-[300px] shadow-2xl">
                  <div className="flex items-center gap-2 mb-4 border-b border-[#333] pb-2">
                    <Terminal className="w-4 h-4" />
                    <span className="uppercase text-[10px] tracking-widest opacity-50">Deployment Logs</span>
                  </div>
                  <div className="space-y-1 overflow-y-auto max-h-[400px]">
                    <LogLine time="17:48:10" user="github-actions" msg="Pipeline started: CI/CD workflow initiated." color="text-blue-400" />
                    <LogLine time="17:48:15" user="terraform" msg="Refreshing state... (EC2 Instance: running)" />
                    <LogLine time="17:48:22" user="docker" msg="Building frontend image... Done." />
                    <LogLine time="17:48:30" user="docker" msg="Pushing images to Registry..." color="text-yellow-400" />
                    <LogLine time="17:48:45" user="ansible" msg="Executing remote commands on 13.233.111.45" />
                    <LogLine time="17:50:02" user="system" msg="Health Check: REACHABLE" color="text-green-400" />
                    <LogLine time={new Date().toLocaleTimeString()} user="client" msg="Manual refresh triggered." color="text-purple-400" />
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
                className="border border-[#141414]"
              >
                <div className="grid grid-cols-[80px_1fr_1fr_120px] bg-[#141414] text-[#E4E3E0] p-4 font-mono text-[10px] uppercase tracking-widest">
                  <span>ID</span>
                  <span>Full Name</span>
                  <span>Role / Identity</span>
                  <span className="text-right">Status</span>
                </div>
                {users.map((user, idx) => (
                  <div key={user.id} className="grid grid-cols-[80px_1fr_1fr_120px] p-4 border-t border-[#141414] hover:bg-[#141414] hover:text-[#E4E3E0] transition-all duration-150 cursor-crosshair group">
                    <span className="font-mono text-sm opacity-50 underline decoration-dotted">#{user.id}</span>
                    <span className="font-bold tracking-tight">{user.name}</span>
                    <span className="font-mono italic text-xs opacity-70 italic font-serif"> {user.role}</span>
                    <div className="text-right flex items-center justify-end gap-2">
                       <CheckCircle2 className="w-4 h-4 text-green-600 group-hover:text-green-400" />
                       <span className="text-[10px] uppercase tracking-tighter">Verified</span>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}

            {activeTab === "infrastructure" && (
              <motion.div 
                key="infra"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-8"
              >
                <InfraComponent 
                  title="AWS EC2 Instance" 
                  id="i-0abcdef12345678"
                  type="t3.medium"
                  region="us-east-1"
                  status="Active"
                  ip="18.234.12.56"
                />
                <InfraComponent 
                  title="Docker Container" 
                  id="d-8822334455"
                  type="Application"
                  region="Cluster-A"
                  status="Provisioned"
                  ip="localhost:3000"
                />
                <div className="col-span-full p-6 border-2 border-dashed border-[#141414] opacity-50 flex flex-col items-center justify-center min-h-[200px] gap-4">
                  <ShieldCheck className="w-12 h-12" />
                  <p className="font-mono text-sm uppercase tracking-widest font-bold">Security Compliance: PASSED</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </main>

      {/* Footer Info Rail */}
      <footer className="fixed bottom-0 left-20 right-0 h-8 border-t border-[#141414] bg-[#E4E3E0] flex items-center px-8 justify-between z-40">
        <div className="flex gap-8">
          <span className="font-mono text-[9px] uppercase tracking-widest"><span className="opacity-50">ENV:</span> PRODUCTION</span>
          <span className="font-mono text-[9px] uppercase tracking-widest"><span className="opacity-50">VERSION:</span> b14022</span>
        </div>
        <div className="flex gap-4 items-center">
           <span className="font-mono text-[9px] uppercase tracking-widest flex items-center gap-1">
             <AlertCircle className="w-3 h-3 text-yellow-600" />
             <span className="opacity-50 text-yellow-600">3 Notifications</span>
           </span>
           <span className="font-mono text-[9px] uppercase tracking-widest opacity-50">© 2026 DevOps Pipeline Project</span>
        </div>
      </footer>
    </div>
  );
}

function NavIcon({ icon: Icon, active, onClick, label }: { icon: any, active: boolean, onClick: () => void, label: string }) {
  return (
    <button 
      onClick={onClick}
      className={`relative group p-3 transition-all duration-300 ${active ? "bg-[#141414] text-[#E4E3E0]" : "hover:bg-[#d6d5d2]"}`}
    >
      <Icon className="w-6 h-6" />
      <span className="absolute left-full ml-4 px-2 py-1 bg-[#141414] text-[#E4E3E0] text-[10px] uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
        {label}
      </span>
      {active && <motion.div layoutId="active" className="absolute left-0 top-0 bottom-0 w-1 bg-blue-600" />}
    </button>
  );
}

function StatCard({ title, value, icon: Icon, trend, color }: any) {
  return (
    <div className="border border-[#141414] p-6 bg-white hover:shadow-[8px_8px_0_0_#141414] transition-all duration-300 group cursor-default">
      <div className="flex justify-between items-start mb-6">
        <div className="p-2 border border-[#141414] group-hover:bg-[#141414] group-hover:text-white transition-colors">
          <Icon className="w-5 h-5" />
        </div>
        <span className={`font-mono text-[10px] font-bold uppercase ${color}`}>{trend}</span>
      </div>
      <p className="font-serif italic text-xs opacity-50 mb-1">{title}</p>
      <p className="text-4xl font-mono font-bold tracking-tighter">{value}</p>
    </div>
  );
}

function LogLine({ time, user, msg, color }: any) {
  return (
    <div className="flex gap-4 group">
      <span className="opacity-30 flex-shrink-0">[{time}]</span>
      <span className="text-blue-500 flex-shrink-0 w-24">@{user}</span>
      <span className={`${color || "text-[#E4E3E0]"} tracking-tight opacity-90`}>{msg}</span>
    </div>
  );
}

function InfraComponent({ title, id, type, region, status, ip }: any) {
  return (
    <div className="border-2 border-[#141414] overflow-hidden group">
      <div className="bg-[#141414] text-[#E4E3E0] p-3 flex justify-between items-center">
        <h3 className="font-mono text-xs uppercase tracking-widest font-bold">{title}</h3>
        <span className="text-[10px] font-mono bg-green-600 px-2 py-0.5 rounded-full">{status}</span>
      </div>
      <div className="p-6 bg-white space-y-3 font-mono text-sm">
        <div className="flex justify-between border-b border-[#eee] pb-1">
          <span className="opacity-40 text-xs">ID</span>
          <span className="font-bold">{id}</span>
        </div>
        <div className="flex justify-between border-b border-[#eee] pb-1">
          <span className="opacity-40 text-xs">Instance Type</span>
          <span>{type}</span>
        </div>
        <div className="flex justify-between border-b border-[#eee] pb-1">
          <span className="opacity-40 text-xs">Location</span>
          <span>{region}</span>
        </div>
        <div className="flex justify-between border-b border-[#eee] pb-1">
          <span className="opacity-40 text-xs">Public IP</span>
          <span className="text-blue-600 underline font-bold group-hover:bg-blue-50 transition-colors">{ip}</span>
        </div>
      </div>
    </div>
  );
}

