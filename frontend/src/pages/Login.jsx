import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Lock, Terminal } from 'lucide-react';

const Login = () => {
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const { login } = useAuth();
    const navigate = useNavigate();
    const [error, setError] = useState('');

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await login(username, password);
            navigate('/');
        } catch (err) {
            setError('ACCESS DENIED: Invalid credentials.');
        }
    };

    return (
        <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-gray-900 border border-gray-800 rounded-lg shadow-2xl overflow-hidden relative">
                {/* Decoratie Top Line */}
                <div className="h-1 w-full bg-gradient-to-r from-accent-danger via-accent-primary to-accent-secondary"></div>

                <div className="p-8">
                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gray-800 mb-4 border border-gray-700">
                            <Terminal size={32} className="text-accent-primary" />
                        </div>
                        <h2 className="text-3xl font-bold text-white tracking-widest">NET_C2</h2>
                        <p className="text-gray-500 text-sm mt-2 uppercase tracking-wide">Secure Operator Login</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div>
                            <label className="block text-gray-400 text-xs font-bold uppercase mb-2">Operator ID</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full bg-gray-950 border border-gray-700 rounded p-3 text-white focus:border-accent-primary focus:ring-1 focus:ring-accent-primary outline-none transition-all"
                                placeholder="username"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-gray-400 text-xs font-bold uppercase mb-2">Passphrase</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="w-full bg-gray-950 border border-gray-700 rounded p-3 text-white focus:border-accent-primary focus:ring-1 focus:ring-accent-primary outline-none transition-all"
                                placeholder="••••••••"
                                required
                            />
                        </div>

                        {error && (
                            <div className="bg-accent-danger/10 border border-accent-danger/20 text-accent-danger text-sm p-3 rounded flex items-center gap-2">
                                <Lock size={16} />
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            className="w-full bg-accent-primary hover:bg-sky-600 text-white font-bold py-3 rounded transition-colors shadow-lg shadow-accent-primary/20"
                        >
                            ESTABLISH CONNECTION
                        </button>
                    </form>
                </div>

                <div className="p-4 bg-gray-950 border-t border-gray-800 text-center">
                    <p className="text-xs text-gray-600">UNAUTHORIZED ACCESS IS PROHIBITED</p>
                </div>
            </div>
        </div>
    );
};

export default Login;
