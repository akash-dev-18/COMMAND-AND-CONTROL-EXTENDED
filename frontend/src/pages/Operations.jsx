import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { Terminal, Trash2, Clock, User } from 'lucide-react';

const Operations = () => {
    const [operations, setOperations] = useState([]);

    const fetchOperations = async () => {
        try {
            const res = await api.get('/operations/');
            setOperations(res.data);
        } catch (err) { console.error(err); }
    };

    useEffect(() => {
        fetchOperations();
        const interval = setInterval(fetchOperations, 5000);
        return () => clearInterval(interval);
    }, []);

    const handleDelete = async (id) => {
        // if (!confirm("Delete this log entry?")) return;
        try {
            await api.delete(`/operations/command/${id}`);
            setOperations(operations.filter(o => o.id !== id));
        } catch (err) { console.error(err); alert("Failed to delete log"); }
    };

    return (
        <div>
            <h2 className="text-3xl font-bold text-white mb-8">GLOBAL OPERATIONS LOG</h2>
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden shadow-lg">
                <table className="w-full text-left text-sm text-gray-400">
                    <thead className="bg-gray-950 text-gray-500 uppercase font-mono text-xs">
                        <tr>
                            <th className="px-6 py-4">Timestamp</th>
                            <th className="px-6 py-4">Operator</th>
                            <th className="px-6 py-4">Agent</th>
                            <th className="px-6 py-4">Command</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800">
                        {operations.map((op) => (
                            <tr key={op.id} className="hover:bg-gray-800/50 transition-colors">
                                <td className="px-6 py-4 whitespace-nowrap font-mono text-xs">
                                    <div className="flex items-center gap-2">
                                        <Clock size={14} />
                                        {new Date(op.timestamp).toLocaleString()}
                                    </div>
                                </td>
                                <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                        <User size={14} />
                                        {op.user_id}
                                    </div>
                                </td>
                                <td className="px-6 py-4 font-mono text-white">{op.agent_id.substring(0, 8)}...</td>
                                <td className="px-6 py-4 font-mono text-white truncate max-w-xs">{op.cmd}</td>
                                <td className="px-6 py-4">
                                    <span className={`px-2 py-1 rounded text-xs font-bold ${op.status === 'Completed' ? 'bg-accent-secondary/10 text-accent-secondary' :
                                        op.status === 'Pending' ? 'bg-yellow-500/10 text-yellow-500' :
                                            'bg-accent-danger/10 text-accent-danger'
                                        }`}>
                                        {op.status}
                                    </span>
                                </td>
                                <td className="px-6 py-4 text-right">
                                    <button onClick={() => handleDelete(op.id)} className="text-gray-600 hover:text-accent-danger transition-colors">
                                        <Trash2 size={16} />
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {operations.length === 0 && <div className="p-8 text-center text-gray-600">No operations recorded.</div>}
            </div>
        </div>
    );
};

export default Operations;
