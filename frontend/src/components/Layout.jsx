import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard,
    Monitor,
    Terminal,
    Files,
    Keyboard,
    Users,
    LogOut,
    Menu,
    X,
    Activity
} from 'lucide-react';

const Layout = () => {
    const { user, logout, hasPermission } = useAuth();
    const navigate = useNavigate();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const navItems = [
        { path: '/', label: 'DASHBOARD', icon: LayoutDashboard },
        { path: '/agents', label: 'AGENTS', icon: Monitor },
        { path: '/operations', label: 'OPERATIONS', icon: Activity },
        { path: '/loot', label: 'LOOT', icon: Files },
        { path: '/keystrokes', label: 'KEYSTROKES', icon: Keyboard },
        { path: '/users', label: 'TEAM', icon: Users },
    ];

    return (
        <div className="flex h-screen bg-gray-950 text-gray-100 font-sans overflow-hidden">

            <aside className={`
                fixed md:relative z-50 w-64 h-full bg-gray-900 border-r border-gray-800 flex flex-col transition-transform duration-300
                ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0
            `}>
                <div className="p-6 border-b border-gray-800 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-accent-primary">
                        <Terminal size={24} />
                        <h1 className="text-xl font-bold tracking-wider">NET_C2</h1>
                    </div>
                    <button onClick={() => setIsMobileMenuOpen(false)} className="md:hidden text-gray-400">
                        <X size={24} />
                    </button>
                </div>

                <div className="p-4 border-b border-gray-800">
                    <div className="text-xs text-gray-500 uppercase font-bold mb-1">Operator</div>
                    <div className="font-mono text-accent-secondary truncate">{user?.username || 'Unknown'}</div>
                </div>

                <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={() => setIsMobileMenuOpen(false)}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 group ${isActive
                                    ? 'bg-accent-primary/10 text-accent-primary border-l-2 border-accent-primary'
                                    : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                                }`
                            }
                        >
                            <item.icon size={18} />
                            <span className="font-medium text-sm tracking-wide">{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="p-4 border-t border-gray-800">
                    <button
                        onClick={handleLogout}
                        className="flex items-center gap-3 w-full px-4 py-3 text-accent-danger hover:bg-accent-danger/10 rounded-lg transition-colors"
                    >
                        <LogOut size={18} />
                        <span className="font-medium text-sm">DISCONNECT</span>
                    </button>
                </div>
            </aside>


            <main className="flex-1 flex flex-col min-w-0 bg-gray-950">

                <header className="md:hidden flex items-center justify-between p-4 bg-gray-900 border-b border-gray-800">
                    <div className="font-bold text-accent-primary">NET_C2</div>
                    <button onClick={() => setIsMobileMenuOpen(true)} className="text-gray-300">
                        <Menu size={24} />
                    </button>
                </header>

                <div className="flex-1 overflow-auto p-4 md:p-8 custom-scrollbar relative">
                    {/* Background Grid Effect */}
                    <div className="absolute inset-0 z-0 opacity-5 pointer-events-none"
                        style={{ backgroundImage: 'radial-gradient(circle, #333 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
                    </div>
                    <div className="relative z-10">
                        <Outlet />
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Layout;
