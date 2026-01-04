import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/client';
import Terminal from '../components/Terminal';
import FileBrowser from '../components/FileBrowser'; // We will create this
import { ArrowLeft, Terminal as TerminalIcon, Folder, Activity, Trash2, Camera } from 'lucide-react';

const AgentControl = () => {
    const { id } = useParams();
    const [agent, setAgent] = useState(null);
    const [history, setHistory] = useState([]);
    const [activeTab, setActiveTab] = useState('terminal');

    useEffect(() => {
        const fetchAgent = async () => {
            try {
                const res = await api.get(`/agents/${id}`);
                setAgent(res.data);
            } catch (err) {
                console.error(err);
            }
        };
        fetchAgent();
    }, [id]);

    const fetchHistory = async () => {
        try {
            const res = await api.get(`/operations/agent/${id}/history?limit=50`);
            setHistory(res.data);
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        fetchHistory();
        const interval = setInterval(fetchHistory, 2000);
        return () => clearInterval(interval);
    }, [id]);

    const handleCommand = async (cmd) => {
        try {
            await api.post('/operations/command', {
                agent_id: id,
                cmd: cmd
            });
            fetchHistory();
        } catch (err) {
            console.error(err);
        }
    };

    const handleDeleteLog = async (logId) => {
        if (!confirm("Delete log?")) return;
        try {
            await api.delete(`/operations/command/${logId}`);
            fetchHistory();
        } catch (err) { console.error(err); }
    };

    if (!agent) return <div className="text-white p-8">Loading Agent Context...</div>;

    const terminalHistory = [...history].reverse();

    return (
        <div className="h-[calc(100vh-100px)] flex flex-col">
            <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                    <Link to="/agents" className="text-gray-500 hover:text-white transition-colors">
                        <ArrowLeft size={24} />
                    </Link>
                    <div>
                        <h2 className="text-2xl font-bold text-white tracking-widest bg-gray-900 border border-gray-700 px-4 py-1 rounded inline-block">
                            {agent.hostname}@{agent.ip_address}
                        </h2>
                        <div className="text-xs text-gray-500 mt-1 font-mono uppercase">ID: {agent.id}</div>
                    </div>
                </div>

                <div className="flex bg-gray-900 p-1 rounded-lg border border-gray-800">
                    <button
                        onClick={() => setActiveTab('terminal')}
                        className={`flex items-center gap-2 px-4 py-2 rounded transition-all ${activeTab === 'terminal' ? 'bg-gray-800 text-white shadow' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        <TerminalIcon size={16} />
                        <span className="text-sm font-bold">TERMINAL</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('files')}
                        className={`flex items-center gap-2 px-4 py-2 rounded transition-all ${activeTab === 'files' ? 'bg-gray-800 text-white shadow' : 'text-gray-500 hover:text-gray-300'}`}
                    >
                        <Folder size={16} />
                        <span className="text-sm font-bold">FILES</span>
                    </button>
                    <button
                        onClick={() => handleCommand('screenshot')}
                        className="bg-accent-primary hover:bg-sky-600 text-white px-4 py-2 rounded font-bold shadow-lg shadow-accent-primary/20 transition-all flex items-center gap-2"
                    >
                        <Camera size={18} />
                        SCREENSHOT
                    </button>
                    <div className="flex bg-gray-900 border border-gray-800 rounded-lg overflow-hidden ml-4">
                        <button
                            onClick={() => handleCommand('KEYLOG_ON')}
                            className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-2 text-xs font-bold border-r border-gray-700 transition"
                            title="Start Keylogger"
                        >
                            LOG ON
                        </button>
                        <button
                            onClick={() => handleCommand('KEYLOG_OFF')}
                            className="bg-gray-800 hover:bg-gray-700 text-gray-300 px-3 py-2 text-xs font-bold transition"
                            title="Stop Keylogger"
                        >
                            LOG OFF
                        </button>
                    </div>


                </div>
            </div>

            <div className="flex-1 flex gap-6 overflow-hidden">
                {/* Main View */}
                <div className="flex-1 flex flex-col min-w-0">
                    {activeTab === 'terminal' ? (
                        <Terminal
                            history={terminalHistory}
                            onCommand={handleCommand}
                            agentId={agent.id}
                        />
                    ) : (
                        <FileBrowser agentId={agent.id} onCommand={handleCommand} />
                    )}
                </div>

                {/* Side History Panel */}
                <div className="w-80 bg-gray-900 border border-gray-800 rounded-lg flex flex-col overflow-hidden hidden xl:flex">
                    <div className="p-3 border-b border-gray-800 bg-gray-900 font-bold text-gray-400 text-xs uppercase tracking-wider flex items-center gap-2">
                        <Activity size={14} />
                        Session History
                    </div>
                    <div className="flex-1 overflow-auto p-2 space-y-2 custom-scrollbar">
                        {history.map(cmd => (
                            <div key={cmd.id} className="p-3 bg-gray-950 border border-gray-800 rounded group relative hover:border-gray-700 transition-colors">
                                <button
                                    onClick={() => handleDeleteLog(cmd.id)}
                                    className="absolute top-2 right-2 text-gray-600 hover:text-accent-danger opacity-0 group-hover:opacity-100 transition-opacity"
                                >
                                    <Trash2 size={14} />
                                </button>
                                <div className="flex justify-between text-xs text-gray-500 mb-1">
                                    <span>{new Date(cmd.timestamp).toLocaleTimeString()}</span>
                                    <span className={cmd.status === 'Completed' ? 'text-accent-secondary' : 'text-accent-primary'}>{cmd.status}</span>
                                </div>
                                <div className="font-mono text-gray-300 text-sm truncate" title={cmd.cmd}>$ {cmd.cmd}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AgentControl;
