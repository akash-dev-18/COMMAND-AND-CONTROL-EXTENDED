import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { Keyboard, Monitor } from 'lucide-react';

const Keystrokes = () => {
    const [keystrokes, setKeystrokes] = useState([]);
    const [agents, setAgents] = useState([]);
    const [selectedAgent, setSelectedAgent] = useState('all');

    const fetchData = async () => {
        try {
            const kRes = await api.get('/keystrokes/');
            setKeystrokes(kRes.data);

            const aRes = await api.get('/agents/');
            setAgents(aRes.data);
        } catch (err) { console.error(err); }
    };

    useEffect(() => {
        fetchData();
        const interval = setInterval(fetchData, 5000);
        return () => clearInterval(interval);
    }, []);

    const filteredKeystrokes = selectedAgent === 'all'
        ? keystrokes
        : keystrokes.filter(k => k.agent_id === selectedAgent);

    return (
        <div>
            <div className="flex justify-between items-center mb-8">
                <h2 className="text-3xl font-bold text-white">CAPTURED KEYSTROKES</h2>
                <div className="flex items-center gap-3">
                    <span className="text-gray-400 text-sm">Filter Agent:</span>
                    <select
                        value={selectedAgent}
                        onChange={(e) => setSelectedAgent(e.target.value)}
                        className="bg-gray-900 text-white border border-gray-700 rounded px-3 py-2 text-sm focus:outline-none focus:border-accent-primary"
                    >
                        <option value="all">All Agents</option>
                        {agents.map(a => (
                            <option key={a.id} value={a.id}>
                                {a.hostname} ({a.ip_address})
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="space-y-4">
                {filteredKeystrokes.map((k) => (
                    <div key={k.id} className="bg-gray-900 border border-gray-800 rounded-lg p-4">
                        <div className="flex items-center gap-4 text-xs text-gray-500 mb-2 border-b border-gray-800 pb-2">
                            <span className="flex items-center gap-1">
                                <Monitor size={12} />
                                {k.agent_id.substring(0, 8)}...
                            </span>
                            <span>{new Date(k.timestamp).toLocaleString()}</span>
                            <span className="text-accent-primary font-bold">{k.window_title}</span>
                        </div>
                        <div className="font-mono text-white whitespace-pre-wrap">{k.content}</div>
                    </div>
                ))}

                {filteredKeystrokes.length === 0 && (
                    <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-800 rounded-xl text-gray-500">
                        <Keyboard size={48} className="mb-4 opacity-50" />
                        <p>NO KEYSTROKES CAPTURED</p>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Keystrokes;
