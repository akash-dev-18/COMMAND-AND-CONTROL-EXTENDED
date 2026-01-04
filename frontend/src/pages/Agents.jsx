import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/client';
import { Monitor, Cpu, User, Clock, Trash2 } from 'lucide-react';

const Agents = () => {
    const [agents, setAgents] = useState([]);

    const fetchAgents = async () => {
        try {
            const res = await api.get('/agents/');
            setAgents(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchAgents();
        const interval = setInterval(fetchAgents, 5000);
        return () => clearInterval(interval);
    }, []);

    const isAlive = (lastSeen) => {
        if (!lastSeen) return false;
        // Backend stores UTC. Ensure we treat it as UTC.
        // If string doesn't end with Z, append it to force UTC parsing.
        const timeString = lastSeen.endsWith('Z') || lastSeen.includes('+') ? lastSeen : lastSeen + 'Z';
        const lastSeenDate = new Date(timeString);

        // Use current UTC time for comparison to be safe, or just relying on JS Date() conversion to local
        const now = new Date();
        const diff = now - lastSeenDate;

        // Threshold: 3 minutes (180000ms) to allow for slow beacons/jitter
        return diff < 180000;
    };

    const handleDelete = async (agentId) => {
        // if (!confirm("Confirm remote kill and deletion of agent?")) return;
        console.log(`[UI] Attempting DELETE API for ${agentId}`);
        try {
            const response = await api.delete(`/agents/${agentId}`);
            console.log("[UI] DELETE Success", response);
            setAgents(prev => prev.filter(a => a.id !== agentId));
            alert("Agent Deleted Successfully");
        } catch (err) {
            console.error("[UI] DELETE Failed", err);
            alert(`Failed to delete: ${err.message}`);
        }
    };

    return (
        <div>
            <h2 className="text-3xl font-bold text-white mb-8">ACTIVE AGENTS</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {agents.map((agent) => (
                    <div key={agent.id} className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-accent-primary/50 transition-all shadow-lg relative group">

                        {/* Delete Button */}
                        <button
                            onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                console.log(`[UI] Delete clicked for ${agent.id}`);
                                handleDelete(agent.id);
                            }}
                            className="absolute top-4 right-4 text-gray-500 hover:text-accent-danger p-2 bg-gray-950 rounded-full transition-all cursor-pointer z-20 border border-gray-800 shadow-sm"
                            title="Kill Agent"
                        >
                            <Trash2 size={18} />
                        </button>

                        <div className="flex justify-between items-start mb-6">
                            <div className="flex items-center gap-3">
                                <div className={`p-3 rounded-lg ${isAlive(agent.last_seen) ? 'bg-accent-secondary/10 text-accent-secondary' : 'bg-accent-danger/10 text-accent-danger'}`}>
                                    <Monitor size={24} />
                                </div>
                                <div>
                                    <h3 className="text-lg font-bold text-white max-w-[150px] truncate" title={agent.hostname}>{agent.hostname || 'Unknown'}</h3>
                                    <p className="text-gray-500 text-xs font-mono">{agent.ip_address}</p>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-3 mb-6">
                            <div className="flex items-center gap-2 text-sm text-gray-400">
                                <Cpu size={16} />
                                <span className="truncate">{agent.os}</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-400">
                                <User size={16} />
                                <span className="truncate">{agent.username}</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-gray-400">
                                <Clock size={16} />
                                <span>{new Date(agent.last_seen).toLocaleTimeString()}</span>
                            </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-gray-800 pt-4">
                            <span className={`px-2 py-1 rounded text-xs font-bold ${isAlive(agent.last_seen) ? 'text-accent-secondary bg-accent-secondary/10' : 'text-accent-danger bg-accent-danger/10'}`}>
                                {isAlive(agent.last_seen) ? 'ONLINE' : 'OFFLINE'}
                            </span>

                            <Link
                                to={`/agents/${agent.id}`}
                                className="text-accent-primary hover:text-white text-sm font-bold tracking-wide"
                            >
                                CONNECT &rarr;
                            </Link>
                        </div>
                    </div>
                ))}

                {agents.length === 0 && (
                    <div className="col-span-full flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-800 rounded-xl text-gray-500">
                        <Monitor size={48} className="mb-4 opacity-50" />
                        <p>NO AGENTS DETECTED</p>
                        <p className="text-xs mt-2">Waiting for beacons...</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Agents;
