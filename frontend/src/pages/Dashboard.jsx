import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { Monitor, Files, Activity, UserCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

const Dashboard = () => {
    const [stats, setStats] = useState({
        agents: 0,
        active_agents: 0,
        loot_count: 0,
        users_count: 0,
        active_users: 0 // Added for new active users stat
    });

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [agentsRes, lootRes, usersRes, activeUsersRes] = await Promise.all([
                    api.get('/agents/'),
                    api.get('/loot/'),
                    api.get('/users/'),
                    api.get('/users/active-count')
                ]);

                // Assuming backend handles is_alive or we calculate it.
                // Original calculation was based on last_seen, new instruction suggests is_alive.
                // Sticking to the instruction's suggestion for activeAgents.
                const activeAgents = agentsRes.data.filter(a => a.is_alive).length;

                setStats({
                    agents: agentsRes.data.length, // Total agents
                    active_agents: activeAgents, // Active agents based on new logic
                    loot_count: lootRes.data.length, // Total loot
                    users_count: usersRes.data.length, // Total users
                    active_users: activeUsersRes.data.count // Active users from new endpoint
                });
            } catch (err) {
                console.error(err);
            }
        };
        fetchData();
        const interval = setInterval(fetchData, 10000);
        return () => clearInterval(interval);
    }, []);

    const StatCard = ({ title, value, icon: Icon, color, subValue }) => (
        <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl shadow-lg hover:border-gray-700 transition-all group">
            <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-lg bg-${color}-500/10 text-${color}-500 group-hover:bg-${color}-500/20 transition-colors`}>
                    <Icon size={24} />
                </div>
                {subValue && (
                    <span className="text-xs font-mono text-gray-500 bg-gray-800 px-2 py-1 rounded">{subValue}</span>
                )}
            </div>
            <h3 className="text-gray-400 text-sm font-bold uppercase tracking-wider mb-1">{title}</h3>
            <div className="text-3xl font-bold text-white font-mono">{value}</div>
        </div>
    );

    return (
        <div>
            <h2 className="text-3xl font-bold text-white mb-8">MISSION DASHBOARD</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                <StatCard
                    title="Active Agents"
                    value={stats.active_agents}
                    icon={Monitor}
                    color="accent-secondary"
                    subValue={`Total: ${stats.agents}`}
                />
                <StatCard
                    title="Exfiltrated Loot"
                    value={stats.loot_count}
                    icon={Files}
                    color="accent-primary"
                />
                <StatCard
                    title="Operators"
                    value={stats.users_count}
                    icon={UserCheck}
                    color="purple"
                />
                <StatCard
                    title="System Status"
                    value="ONLINE"
                    icon={Activity}
                    color="accent-secondary"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
                    <h3 className="text-xl font-bold text-white mb-4 border-b border-gray-800 pb-2">QUICK ACTIONS</h3>
                    <div className="grid grid-cols-2 gap-4">
                        <Link to="/agents" className="p-4 bg-gray-800 hover:bg-gray-750 rounded-lg text-center transition-colors border border-gray-700 hover:border-accent-primary/50 group">
                            <Monitor className="mx-auto mb-2 text-accent-primary group-hover:scale-110 transition-transform" />
                            <span className="text-sm font-bold text-gray-300 group-hover:text-white">Example Agents</span>
                        </Link>
                        <Link to="/loot" className="p-4 bg-gray-800 hover:bg-gray-750 rounded-lg text-center transition-colors border border-gray-700 hover:border-accent-primary/50 group">
                            <Files className="mx-auto mb-2 text-accent-secondary group-hover:scale-110 transition-transform" />
                            <span className="text-sm font-bold text-gray-300 group-hover:text-white">Review Loot</span>
                        </Link>
                    </div>
                </div>

                <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col justify-center items-center text-center opacity-50">
                    <Activity size={48} className="text-gray-700 mb-4" />
                    <p className="text-gray-500">Global Heatmap - Coming Soon</p>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
