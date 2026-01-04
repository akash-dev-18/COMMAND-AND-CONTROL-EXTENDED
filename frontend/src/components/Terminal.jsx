import React, { useRef, useEffect } from 'react';

const Terminal = ({ history, onCommand, agentId }) => {
    const bottomRef = useRef(null);
    const scrollContainerRef = useRef(null);
    const [input, setInput] = React.useState('');
    const [shouldAutoScroll, setShouldAutoScroll] = React.useState(true);

    // Detect if user scrolls up
    const handleScroll = () => {
        const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
        // If user is within 50px of bottom, enable auto-scroll. Otherwise disable.
        const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
        setShouldAutoScroll(isAtBottom);
    };

    useEffect(() => {
        if (shouldAutoScroll) {
            bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [history, shouldAutoScroll]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!input.trim()) return;
        onCommand(input);
        setInput('');
        setShouldAutoScroll(true); // Always snap on new command
    };

    return (
        <div className="flex flex-col h-full bg-black border border-gray-800 rounded-lg overflow-hidden font-mono text-sm shadow-inner shadow-gray-900">
            <div className="bg-gray-800 p-2 flex items-center justify-between border-b border-gray-700">
                <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                </div>
                <div className="text-gray-400 text-xs">
                    root@{agentId?.substring(0, 8) || 'unknown'}
                    {!shouldAutoScroll && <span className="text-yellow-500 ml-2">(Scroll Paused)</span>}
                </div>
            </div>

            <div
                ref={scrollContainerRef}
                onScroll={handleScroll}
                className="flex-1 overflow-auto p-4 space-y-2 custom-scrollbar"
            >
                {history.map((entry, idx) => (
                    <div key={idx} className="mb-4">
                        <div className="flex gap-2 text-green-500 font-bold">
                            <span>➜</span>
                            <span>{entry.cmd}</span>
                        </div>
                        {entry.output && (
                            <div className="text-gray-300 whitespace-pre-wrap mt-1 pl-4 border-l-2 border-gray-800">
                                {entry.output}
                            </div>
                        )}
                        {entry.status === 'Pending' && (
                            <div className="text-yellow-500 italic pl-4 text-xs mt-1 animate-pulse">
                                Executing...
                            </div>
                        )}
                    </div>
                ))}
                <div ref={bottomRef}></div>
            </div>

            <form onSubmit={handleSubmit} className="p-2 border-t border-gray-800 bg-gray-900 flex gap-2">
                <span className="text-green-500 font-bold pt-2">➜</span>
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    className="flex-1 bg-transparent text-white outline-none p-2 placeholder-gray-600"
                    placeholder="Enter command..."
                    autoFocus
                />
            </form>
        </div>
    );
};

export default Terminal;
